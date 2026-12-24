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
