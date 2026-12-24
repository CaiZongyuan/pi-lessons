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
