---
title: "Ch 08 · pi-schema Eval-Free Compiler & Gondolin Isolation"
---

<div class="section-kicker">PI AGENT · CH 08 · v1.11.0 SCHEMA & ISOLATION</div>

# Ch 08: `pi-schema` Eval-Free Compiler & Gondolin Isolation

## Watch It Break: Two Production Walls That Forced `v1.5.0`–`v1.11.0` Rewrites

Two completely different walls broke Pi `v1.0.4` in real production deployments:

1. **The `eval()` / CSP wall**: Traditional JSON Schema validators (Ajv, TypeBox `TypeCompiler`) compile schemas using `new Function(...)`. Deploy Pi into Cloudflare Workers, a strict-CSP browser extension, or Node with `--disallow-code-generation-from-strings`, and startup immediately crashes with `EvalError: Code generation from strings disallowed for this context`. Worse, an untrusted MCP server sending a dangling `$ref` crashed tool registration outright.
2. **The host-OS sandbox illusion**: Pi `v1.0.4` shipped `examples/extensions/sandbox/` built on host OS sandboxes (Seatbelt / Bubblewrap). In practice, OS-specific policy profiles broke frequently across Linux distros and macOS updates — and worse, lulled users into believing their shell API keys were protected when they weren't.

In `v1.5.0`–`v1.11.0`, Pi replaced both with **`@earendil-works/pi-schema`** and **4 cleanly stratified container/micro-VM isolation patterns** (including **Gondolin `0.14.0`**).

---

## 1. `@earendil-works/pi-schema`: Zero-Dep, Eval-Free Closure Compiler

`packages/schema/` (`4,307` LOC) compiles JSON Schema Draft 2020-12 and Draft 7 into **nested pure JavaScript closures** — zero `eval`, zero `new Function`, **zero runtime dependencies**, and only **8.5 KB gzipped**.

### Key Numbers & Compliance (`v1.11.0`)

| Metric | Verified Value | Engineering Detail |
| --- | --- | --- |
| Bundle size & deps | **8.5 KB gzip · 0 runtime deps** | Runs natively in Node, browsers, QuickJS, and Cloudflare Workers |
| JSON-Schema-Test-Suite | **2,222 / 2,223** core tests | Draft 2020-12: `1,297/1,298`; Draft 7: `925/925`; Formats (`/formats` subpath): `895/895` |
| Validation latency | **`31 ns`** (`read` tool) · **`411 ns`** (nested tagged union) | `lit()`-discriminated object unions compile to `O(1)` tag dispatch; zero allocations on valid fast path |
| Diagnostics | Lazy JSON Pointer compilation | `check(v)` runs the fast boolean closure; `errors(v)` compiles diagnostic walkers *only* after the first failure; `validate(v)` returns `{ ok, value \| errors }` without coercion |

### Three-Pass Coercion (`compile(schema, { coerce: true })`)
LLM tool calls frequently emit `"42"` instead of `42` or `null` for omitted optional properties. `parse(v)` / `coerce(v)` (`packages/schema/src/coerce.ts`) runs a deterministic **3-pass structural-sharing coercion**:
1. **Pass 1**: Strip `null` values on optional properties.
2. **Pass 2**: Apply TypeBox `1.3.27` `Value.Convert` compatibility rules.
3. **Pass 3**: Apply Ajv-style primitive coercion by JSON Schema `type`.

### Hardening Against Malformed External MCP Schemas
External MCP servers regularly ship broken `$ref`s or legacy Draft 7 definitions:
- **`draft: "2020-12" | "7"`**: Supports both modern and legacy tool schemas.
- **`unresolvedRefs: "reject"`** (vs. `"throw"`): Compiles any dangling `$ref` into a closure that simply returns `false` instead of crashing extension/MCP registration for the whole session!
- **TypeBox `Static<T>` Compatibility & `equal(a, b)`**: `packages/schema/src/typebox-static.ts` derives TypeScript types for existing TypeBox 1.x schemas without installing `typebox` at runtime, and `equal(a, b)` replaces `typebox/value` across the monorepo. Meanwhile, `coding-agent`'s virtual module `pi-ai-extension-view.ts` keeps legacy third-party extensions importing `Type` working seamlessly (note: non-standard TypeBox runtime hooks like `Type.Refine`, `Type.Codec`, and `Format.Set` no longer execute during `pi-schema` validation).

