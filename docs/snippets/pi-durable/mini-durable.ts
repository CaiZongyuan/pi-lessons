type ReplayPolicy = "safe" | "unsafe";
type ToolCheckpoint =
  | { phase: "call" }
  | { phase: "execute"; args: unknown; replay: ReplayPolicy; progressLines: string[] }
  | { phase: "done"; result: string; isError: boolean };

interface MiniStore {
  commit(fn: (tx: { getTask(id: string): ToolCheckpoint; setTask(id: string, cp: ToolCheckpoint): void }) => void): Promise<void>;
}

async function runDurableTool(
  store: MiniStore,
  taskId: string,
  tool: { replay?: ReplayPolicy; execute(args: unknown, onLine: (line: string) => Promise<void>): Promise<string> },
  validatedArgs: unknown,
) {
  let cp!: ToolCheckpoint;
  await store.commit((tx) => { cp = tx.getTask(taskId); });

  // Phase 1: Crash recovery check — if we restarted while already in "execute":
  if (cp.phase === "execute") {
    const canReplay = tool.replay === "safe" && cp.replay === "safe"; // Dual "safe" invariant!
    if (!canReplay) {
      // Side effect may already have fired -> NEVER auto-rerun! Salvage committed progress.
      const salvaged = cp.progressLines.join("\n");
      await store.commit((tx) =>
        tx.setTask(taskId, {
          phase: "done",
          isError: true,
          result: `Tool interrupted by crash (replay=unsafe). Salvaged output:\n${salvaged}`,
        }),
      );
      return;
    }
    // Both tool and checkpoint are "safe" (e.g., read/grep) -> fall through & rerun cleanly!
  }

  // Phase 2: Commit durable INTENT checkpoint BEFORE running the side effect (top bread)
  if (cp.phase === "call") {
    const policy: ReplayPolicy = tool.replay === "safe" ? "safe" : "unsafe";
    await store.commit((tx) =>
      tx.setTask(taskId, { phase: "execute", args: validatedArgs, replay: policy, progressLines: [] }),
    );
  }

  // Phase 3: Run external side effect STRICTLY OUTSIDE any storage transaction (the filling)
  const output = await tool.execute(validatedArgs, async (line) => {
    await store.commit((tx) => {
      const cur = tx.getTask(taskId);
      if (cur.phase === "execute") tx.setTask(taskId, { ...cur, progressLines: [...cur.progressLines, line] });
    });
  });

  // Phase 4: Commit durable RESULT (bottom bread)
  await store.commit((tx) => tx.setTask(taskId, { phase: "done", isError: false, result: output }));
}
