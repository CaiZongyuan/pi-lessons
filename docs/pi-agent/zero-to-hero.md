---
title: "Lesson 0 · Build a 60-Line Mini-Pi from Scratch"
---

<div class="section-kicker">PI AGENT · LESSON 0 · ZERO TO HERO</div>

# Lesson 0: Build a 60-Line Mini-Pi from Scratch

Every large coding agent looks intimidating from the outside: 12 packages, 44 model providers, 35 extension methods, JSONL trees, QuickJS sandboxes. From first principles, however, a coding agent is just **a streaming LLM call wrapped in a `while` loop that executes tools** — plus the exact defenses you are forced to add once real users and real failures hit it.

In this lesson we will build **Mini-Pi** in 15 lines, watch it break, expand it to 60 lines, watch *that* break on three concrete production bugs, and trace one real prompt — **`"Add tests to src/utils.ts and deploy"`** — straight into the architecture of Pi `v1.11.0`.

---

## Step 1: The 15-Line Brain Without Hands

Start with the smallest thing that talks to any of Pi's 44 providers using `@earendil-works/pi-ai`:

```ts
import { getModel, stream } from "@earendil-works/pi-ai";

const model = getModel("anthropic", "claude-sonnet-4-5");
const s = stream(model, {
  systemPrompt: "You are a concise coding assistant.",
  messages: [{ role: "user", content: "Add tests to src/utils.ts and deploy", timestamp: Date.now() }],
});

for await (const ev of s) {
  if (ev.type === "text_delta") process.stdout.write(ev.delta);
}
const finalMsg = await s.result();
console.log("\nstopReason:", finalMsg.stopReason);
```

### Watch It Break: `stopReason: "toolUse"`

As soon as you declare a `read` tool so the model can inspect `src/utils.ts`, the stream stops mid-thought:

```text
EVENT  toolcall_start  name="read"  id="toolu_01A"
EVENT  toolcall_delta  delta='{"path":"src/utils.ts"}'
EVENT  toolcall_end    arguments={ path: "src/utils.ts" }
EVENT  done            stopReason="toolUse"
```

Nothing read `src/utils.ts`. Nothing sent the file bytes back to the model. Our 15-line script exited with an unanswered `toolCall`, forcing the human to copy-paste file contents into a second prompt.

---

## Step 2: The 60-Line Mini-Pi Tool Loop

To give the brain hands, we add:
1. A tool registry (`read`, `edit`, `bash`),
2. An outer `while (true)` loop that runs every `toolCall` in the assistant's response and appends matching `toolResult` messages, and
3. A stop condition when `toolCalls.length === 0`.

```ts
import { readFile, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import { getModel, stream, type Context, type Message, type ToolCall } from "@earendil-works/pi-ai";
import { obj, str } from "@earendil-works/pi-schema";

const tools = [
  {
    name: "read",
    description: "Read a UTF-8 file from disk.",
    parameters: obj({ path: str() }),
    run: async ({ path }: { path: string }) => readFile(path, "utf8"),
  },
  {
    name: "edit",
    description: "Replace exact oldText with newText in a file.",
    parameters: obj({ path: str(), oldText: str(), newText: str() }),
    run: async ({ path, oldText, newText }: { path: string; oldText: string; newText: string }) => {
      const src = await readFile(path, "utf8");
      if (!src.includes(oldText)) throw new Error(`oldText not found in ${path}`);
      await writeFile(path, src.replace(oldText, newText), "utf8");
      return `Edited ${path}`;
    },
  },
  {
    name: "bash",
    description: "Run a shell command.",
    parameters: obj({ command: str() }),
    run: async ({ command }: { command: string }) => execSync(command, { encoding: "utf8" }),
  },
];

async function miniPi(userPrompt: string) {
  const model = getModel("anthropic", "claude-sonnet-4-5");
  const messages: Message[] = [{ role: "user", content: userPrompt, timestamp: Date.now() }];
  const context: Context = { systemPrompt: "You are a coding agent.", messages, tools };

  while (true) {
    const s = stream(model, context);
    for await (const ev of s) {
      if (ev.type === "text_delta") process.stdout.write(ev.delta);
    }
    const assistantMsg = await s.result();
    messages.push(assistantMsg);

    const calls = assistantMsg.content.filter((b): b is ToolCall => b.type === "toolCall");
    if (calls.length === 0) return assistantMsg;

    for (const call of calls) {
      const tool = tools.find((t) => t.name === call.name);
      try {
        const text = tool ? await tool.run(call.arguments as never) : `Tool ${call.name} not found`;
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text }],
          isError: !tool,
          timestamp: Date.now(),
        });
      } catch (err) {
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text: String(err) }],
          isError: true,
          timestamp: Date.now(),
        });
      }
    }
  }
}
```

### Trace One Real Run: `"Add tests to src/utils.ts and deploy"`

| Turn | Assistant Emits | Mini-Pi Executes | Appended to `messages[]` |
| --- | --- | --- | --- |
| **1** | `toolCall("read", { path: "src/utils.ts" })` | Reads 48 lines of `src/utils.ts` | `assistant` + `toolResult(read)` |
| **2** | `toolCall("edit", { path: "src/utils.test.ts", ... })` | Writes 3 Vitest assertions | `assistant` + `toolResult(edit)` |
| **3** | `toolCall("bash", { command: "pnpm test" })` | Runs Vitest (`3 passed`) | `assistant` + `toolResult(bash)` |
| **4** | `toolCall("bash", { command: "pnpm deploy" })` | Deploys build artifact | `assistant` + `toolResult(bash)` |
| **5** | `"Added 3 tests and deployed."` (`stopReason: "stop"`) | `calls.length === 0` → exits loop | Final `assistant` |

