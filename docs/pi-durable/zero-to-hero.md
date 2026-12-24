---
title: "Lesson 0 · Build a Crash-Safe Mini-Durable from Scratch"
---

<div class="section-kicker">PI DURABLE · LESSON 0 · ZERO TO HERO</div>

# Lesson 0: Build a Crash-Safe Mini-Durable from Scratch

In [Book 01 · Pi Agent](/pi-agent/zero-to-hero), we turned a 15-line streaming call into a complete single-process coding agent with append-only JSONL history, parallel tools, and compaction. It feels rock solid — right up until the machine dies mid-tool.

---

## Step 1: Watch `Mini-Pi + JSONL` Break on `SIGKILL` at `deploy()` Step 6/10

Take our running example: **`"Add tests to src/utils.ts and deploy"`**.
- Turns 1–3 finished cleanly (`read`, `edit`, `bash("pnpm test")`) and were appended to `session.jsonl`.
- Turn 4 starts: the assistant emits `toolCall("deploy", { env: "prod" })`. That assistant line hits `session.jsonl`.
- `deploy()` begins: steps 1–6 print build logs, upload artifacts, and call the cloud API.
- **At step 6/10, the OS delivers `SIGKILL`** (OOM killer, laptop lid closed, container preempted, or Cloudflare Worker evicted).

Now restart the process and inspect `session.jsonl`:

```text
Line 5: { role: "assistant", content: [ toolCall("deploy", { env: "prod" }) ] }
<EOF — NOTHING ELSE ON DISK>
```

Look closely at the **unsolvable ambiguity** on disk:
1. All 6 streamed deploy progress lines and every in-memory extension/task variable evaporated.
2. There is **no record** of whether `deploy()` crashed *before* hitting the cloud API, *halfway through* step 6, or *after* step 10 right before appending `toolResult`.
3. **If you blindly auto-rerun `deploy()` on restart**, you risk a **double production deploy**!
4. **If you blindly fail every interrupted tool on restart**, even a harmless `read("src/utils.ts")` or `grep()` fails unnecessarily whenever a worker restarts.

JSONL saved *completed turns*, not *in-flight execution state*. That gap is the entire reason **Pi Durable** exists.

---

## Step 2: Build a 40-Line Crash-Safe `Mini-Durable`

To make arbitrary `SIGKILL` recovery deterministic, we need just **three minimal mechanisms**:

1. **One Atomic `commit(tx)` Gate**: Every durable change — transcript entries, task checkpoints, progress documents — lands in one atomic transaction with a strictly increasing `seq`. No side effects run inside `tx`.
2. **The Side-Effect Sandwich**: Before running *any* external call, commit an **intent checkpoint** recording the validated arguments and explicit **`replay` policy** (`"safe"` vs `"unsafe"`). Run the external side effect *outside* the transaction. Then commit the final result.
3. **Dual `replay: "safe"` Rule**: A tool is re-executed after a crash **only if BOTH** the tool registration (`tool.replay === "safe"`) **AND** the committed intent checkpoint declare `"safe"`. Default is always `"unsafe"`!

```ts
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
```

### Re-Inject `SIGKILL` at `deploy()` Step 6/10 Now!

Watch what happens when the process dies at step 6/10 and reopens the store:
- **For `deploy()` (`replay: "unsafe"` default)**: Recovery sees `phase: "execute"` with `replay: "unsafe"`. It **refuses** to re-run `deploy()`, synthesizes an explicit `interrupted` tool result containing all 6 committed progress lines, and hands control back to the model (which can inspect cloud status before retrying!).
- **For `read("src/utils.ts")` (`replay: "safe"`)**: Recovery sees `tool.replay === "safe" && cp.replay === "safe"` and transparently re-reads the file without surfacing a fake error.

---

## Step 3: Where 40-Line `Mini-Durable` Still Breaks — Your Bridge to Chapters 1–11

Our 40-line sandwich solved single-tool crash recovery, yet four production problems immediately push us to full **Pi Durable `v1.11.0`**:

| What Breaks in 40-Line `Mini-Durable` | Exact Pi Durable `v1.11.0` Fix | Chapter |
| --- | --- | --- |
| **Fsync bottleneck**: Committing every streaming token and progress line synchronously caps 128 concurrent sessions at ~5 runs/s on 4 ms disks | **Deferred Commits** (`persistWithinMs = 1000`, reducing SQLite txns 5.7×–27×) + **Group Commit** (`Storage.commit(batches, receive)` scaling 128 sessions to **~440 runs/s**) | [Ch 01](/pi-durable/ch01/atomic-commit-gate) & [Ch 02](/pi-durable/ch02/mutation-queue-failures) |
| **Waiting for human approval**: Holding an async `Promise` open for 4 hours while a human clicks "Approve Deploy" pins RAM and dies on eviction | **6th Task State `sleeping`** + **`defineSignal`** + **`ToolPark`** (`{ kind: "sleep", signals }`) + **`SubmissionSettled`** lets workers hibernate to 0 MB and wake cleanly | [Ch 05](/pi-durable/ch05/tasks-sleeping-signals) & [Ch 06](/pi-durable/ch06/runs-replay-compaction) |
| **Crash loops**: A poisoned tool input triggers an OOM crash on every replay of a `"safe"` tool forever | **`restartLimit = 5`** (with `retryTask()` removed in `v1.5.0`) converts repeat crash loops into explicit visible failures (`task_interrupted` / `runFailure`) | [Ch 05](/pi-durable/ch05/tasks-sleeping-signals) |
| **Remote machines & surviving terminals**: Even if the Durable state machine survives crashes, local `NodeExecutionEnv` cannot touch remote SSH servers or keep interactive PTYs alive across restarts | **Rust `@earendil-works/pi-env`** daemon (18.5K LOC Rust, binary framing v1, `pi-env hold` 4 MiB PTYs, Windows Job Objects, `X25519MLKEM768` Radius relay) | [Ch 11](/pi-durable/ch11/chord-and-pi-env) |

---

## Try Breaking This

1. **The indistinguishable crash window**: Suppose `deploy()` finishes step 10/10 on the remote server and `SIGKILL` kills Mini-Durable 1 millisecond *before* Phase 4 (`setTask("done")`) executes. Why is that state on disk **byte-for-byte indistinguishable** from crashing *before* step 1? (See `LAB D.5.3` in [Ch 05](/pi-durable/ch05/tasks-sleeping-signals).)
2. **Code upgrade breaks `"safe"`**: Suppose version 1 of a custom tool was marked `replay: "safe"` and crashed mid-execution; before restart, you deploy version 2 marking the tool `replay: "unsafe"`. Why does Mini-Durable check **both** `tool.replay === "safe"` *and* `cp.replay === "safe"`?
3. **Why not put `tool.execute()` inside `store.commit()`?**: What happens to SQLite write locks, concurrent conversations, and transaction rollback if you run a 30-second HTTP call inside a database transaction?

**Next**: [Ch 01 · Atomic Commit Gate, Revised Invariants & 17-Commit Turn →](/pi-durable/ch01/atomic-commit-gate)

> **Sources**: `packages/durable/docs/spec.md`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/harness/live.ts`, `packages/durable/docs/group-commit.md`.
