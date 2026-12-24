---
title: "Things Layer, Rule (c) vs here: true & The World Engine"
---

<div class="section-kicker">PI ROAM / CH 03 · THINGS & WORLD ENGINE</div>

# Things Layer, Rule (c) vs `here: true` & The World Engine

---

Instead of letting 44 plugins invent 44 incompatible inheritance hierarchies and ACL tables, Pi Roam builds a unified **Things Layer** (`apps/roam/src/things/`, served by core facet `pi.things`) and pairs it with **`World`**, an in-memory, zero-SQL authorization engine wired directly into Chord commits.

## 1. Workspace Tree, Inheritance/Override & Collaborative Text

- **Workspace**: A tree rooted at `PI_WORKSPACE` (stored as `"Root"`, rendered as **`Global`** via `src/things/names.ts`), typically `Global → Project (pi.coding.project) → Session (pi.sessions.session)`. Workspace kinds may declare `leaf: true` (no children), `agent: true` (hosts autonomous agents), and `making` (atomically creates `fixed` or `starter` Things in the same commit as the workspace).
- **Thing, Kind & Interface**: Every entity belongs to one workspace and one `Kind` (`<plugin>Plugin.thing`). Multiple Kinds can implement shared `Interface`s (`Machine`, `ModelProvider`, `AgentTools`, `Vault`), enabling automatic plugin discovery.

Downward flow from ancestor workspaces is evaluated by **`accessHere`** at **`apps/roam/src/things/rules.ts:88-105`**:

| Mode / Property | Resolution Semantics | Examples |
| --- | --- | --- |
| **Additive** (default) | Multiple instances per workspace; all ancestor Things flow down unless explicitly hidden via `hideThing` | Markdown docs, prompt instructions, logins |
| **Override (`override: true`)** | At most one instance per workspace; nearest non-hidden instance wins. **Crucial rule**: explicitly hiding an ancestor's override Thing **silences that Kind** at and below this workspace—it does **not** fall back to an older ancestor | `pi.tools.coding`, `AGENTS.md`, skills, session defaults |
| **Quiet Place (`showsThings: false`)** | Cuts off ordinary inherited Things from ancestors | Isolated projects, guest sandboxes |
| **Locked Seed (`policy.value` + `lock: true`)** | Admin Device Policy seed that **pierces all `hideThing` switches and Quiet Places** | Enterprise audit tools, locked model policies |

Reusable lifecycle patterns eliminate boilerplate tables: **`seed`** (singleton at `Global`), **`keyed`** (deterministic UUIDv5 via `thingIdFor` so recreated entities re-attach references), **`kept`** (`kept.ts` / `keep-from-file.ts` with config-generation fences syncing disk files like `pi.json`/`mcp.json`), and **`thingValue`** (versioned JSON documents without custom SQLite tables).

For concurrent human + agent document editing (`plugins/markdown-documents`), the Things layer ships **`TextServer`**, a CRDT-lineage shared text engine that automatically **folds** tombstones when overhead exceeds **`25% + 16 KiB`** (retaining `KEEP_MEMBERS = 1024`) and maintains drifting **`TextAnchor`**s so inline comments stay pinned across edits.

## 2. Parties, Role Ladder, Rule (c) vs `here: true` & Elevations

Parties come in three forms: `{ kind: "person" }`, `{ kind: "group" }`, and **`{ kind: "agent", session }`**—making each session's agent a first-class principal on the five-rung role ladder (`src/things/role-at.ts`, `rung-table.ts`, `thing-rung.ts`):

```text
none  <  viewer  <  participant  <  editor  <  admin
```

Roles inherit downward unless a workspace is marked **`Private`**, which **blocks all inherited roles except `admin`**.

### Rule (c) (`thing-rung.ts:41-50`) vs `here: true` (`rules.ts:147-156`)

When any party accesses an **ancestor** workspace's Thing *through* a **descendant** workspace (e.g., reaching a `Project` or `Global` Thing from inside a `Session`), two functions determine the exact effective permissions:

