// mini-roam.ts — clean on day 1, breaks in 4 distinct ways in production
import http from "node:http";
import { spawn } from "node:child_process";
import { WebSocketServer } from "ws";

type Session = {
  id: string;
  role: "admin" | "editor" | "viewer";
  messages: { role: string; text: string }[];
  pty?: ReturnType<typeof spawn>;
  pendingApproval?: (approved: boolean) => void; // Pins the call stack & heap while waiting for a human
};

const sessions = new Map<string, Session>();
const plugins = new Map<string, { onTool?: (name: string, args: unknown) => Promise<unknown> }>();
const secrets = { openaiKey: process.env.OPENAI_API_KEY! }; // Lives in the same heap as every session & tool

const server = http.createServer(async (req, res) => {
  // 1) Cookie auth: browsers scope cookies by host, NEVER by port on localhost!
  if (req.url === "/login") {
    res.setHeader("Set-Cookie", "pi_session=secret-owner-token; HttpOnly; Path=/");
    return res.end("ok");
  }
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) {
    res.statusCode = 401;
    return res.end("unauthorized");
  }
  // 2) Serving agent-generated HTML on the same origin as the Pi UI
  if (req.url?.startsWith("/widget/")) {
    res.setHeader("Content-Type", "text/html");
    return res.end(renderAgentHtml(req.url)); // Same-origin XSS steals auth & APIs
  }
  // 3) Naive plugin reload: no staging, no rollback, tears active RPCs in half
  if (req.url === "/reload") {
    const mod = await import(`./plugins/custom.js?t=${Date.now()}`);
    plugins.set("custom", mod);
    return res.end("reloaded");
  }
  // 4) Sidebar listing forces every session object to stay resident in RAM
  res.end(JSON.stringify([...sessions.values()].map((s) => ({ id: s.id, n: s.messages.length }))));
});

const wss = new WebSocketServer({ server });
wss.on("connection", (ws, req) => {
  if (!req.headers.cookie?.includes("pi_session=secret-owner-token")) return ws.close(1008);
  ws.on("message", async (raw) => {
    const msg = JSON.parse(raw.toString());
    const s = sessions.get(msg.sessionId) ?? { id: msg.sessionId, role: "editor", messages: [] };
    sessions.set(s.id, s);

    if (msg.type === "open_pty") {
      // Child process dies whenever the Node server crashes or restarts
      s.pty = spawn("bash", ["-i"]);
      s.pty.stdout?.on("data", (buf) => ws.send(JSON.stringify({ type: "pty", data: buf.toString() })));
      return;
    }
    if (msg.type === "prompt") {
      // Check-then-write (TOCTOU) + agent inherits unrestricted access to global state
      const reply = { role: "assistant", text: "" };
      s.messages.push({ role: "user", text: msg.text }, reply);
      for await (const tok of streamModel(secrets.openaiKey, s.messages)) {
        reply.text += tok;
        // ~98 B JSON envelope per token (~196 KiB for 2,000 tokens), zero flow control
        ws.send(JSON.stringify({ type: "delta", sessionId: s.id, index: s.messages.length - 1, text: tok }));
      }
    }
    if (msg.type === "tool_call" && msg.needsApproval) {
      // Waiting 3 hours for approval holds RAM hostage and dies on restart
      const ok = await new Promise<boolean>((r) => (s.pendingApproval = r));
      if (ok) await plugins.get("custom")?.onTool?.(msg.name, msg.args);
    }
  });
});

server.listen(8799, "127.0.0.1");