On the happy path, 60 lines of TypeScript look magically complete. Now hit it with real usage.

---

## Step 3: Watch Mini-Pi Break on Three Real Production Failures

### Failure 1 — Mid-Run User Interjection (Steering vs Follow-Up)
At Turn 3, while `pnpm test` is running, the user realizes production is in a freeze and types:
> `"Stop — skip deploy, only run lint."`

Mini-Pi has no input queue. Either the user hammers `Ctrl+C` (aborting the process and losing in-memory `messages[]`) or waits helplessly while Turn 4 executes `pnpm deploy`.

- **Pi `v1.11.0` fix**: Nested `runLoop` in `packages/agent/src/agent-loop.ts` separates **Steering** (polled inside the inner loop *between* tool rounds so it redirects Turn 4 before `deploy` runs) from **Follow-up** (polled in the outer loop *only after* the agent would otherwise stop). See [Ch 03 · `runLoop`, Queues & Parallel Tools](/pi-agent/ch03/agent-loop).

### Failure 2 — Turn 42 Context Window Overflow
After 42 turns of stack traces, `bash` logs, and file reads, `messages[]` hits 213,462 tokens against a 200,000-token context window. Anthropic returns HTTP 400 (`prompt is too long`). Mini-Pi crashes and throws away the entire session.

- **Pi `v1.11.0` fix**: `isContextOverflow()` in `packages/ai/src/utils/overflow.ts` detects 28 provider overflow patterns plus silent and length-stop overflows, then triggers append-only JSONL compaction (`packages/coding-agent/src/core/compaction/compaction.ts`) that never splits a `toolCall` from its `toolResult` and summarizes split-turn prefixes cleanly. See [Ch 02.2](/pi-agent/ch02/auth-cost-retries) and [Ch 04](/pi-agent/ch04/coding-agent-core).

### Failure 3 — Mid-Session Model Switch (Foreign Thinking + Tool Call IDs)
Halfway through debugging, you switch from OpenAI Responses (`o3` with 450-character pipe-delimited `call_abc|item_xyz` IDs and encrypted reasoning items) to Anthropic Claude (which rejects IDs over 64 chars or containing `|`, and rejects foreign thinking signatures). Mini-Pi forwards raw `messages[]` and immediately gets HTTP 400.

- **Pi `v1.11.0` fix**: Two-pass `transformMessages()` in `packages/ai/src/api/transform-messages.ts` drops cross-model `thinking` blocks (`v1.3+`), normalizes tool call IDs across both `toolCall` and `toolResult`, downgrades images for non-vision models, strips aborted/errored turns, and synthesizes `"No result provided"` for orphaned tool calls. See [Ch 02.1](/pi-agent/ch02/streaming-and-wire-apis).

> **Footgun**
> Notice one more bug hiding in our 60-line Mini-Pi: `edit` used `src.replace(oldText, newText)`, which silently edits only the *first* occurrence if `oldText` appears twice and destroys CRLF line endings. Pi's real `edit` tool runs a **6-gate algorithm** with fuzzy uniqueness checking and `widenReplacementsToLines` ([Ch 04](/pi-agent/ch04/coding-agent-core)).

---

## Step 4: Interactive Evolution Lab (`LAB Z.0`)

Walk all 6 architectural stages — from our 15-line raw stream, through Mini-Pi and full Pi Agent, all the way to Pi Durable (`SIGKILL` recovery), `pi-env`, and Pi Roam. Toggle **Failure Injected** on each stage to watch the exact production failure that motivates the next layer.

<LiveLab id="Z.0" />

---

## Try Breaking This

1. **Duplicate tool call IDs**: Modify Mini-Pi's loop to throw an exception on the second tool call of a 2-tool batch without pushing a `toolResult` for it. What happens on the next LLM call when the provider validates `toolCall` ↔ `toolResult` pairing? Compare with Pi's mid-batch `"Operation aborted"` synthesis in [Ch 03](/pi-agent/ch03/agent-loop).
2. **Large `write` argument streaming**: Imagine the model streams a 120 KB file inside a `write` tool call in 500-byte chunks. If you run `JSON.parse()` on every chunk to show live previews, how many total bytes do you parse? That quadratic blowup (`O(n²)`) is why `pi-ai` built `StreamingJsonParser` in [Ch 02.1](/pi-agent/ch02/streaming-and-wire-apis).
3. **Kill the process at Turn 4**: Suppose `SIGKILL` hits Mini-Pi halfway through `bash("pnpm deploy")`. Even if you wrote every finished message to a JSONL file, why can't you safely auto-rerun Turn 4 on restart? Keep that question in mind — it is the entire opening problem of [Book 02 · Pi Durable Lesson 0](/pi-durable/zero-to-hero).

**Next**: [Ch 01 · Architecture & 12-Package Monorepo `v1.11.0` →](/pi-agent/ch01/monorepo)

> **Sources**: `packages/ai/src/api/stream.ts`, `packages/agent/src/agent-loop.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/ai/src/utils/overflow.ts`, `packages/coding-agent/src/core/agent-session.ts`.
