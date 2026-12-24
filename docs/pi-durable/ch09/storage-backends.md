---
title: "Ch 09 · 5 Storage Backends, SQLite Schema v3 & JSONL flushDir"
---

<div class="section-kicker">PI DURABLE · CH 09 · STORAGE BACKENDS</div>

# Ch 09: 5 Storage Backends, SQLite Schema v3 & JSONL `flushDir`

## Watch It Break: Power Loss Truncation & Lone Surrogate Corruption

Two ugly real-world storage bugs wait for anyone building crash-safe persistence from scratch:

1. **The missing directory entry on power loss**: Your JSONL backend writes a brand-new sidecar file, calls `fsync(fd)` on the file, and commits. Then power drops. On ext4/APFS, `fsync(file)` flushes file data, **not the parent directory inode** — on reboot, the newly created file vanishes completely, or a torn tail line leaves half a JSON object!
2. **JSON-encoded index strings & lone surrogates**: Storing SQLite indexed columns (`tasks.kind`, `submissions.request_id`, `documents.kind`, `documents.key_value`) as JSON string literals (`'"pi.live"'`) complicates queries, yet migrating them to plain UTF-8 text via `json_extract(col, '$')` silently corrupts data if a string contains an escaped lone UTF-16 surrogate (`\ud800`–`\udfff`) or `\u0000` NUL!

Pi Durable `v1.11.0` hardens storage across **5 pluggable backends** — all tested against the identical conformance suite (`packages/durable/src/testing/storage-conformance.ts`).

---

## 1. The 5 Storage Backends (`v1.11.0`)

| Backend | Subpath / Source | Best For | Key `v1.11.0` Upgrades |
| --- | --- | --- | --- |
| **`MemoryStorage`** | `@earendil-works/pi-durable/storage/memory` | Unit tests, ephemeral sandboxes, fast replay checks | Deep-freezes records (`freezeJson`) to catch accidental caller mutations |
| **`SqliteStorage`** | `@earendil-works/pi-durable/storage/sqlite` | Production Node servers & **Cloudflare Durable Objects** (`openDurableObjectSqliteStorage`) | **Schema v3** (below), `STRICT` tables, Group Commit support, `next_id` stored as `TEXT` so `node:sqlite` never fails on >53-bit integers |
| **`JsonlStorage`** | `@earendil-works/pi-durable/storage/jsonl` | Human-inspectable file logs, local CLI & offline audit | Sidecar + commit marker, **`fsync` + `flushDir`** (`v1.8.0`), **`{ readOnly: true }`** offline inspection mode (`v1.5.1`) |
| **`IndexedDbStorage`** | `@earendil-works/pi-durable/storage/indexeddb` | Browser-native offline agents (`v1.4.0+`) | Full Durable Storage contract in IndexedDB with zero server required |
| **`StoreStorage`** | `@earendil-works/pi-durable/storage/store` | **Pi Roam** & Chord v2 multi-object apps (`v1.5.0+`) | Shares one `ChordStore` SQLite DB & Outbox via `ChordStore.commitSeries()` + `Storage.publishing()` (see [Ch 11](/pi-durable/ch11/chord-and-pi-env)) |

---

## 2. SQLite Schema Evolution (`v1 → v2 → v3`) & Cloudflare DO

`packages/durable/src/storage/sqlite/migrations.ts` applies strictly atomic, versioned migrations:
- **Schema v1**: Creates `durableMetadata`, `recordIds`, `conversations`, `entries`, `tasks` (5 statuses), `submissions`, `documents`, and `documentRevisions` — every table declared **`STRICT`** with `CHECK (json_valid(record))`.
- **Schema v2**: Rebuilds `tasks` (since SQLite cannot alter a `CHECK` constraint in place) to add the 6th task status **`'sleeping'`** (`CHECK (status IN ('pending', 'running', 'waiting', 'sleeping', 'completing', 'terminal'))`).
- **Schema v3 (Plain-Text Indexed Strings)**:
  - Converts `tasks.kind`, `submissions.request_id`, `documents.kind`, and `documents.key_value` from JSON string literals to plain text via `json_extract(col, '$')`.
  - **Pre-flight safety guard**: Before running any `UPDATE`, v3 inserts into a temporary `CHECK` table that explicitly refuses migration with `"an indexed string holds a lone surrogate or NUL, which plain text cannot keep"` if any column matches `*\\ud[89a-f]*` or `*\\u0000*` — making silent corruption impossible!
- **Cloudflare Durable Objects**: Built atop `@earendil-works/chord/sqlite/cloudflare` (`openDurableObjectSqliteStorage`), running the exact same SQLite schema and migrations inside Cloudflare's synchronous DO SQLite engine!

---

## 3. JSONL Sidecar + Commit Marker, `fsync` / `flushDir` & `{ readOnly: true }`

How does `JsonlStorage` achieve multi-record atomicity on a plain filesystem without SQLite?
1. **Commit marker discipline**: Each atomic commit appends all its records followed by a terminal **commit marker line** carrying `seq`.
2. **Sidecar & directory durability (`fsync` + `flushDir`)**: In `v1.8.0`, `FileSystem.flushDir(path, context)` became a **required** contract method (`packages/durable/src/env/index.ts:316`). Creating or atomically renaming JSONL/sidecar files flushes both file bytes (`fsync`) *and* the parent directory (`flushDir`) so sudden power loss never loses directory entries.
3. **Crash truncation recovery vs. corruption detection**:
   - An **incomplete tail** (records after the last valid commit marker, or a partial final line truncated mid-write) is safely rolled back/truncated on reopen — restoring exact pre-crash atomicity!
   - Bit-rot or malformed JSON *before* an already-committed marker throws **`JsonlCorruptionError`** rather than silently dropping committed history!
4. **Offline Read-Only Inspection (`{ readOnly: true }`, `v1.5.1`)**: Opens a JSONL session without acquiring write locks or truncating files — letting CLI tools and dashboards safely inspect live or archived logs.

---

## 4. Interactive Lab: JSONL Sidecar, `fsync` / `flushDir` & Crash Truncation Simulator (`LAB D.9.5`)

Cut power mid-commit before the commit marker, corrupt an earlier committed line, or omit `flushDir` to watch the exact boundary between safe tail recovery and `JsonlCorruptionError`:

<LiveLab id="D.9.5" />

---

## Try Breaking This

1. **Tail truncation vs. mid-log corruption**: In `LAB D.9.5`, inject a crash halfway through writing batch #4 (before its commit marker), then corrupt 1 byte inside committed batch #2. Why does Pi Durable recover silently from the first yet throw `JsonlCorruptionError` on the second?
2. **Test Schema v3's lone-surrogate guard**: Why does `migrations.ts:127` strip escaped backslashes (`replace(column, '\\\\', '')`) before checking `GLOB '*\\ud[89a-f]*'`? (Hint: think about the literal two-character string `\\ud800` vs. the JSON escape `\ud800`!)
3. **Choosing a backend**: You want browser offline mode, local CLI inspectability, and multi-process Pi Roam sync. Map each requirement to the exact backend from the 5-backend table above.

**Next**: [Ch 11 · Chord v2 Integration & Rust `@earendil-works/pi-env` Daemon →](/pi-durable/ch11/chord-and-pi-env)

> **Sources**: `packages/durable/src/storage/{memory,sqlite,jsonl,indexeddb,store}/`, `packages/durable/src/storage/sqlite/migrations.ts`, `packages/durable/src/env/index.ts`, `packages/durable/src/testing/storage-conformance.ts`.
