---
title: "Ch 02 · Records, Group Commit & SessionFailed"
---

<div class="section-kicker">PI DURABLE · CH 02 · SESSION & COMMITS</div>

# Ch 02: Records, Group Commit & `SessionFailed`

## Watch It Break: One Bad Commit Poisoning In-Memory State

Imagine two failures in a durable session engine:
1. **The single-file traffic jam**: 128 independent user conversations are running inside one server backed by a 4 ms remote SQLite / Durable Object disk. If every single commit waits serially in one queue (`tx1 → 4ms fsync → tx2 → 4ms fsync`), peak throughput collapses to ~250 commits/sec (~5 full turns/sec across 128 sessions).
2. **The split-brain rollback bug**: A transaction mutates in-memory caches, allocates IDs `42` and `43`, and then `Storage.commit()` throws an `EIO` / disk-full / platform-reset error — *after* we don't know whether the disk actually persisted the bytes! If the process keeps serving subsequent commits on top of its uncertain in-memory state, memory and disk silently diverge forever.

Pi Durable `v1.11.0` solves both with **5 strongly typed record families**, **key-tracked Group Commit**, and a crystal-clear split between fatal **`SessionFailed`** and recoverable **`StorageRequestError`**.

---

## 1. Five Record Kinds & Monotonic Nominal IDs

Every persisted object in a Session belongs to one of 5 record kinds (`packages/durable/src/types.ts`), each identified by a Session-global monotonic nominal integer `Id<Kind>` (stored in `recordIds`):

| Record Kind | Nominal Type | Reserved / Ordering Rules |
| --- | --- | --- |
| **Conversation** | `ConversationId` | `ROOT_CONVERSATION_ID = 1` is reserved for the root conversation; children record optional `parent` fork and `owner` task/conversation. |
| **Entry** | `EntryId` | Strictly ascending per Session; immutable once committed (modifications use append-only `edits` or `head` markers). |
| **Task** | `TaskId<Result>` | Tracks 6-state machine (`pending \| running \| waiting \| sleeping \| completing \| terminal`), `restarts`, `abortRequested`, and `background`. |
| **Submission** | `SubmissionId` | Inbox items (`input \| write \| continue`) with optional `requestId` deduplication and status `queued \| placed \| done \| unanswered`. |
| **Document** | `DocumentId` | Scoped to `session \| conversation \| task`, storing Base + Delta revisions indexed by `(documentId, seq)`. |

Every atomic commit receives a strictly increasing **`Seq`** (`next_seq`). Note that **gaps in IDs and `Seq` are explicitly legal** — when a transaction aborts *before* reaching storage (e.g., an application `throw` inside the `tx` callback), minted IDs are never reused and no state is written.

---

## 2. Group Commit (`Storage.commit(batches, receive, context)`)

In `v1.5.0+` (`packages/durable/docs/group-commit.md`), `Session` upgraded the single serial mutation queue into **conflict-aware Group Commit**:

- Callbacks that touch **disjoint keys** (e.g., Conversation #12 and Conversation #87) prepare their write batches concurrently and hand a combined array of batches to **`Storage.commit(batches, receive, context)`**.
- A transaction that attempts to read a key already dirtied by an un-published in-flight batch waits cleanly on the Session line until that batch resolves.
- `Storage.commit()` returns either `{ kind: "stored", stored }` (all batches persisted atomically under sequential `seq`s) or `{ kind: "refused", stored, refused }` (where any refused batches retry safely against the newly published state without poisoning the Session).
- Combined with deferred progress commits (`persistWithinMs = 1000`) and an O(1)-per-commit scheduler, this lifts 128 concurrent sessions from **~5 runs/s → ~440 runs/s** and 2,048 sessions from **100 → 805 runs/s**.

---

## 3. `SessionFailed` vs. `StorageRequestError` (and Clean `close()`)

In `v1.11.0`, the legacy `StorageRejected` error was removed and replaced by an unmistakable two-tier error contract (`packages/durable/src/errors.ts`):

| Error Class | When Thrown | Impact on Session |
| --- | --- | --- |
| **`StorageRequestError`** | A **read** method rejects an invalid caller request (unknown conversation ID, mismatched scan cursor) with zero durable effect. | **Non-fatal on reads**: fails *only* that read; the Session keeps running. *(Note: if thrown from `commit()`, it is fatal like any other commit error.)* |
| **`SessionFailed`** | Any `Storage` method throws an unexpected I/O / platform error, a commit cannot be adopted, or internal Harness bookkeeping (`scheduler` commit, internal listener, `registry.snapshot()`) throws. | **Permanently poisons the Session**: emits `onReport({ kind: "storage_failed", error })`, refuses all further commits/runs, and closes cleanly. **Fix: close and reopen the Session** — reopening recovers deterministically from whatever actually committed on disk! |
| **`ReadOnlySession`** | A mutating commit or task run is attempted on a Harness opened with `{ readOnly: true }`. | Refuses the write cleanly; Session stays usable for reads. |

### Graceful `close()` Does NOT Increment `restarts`
When a host shuts down cleanly (`harness.close()`), running tasks are transitioned back to **`pending`** without incrementing their `restarts` counter — unlike an abrupt `SIGKILL`, which leaves tasks in `running` on disk so the next boot detects the crash and increments `restarts` against `restartLimit` (default `5`). Graceful deploys and scale-to-zero hibernations therefore never falsely trip crash-loop protection!

> **Footgun**
> Never catch `SessionFailed` and keep calling methods on the same `Session` / `Harness` instance. Because a failed `Storage.commit()` leaves disk state ambiguous until reloaded, the poisoned instance intentionally blocks all future mutations to prevent silent split-brain corruption.

---

## 4. Interactive Lab: Mutation Queue, ID Holes & `SessionFailed` Injector (`LAB D.2.4`)

Compare an application throw inside `tx` (safe rollback leaving an unused ID hole, Session stays healthy) against a `Storage.commit()` I/O fault (fatal `SessionFailed` poisoning requiring clean reopen):

<LiveLab id="D.2.4" />

---

## Try Breaking This

1. **Inspect ID holes**: In `LAB D.2.4`, inject an application error inside transaction #2 after ID `14` was minted. Why does transaction #3 receive ID `15` instead of reusing `14`?
2. **Poison vs. non-fatal read**: What happens if a caller passes an invalid cursor to `storage.scanEntries()` (throwing `StorageRequestError`) vs. if `storage.commit()` throws `StorageRequestError`?
3. **Graceful restart vs. `SIGKILL`**: You perform 10 rolling deploys in a row while a long-running task is active. Why doesn't the task hit `restartLimit = 5` during graceful `close()`, whereas 5 consecutive OOM `SIGKILL`s *do* terminate it?

**Next**: [Ch 03 · Transcript Entries, 10-Rule Context Derivation & Handoff →](/pi-durable/ch03/conversations-context)

> **Sources**: `packages/durable/src/errors.ts`, `packages/durable/src/types.ts`, `packages/durable/docs/group-commit.md`, `packages/durable/docs/spec.md`.