1. **Rule (c) — `thingRole` (`apps/roam/src/things/thing-rung.ts:41-50`)**:
   ```ts
   const capped = lowerRole(through.role, participant);
   const role = higherRole(home.role, capped);
   ```
   Rule (c) specifically caps a **descendant `Editor` (human or session agent)** down to **`Participant`** on ancestor Things (while preserving any higher `home.role` the party already holds on the ancestor itself, or via an explicit Elevation). A session's agent is `Editor` of its own session, so it can edit session artifacts freely while automatically dropping to `Participant` on `Project`/`Global` docs and configs—and a collaborator granted `Editor` only on a sub-project faces the exact same safeguard.
2. **`here: true` Ticks — `ticksThrough` (`apps/roam/src/things/rules.ts:147-156`)**:
   Some capabilities should reflect the caller's **uncapped role at the descendant workspace** instead of the capped ancestor role. The canonical pair sits on `Machine` (`plugins/environments/contract.ts:41-48`):
   - **`Machine.use`**: `{ for: "people", atLeast: editor, here: true }` — lets a human who is `Editor` at a `Project` or `Session` still **use** (run terminals/commands on) a machine registered at `Global`, even though Rule (c) caps them to `Participant` on the machine Thing itself.
   - **`Machine.work`**: `{ for: "agents", atLeast: viewer }` — agents only need `Viewer` to work on inherited machines, so they do not need `here: true`.
   (`here: true` ticks still grant nothing if the party's resolved role on the Thing is `none`.)
3. **Temporary Elevations (`src/things/elevations.ts:53-57`)**:
   When an agent legitimately needs to modify an ancestor config or install a plugin, it invokes **`pi__things__workspace__ask_elevation`**. Upon human approval, the elevation grants temporary `Admin` (time-bounded or revocable via Take back). **Automatic containment**: when `elevations.ts:53-57` grants an elevation to an **agent (`party.kind === "agent"`)** outside/above its session, `closeOutside(...)` atomically marks that session **`Private`** in the same transaction so other collaborators cannot piggyback on the elevated agent.

## 3. The `World` Engine: Zero-SQL Admission & Zero Existence Oracle

`ThingsStore` (`src/things/store.ts`) is the **sole writer** of all Things tables, wrapping every mutation in `guarded(...)` inside Chord's synchronous **`tx.check`** so authorization, Device Policy locks (`checkLocks`), and SQLite writes execute as one atomic decision.

**`World`** (`src/things/world.ts`, `caches.ts`, `world-views.ts`) hooks `self.subscribeCommit` to maintain derived in-memory indices with zero read lag:
- **Active-only cache**: Only `where: { archivedAt: 0 }` rows stay resident.
- **Selective memoization**: Caches `WorkspaceAccess` for non-leaf containers and actively observed workspaces—deliberately skipping idle leaf sessions to bound memory.
- **Zero-SQL admission (`Gives`)**: Feeds `{ workspace, callerKey }` grants straight into each Kind's `admitThing` with **0 SQL queries**.
- **Zero existence oracle**: Missing, hidden, and unauthorized Things all return the **identical `denied`**, eliminating ID enumeration.
- **Crash-safe deletion & `RunningCalls` re-run (`removal.ts`, `calls.ts`)**: Permanent deletion detaches the row atomically and schedules durable cleanup jobs (`pi.things.retire`, `remove`, `gone`, `sign-out`). Because concurrent RPCs may still be in flight at deletion time, `RunningCalls` tracks active calls and **re-runs `deleted`/`workspaceGone` cleanup hooks after they drain** so slow writes cannot resurrect deleted data.

<LiveLab id="R.2" />

> **Next:** [Chapter 4: Sessions, Harness, Code Mode, Subagents & Search →](/pi-roam/ch04/sessions-harness-codemode)

> Sources: `apps/roam/src/things/rules.ts`, `thing-rung.ts`, `role-at.ts`, `elevations.ts`, `world.ts`, `store.ts`, `calls.ts`, `kept.ts`, `plugins/environments/contract.ts`
