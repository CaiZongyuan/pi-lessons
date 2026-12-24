---
title: "Ch 07 · Security Boundaries, pi-telemetry Producers & Evals"
---

<div class="section-kicker">PI AGENT · CH 07 · SECURITY, TELEMETRY & EVALS</div>

# Ch 07: Security Boundaries, `pi-telemetry` Producers & Evals

## Watch It Break: Three Operational Blind Spots

Once Pi runs inside real developer workflows and CI pipelines, three subtle failure modes emerge:

1. **Misplaced trust assumptions**: A team assumes Pi's local `coding-agent` process prevents a prompt-injected `bash` command from reading `~/.ssh` or `process.env.OPENAI_API_KEY`. It does not — `pi` runs as your OS user!
2. **Opaque latency & silent telemetry anxiety**: When a turn takes 19 seconds, you can't tell whether time went to OAuth token refresh, 3 provider retries, compaction, or a slow `rg` scan — while simultaneously enterprise users refuse tools that phone home install analytics.
3. **Documentation drift**: Docs claim a CLI flag or extension hook works one way, code evolves over 7 minor releases, and agents reading `docs/` follow stale examples and break.

Pi `v1.11.0` addresses all three with an explicit local security model, a local-first **`@earendil-works/pi-telemetry`** pipeline (after completely removing install telemetry in `v1.7.0`), and a Dockerized **9-eval verification suite**.

---

## 1. The Local-User Security Boundary

Pi's threat model is intentionally honest rather than theatrical:

- **Default boundary = the local OS user**: When you trust a project and run `pi` natively on your workstation, `bash`, `powershell`, `read`, `write`, `edit`, and trusted project extensions execute with your exact OS user privileges and environment variables.
- **What the Project Trust Ladder *does* protect**: Opening an *untrusted* repository blocks automatic execution of `.pi/extensions/`, `.pi/packages/`, and project `.pi/settings.json` overrides until you explicitly approve it ([Ch 05](/pi-agent/ch05/config-trust-extensions)).
- **When you need hard isolation**: Do not rely on ad-hoc host command denylists. Isolate the whole process or isolate tools inside a real container/VM — see the **4 official containerization & Gondolin patterns** in [Ch 08](/pi-agent/ch08/v111-pi-schema-gondolin), or use **Pi Roam's** Server Secrets Vault + isolated 55 MiB session workers ([Book 03 · Pi Roam](/pi-roam/)).

---

## 2. `ClientIdentity` + `PI_ATTRIBUTION` (Install Telemetry Removed in `v1.7.0`)

In **`v1.7.0`**, Pi **completely deleted install/update phone-home telemetry** — both the `enableInstallTelemetry` setting and the `PI_TELEMETRY` environment variable are gone from the codebase.

In their place, outbound HTTP identification and local observability are cleanly separated:

1. **Explicit Request Attribution (`ClientIdentity` + `PI_ATTRIBUTION`)**:
   - Defined in `packages/ai/src/utils/identity.ts` and defaulted in `packages/agent/src/agent-loop.ts:40`:
     ```ts
     export const DEFAULT_AGENT_IDENTITY: ClientIdentity = {
       attribution: PI_ATTRIBUTION,
       client: "pi-agent-core",
     };
     ```
   - Replaces legacy `getPiUserAgent()`. Callers and downstream apps override `ClientIdentity` field-by-field (`client`, `attribution`) so model providers receive clean, explicit `User-Agent` / attribution headers — zero hidden background pings.