---

## 2. Four Official Containerization & Isolation Patterns (`v1.11.0`)

In `v1.5.0`, Pi removed `examples/extensions/sandbox/` and documented **4 honest isolation architectures** in `packages/coding-agent/docs/containerization.md`:

| # | Pattern | Isolation Granularity | Real Credential Boundary | Entry / Implementation |
| --- | --- | --- | --- | --- |
| **1** | **Plain Docker** | Entire `pi` process inside container | Separate named volume `pi-agent-home` (**never** bind-mount host `~/.pi/agent`!) | `Dockerfile.pi` on `node:24-bookworm-slim` + `npm install -g --ignore-scripts @earendil-works/pi-coding-agent` |
| **2** | **Docker Sandboxes** | Container sandbox + host secret proxy | **Strong key isolation**: real API keys stay in the host proxy and are injected into outbound HTTP via `sbx secret set` / `sbx secret set-custom` — the agent container never sees raw keys | `sbx run --kit "docker.io/sbx/pi-kit:latest" pi` |
| **3** | **NVIDIA OpenShell** | Policy-governed sandbox (FS, process, network egress, credentials) | Policy-controlled gateway; files enter/exit explicitly via `upload` / `download` | `openshell sandbox create --name pi-sandbox --from pi -- pi` |
| **4** | **Gondolin `0.14.0` Micro-VM** | **Tool-level**: `pi` stays on host, 7 built-in tools run inside a local QEMU Linux Micro-VM | **NOT an env-var credential boundary!** VM inherits host env vars; isolates kernel, processes & FS (`/workspace` ← `cwd`) | `packages/coding-agent/examples/extensions/gondolin/` (`@earendil-works/gondolin@0.14.0`, Node `>= 23.6` + QEMU) |

### Gondolin `0.14.0`: Exact In-VM vs. On-Host Boundary

| Runs INSIDE Gondolin QEMU Micro-VM (`cwd` → `/workspace`) | Stays ON THE HOST Machine |
| --- | --- |
| Built-in `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls` + interactive `!` shell commands | `pi` Node process, `pi-tui` terminal UI, outbound LLM HTTP calls, and **all third-party extension tools** (not auto-routed into the VM!) |

> **Footgun**
> Never treat Gondolin alone as a prompt-injection firewall for `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` — Gondolin isolates your host filesystem and kernel, **not** inherited environment secrets or arbitrary third-party extension tools. If your threat model requires hiding API keys from untrusted tool execution, use **Docker Sandboxes** (host proxy secret injection), **NVIDIA OpenShell**, or **Pi Roam's** Server Secrets Vault + isolated workers ([Book 03 · Pi Roam](/pi-roam/)).

---

## Try Breaking This

1. **Test `unresolvedRefs: "reject"` vs. `"throw"`**: Pass `{ "$ref": "#/$defs/Missing" }` into `compile(schema, { unresolvedRefs: "reject" })`. Verify that compiling succeeds while `validator.check(anything)` returns `false` cleanly.
2. **Choose the right isolation boundary**: A teammate wants interactive host TUI + theme + custom fonts, wants untrusted `npm test` scripts kept off their macOS host filesystem, AND wants to prevent `bash` from printing `OPENAI_API_KEY`. Why isn't Gondolin *alone* enough, and which pattern satisfies all requirements?
3. **Hit the final wall of single-process Pi Agent**: Even with `pi-schema` and Gondolin, what happens if `SIGKILL` or a laptop lid close kills your Node process halfway through `bash("pnpm deploy")`? That exact failure launches **[Book 02 · Pi Durable (Lesson 0: Build a Crash-Safe Mini-Durable from Scratch) →](/pi-durable/zero-to-hero)**.

> **Sources**: `packages/schema/src/{compiler,checks,validator,coerce,builders,typebox-static}.ts`, `packages/coding-agent/docs/containerization.md`, `packages/coding-agent/examples/extensions/gondolin/`, `packages/coding-agent/src/core/extensions/virtual-modules.ts`.