2. **Real `pi-telemetry` Producers (`@earendil-works/pi-telemetry`, 1,473 LOC)**:
   - Unlike early `v1.0.4` where `pi-telemetry` had mostly empty contracts, `v1.11.0` ships active, schema-typed producers across both `pi-ai` and `pi-durable`:
     - **`AI_TELEMETRY_SCHEMA`** (`packages/ai`): Spans and metrics for provider requests, retry attempts (`onResponse`), streaming TTFT/duration (`durationMs`), token usage, and cost attribution.
     - **`DURABLE_TELEMETRY_SCHEMA`** (`packages/durable/src/harness/telemetry.ts`): Spans for atomic commits, group-commit batches, task phase transitions, sleeping/signal wakeups, and compaction races.
   - **Context propagation, Span Links, `TelemetryStore` & `renderTrace()`**:
     - Carries `TelemetryCarrier` across async boundaries and process hops (and even across durable task restarts!).
     - **`TelemetryStore`** buffers spans/metrics locally (backed in Chord/Roam by `@earendil-works/chord/telemetry-sqlite` with `maxQueuedSpans = 10_000`), and **`renderTrace()`** (`@earendil-works/pi-telemetry/render`) renders waterfall flamegraphs right inside terminals or diagnostics without requiring an external SaaS collector.

> **DOC ≠ CODE Note (Verified in `v1.11.0`)**
> `packages/telemetry/README.md` was updated to document `AI_TELEMETRY_SCHEMA` and `DURABLE_TELEMETRY_SCHEMA`, though a stray mention of a non-existent `AGENT_TELEMETRY_SCHEMAS` constant remains in the README prose. Always import `AI_TELEMETRY_SCHEMA` from `@earendil-works/pi-ai` and `DURABLE_TELEMETRY_SCHEMA` from `@earendil-works/pi-durable`.

---

## 3. `@earendil-works/pi-evals`: 3 Host Evals + 6 Docs Evals

Pi tests itself by running **real Pi agents inside isolated Docker containers** (`packages/evals/docker/Dockerfile`) against deterministic local mock servers (`acme-server.ts`) and grading the outputs automatically:

| Category | Exact Eval Suites (`packages/evals/evals/`) | What They Verify |
| --- | --- | --- |
| **3 Host Evals** | `smoke.eval.ts`, `codemode-tools.eval.ts`, `documentation-audit.eval.ts` | End-to-end tool loop execution, Codemode `api()` discovery & QuickJS script accuracy across 30+ catalog fixtures (`lab/catalog/*.json` & `lab/scenarios/*.ts`), and automated doc-vs-code audits |
| **6 Docs Evals** | `custom-provider.docs.eval.ts`, `extensions.docs.eval.ts`, `models.docs.eval.ts`, `openai-provider.docs.eval.ts`, `prompt-templates.docs.eval.ts`, `tui.docs.eval.ts` | Gives a fresh Pi agent *only* the official `docs/*.md` guide and asks it to build a working custom provider, extension, model config, OpenAI compat adapter, prompt template, or TUI component — failing the eval if the docs omit a required import or API nuance! |

> **Key Invariant**
> A Docs Eval treats documentation as executable specification: if an agent reading `docs/extensions.md` cannot build a compiling, passing extension on the first try inside a clean container, that is a bug in the documentation.

---

## Try Breaking This

1. **Trace a slow turn locally**: Wire `TelemetryStore` + `renderTrace()` to a session hitting a 429 retry and a compaction. Which span links connect the retried `pi-ai` request to the parent `AgentSession` turn?
2. **Audit your threat model**: Suppose you run `pi` on a repo containing untrusted code with `ANTHROPIC_API_KEY` exported in your shell. If you trust the project so tests can run via `bash`, can a malicious test read `process.env.ANTHROPIC_API_KEY`? (If your answer is "yes, and I want to block that," move directly to [Ch 08](/pi-agent/ch08/v111-pi-schema-gondolin)!)
3. **Why keep `docs/` evals inside Docker?**: Think about what happens if a `tui.docs.eval.ts` run accidentally reads your host `~/.pi/agent/settings.json` or cached `node_modules` instead of a clean container image.

**Next**: [Ch 08 · `pi-schema` Eval-Free Compiler & Gondolin Isolation →](/pi-agent/ch08/v111-pi-schema-gondolin)

> **Sources**: `packages/ai/src/utils/identity.ts`, `packages/telemetry/src/`, `packages/durable/src/harness/telemetry.ts`, `packages/evals/evals/`, `packages/coding-agent/CHANGELOG.md` (v1.7.0).
