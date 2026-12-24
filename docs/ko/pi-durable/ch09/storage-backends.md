---
title: "Ch 09 · 5가지 스토리지 백엔드, SQLite 스키마 v3 및 JSONL flushDir"
---

<div class="section-kicker">PI DURABLE · CH 09 · STORAGE BACKENDS</div>

# Ch 09: 5가지 스토리지 백엔드, SQLite 스키마 v3 및 JSONL `flushDir`

## Watch It Break: 정전 시 끝단 잘림과 단독 서로게이트 손상

크래시 안전한 영속화를 바닥부터 구현하는 개발자 앞에는 두 가지 악명 높은 실전 스토리지 버그가 기다리고 있습니다.

1. **정전 시 디렉터리 엔트리 유실**: JSONL 백엔드가 새 사이드카 파일을 쓰고 해당 파일에 `fsync(fd)`를 호출한 뒤 커밋합니다. 바로 그때 전원이 끊깁니다. ext4/APFS에서 `fsync(file)`은 파일 데이터만 플러시할 뿐 **부모 디렉터리의 inode는 플러시하지 않습니다**. 재부팅하고 나면 새로 만든 파일이 흔적도 없이 사라지거나, 끝단 줄이 쓰기 도중 찢어져 반쪽짜리 JSON 객체만 남게 됩니다!
2. **JSON 인코딩된 인덱스 문자열과 단독 서로게이트**: SQLite의 인덱스 대상 컬럼(`tasks.kind`, `submissions.request_id`, `documents.kind`, `documents.key_value`)을 JSON 문자열 리터럴(`'"pi.live"'`) 형태로 저장하면 쿼리가 복잡해집니다. 그렇다고 `json_extract(col, '$')`로 평문 UTF-8 텍스트로 마이그레이션하면, 문자열 안에 이스케이프된 단독 UTF-16 서로게이트(`\ud800`–`\udfff`)나 `\u0000` NUL이 들어 있을 때 데이터가 조용히 손상됩니다!

Pi Durable `v1.11.0`은 **5가지 플러그형 백엔드** 전반에 걸쳐 스토리지를 견고하게 다졌으며, 모든 백엔드가 동일한 적합성 테스트 스위트(`packages/durable/src/testing/storage-conformance.ts`)로 검증됩니다.

---

## 1. 5가지 스토리지 백엔드 (`v1.11.0`)

| 백엔드 | 서브패스 / 소스 | 최적 용도 | `v1.11.0` 핵심 개선 사항 |
| --- | --- | --- | --- |
| **`MemoryStorage`** | `@earendil-works/pi-durable/storage/memory` | 단위 테스트, 일회성 샌드박스, 빠른 리플레이 검증 | 레코드를 깊은 동결(`freezeJson`)하여 호출자의 의도치 않은 변이를 즉시 포착 |
| **`SqliteStorage`** | `@earendil-works/pi-durable/storage/sqlite` | 프로덕션 Node 서버 및 **Cloudflare Durable Objects** (`openDurableObjectSqliteStorage`) | **스키마 v3**(아래 참조), `STRICT` 테이블, 그룹 커밋 지원, `node:sqlite`가 53비트 초과 정수에서 실패하지 않도록 `next_id`를 `TEXT`로 저장 |
| **`JsonlStorage`** | `@earendil-works/pi-durable/storage/jsonl` | 사람이 직접 검사할 수 있는 파일 로그, 로컬 CLI 및 오프라인 감사 | 사이드카 + 커밋 마커, **`fsync` + `flushDir`** (`v1.8.0`), **`{ readOnly: true }`** 오프라인 검사 모드 (`v1.5.1`) |
| **`IndexedDbStorage`** | `@earendil-works/pi-durable/storage/indexeddb` | 브라우저 네이티브 오프라인 에이전트 (`v1.4.0+`) | 서버 없이 IndexedDB에서 전체 Durable Storage 계약을 완전 구현 |
| **`StoreStorage`** | `@earendil-works/pi-durable/storage/store` | **Pi Roam** 및 Chord v2 멀티 오브젝트 앱 (`v1.5.0+`) | `ChordStore.commitSeries()` + `Storage.publishing()`을 통해 단일 `ChordStore` SQLite DB와 Outbox를 공유([Ch 11](/ko/pi-durable/ch11/chord-and-pi-env) 참조) |

---

## 2. SQLite 스키마 진화 (`v1 → v2 → v3`) 및 Cloudflare DO

`packages/durable/src/storage/sqlite/migrations.ts`는 엄격하게 원자적이고 버전 관리되는 마이그레이션을 적용합니다.
- **스키마 v1**: `durableMetadata`, `recordIds`, `conversations`, `entries`, `tasks`(5개 상태), `submissions`, `documents`, `documentRevisions`를 생성합니다. 모든 테이블은 **`STRICT`**로 선언되며 `CHECK (json_valid(record))` 제약을 갖습니다.
- **스키마 v2**: SQLite는 `CHECK` 제약을 제자리(in-place)에서 수정할 수 없으므로 `tasks` 테이블을 재구축하여 6번째 태스크 상태인 **`'sleeping'`**(`CHECK (status IN ('pending', 'running', 'waiting', 'sleeping', 'completing', 'terminal'))`)을 추가합니다.
- **스키마 v3 (평문 인덱스 문자열)**:
  - `tasks.kind`, `submissions.request_id`, `documents.kind`, `documents.key_value`를 `json_extract(col, '$')`를 사용해 JSON 문자열 리터럴에서 평문 텍스트로 변환합니다.
  - **사전 안전 가드**: 어떤 `UPDATE`도 실행하기 전에 v3는 임시 `CHECK` 테이블에 데이터를 삽입하여, 어느 컬럼이든 `*\\ud[89a-f]*` 또는 `*\\u0000*` 패턴과 일치하면 `"an indexed string holds a lone surrogate or NUL, which plain text cannot keep"` 메시지와 함께 마이그레이션을 명시적으로 거부합니다. 덕분에 조용한 데이터 손상이 원천적으로 불가능해집니다!
- **Cloudflare Durable Objects**: `@earendil-works/chord/sqlite/cloudflare`(`openDurableObjectSqliteStorage`) 위에 구축되어, Cloudflare의 동기식 DO SQLite 엔진 안에서 완전히 동일한 SQLite 스키마와 마이그레이션을 실행합니다!

---

## 3. JSONL 사이드카 + 커밋 마커, `fsync` / `flushDir` 및 `{ readOnly: true }`

`JsonlStorage`는 SQLite 없이 일반 파일시스템만으로 어떻게 다중 레코드 원자성을 달성할까요?
1. **커밋 마커 규율**: 각 원자 커밋은 포함된 모든 레코드를 순서대로 추가한 뒤, 마지막에 `seq`를 담은 종단 **커밋 마커 줄(commit marker line)**을 덧붙입니다.
2. **사이드카 및 디렉터리 영속성 (`fsync` + `flushDir`)**: `v1.8.0`부터 `FileSystem.flushDir(path, context)`가 **필수** 계약 메서드가 되었습니다(`packages/durable/src/env/index.ts:316`). JSONL/사이드카 파일을 새로 만들거나 원자적으로 이름을 바꿀 때 파일 바이트(`fsync`)와 부모 디렉터리(`flushDir`)를 *함께* 플러시하므로, 갑작스러운 정전에도 디렉터리 엔트리가 유실되지 않습니다.
3. **크래시 잘림 복구 vs. 손상 감지**:
   - **불완전한 끝단**(마지막 유효 커밋 마커 이후의 레코드, 또는 쓰기 도중 잘린 마지막 줄)은 다시 열 때 안전하게 롤백/잘림 처리되어 크래시 직전의 정확한 원자성을 복원합니다!
   - 이미 커밋된 마커 *이전* 구간에서 발생한 비트 로트(bit-rot)나 잘못된 JSON은 커밋된 이력을 조용히 버리지 않고 **`JsonlCorruptionError`**를 던집니다!
4. **오프라인 읽기 전용 검사 (`{ readOnly: true }`, `v1.5.1`)**: 쓰기 잠금을 잡거나 파일을 잘라내지 않고 JSONL 세션을 엽니다. 덕분에 CLI 도구와 대시보드가 실행 중이거나 아카이브된 로그를 안전하게 검사할 수 있습니다.

---

## 4. 인터랙티브 랩: JSONL 사이드카, `fsync` / `flushDir` 및 크래시 잘림 시뮬레이터 (`LAB D.9.5`)

커밋 마커 직전의 커밋 도중에 전원을 끊거나, 이미 커밋된 앞쪽 줄을 손상시키거나, `flushDir`를 생략해 보면서 안전한 끝단 복구와 `JsonlCorruptionError` 사이의 정확한 경계를 직접 확인해 보세요.

<LiveLab id="D.9.5" />

---

## Try Breaking This (직접 깨뜨려 보기)

1. **끝단 잘림 vs. 로그 중간 손상**: `LAB D.9.5`에서 배치 #4를 쓰는 도중(커밋 마커 기록 전)에 크래시를 주입한 뒤, 이미 커밋된 배치 #2 내부의 1바이트를 손상시켜 보세요. 첫 번째 경우에는 Pi Durable이 조용히 복구하는 반면, 두 번째 경우에는 `JsonlCorruptionError`를 던지는 이유는 무엇일까요?
2. **스키마 v3의 단독 서로게이트 가드 검증**: `migrations.ts:127`이 `GLOB '*\\ud[89a-f]*'`를 검사하기 *전에* 이스케이프된 백슬래시를 제거(`replace(column, '\\\\', '')`)하는 이유는 무엇일까요? (힌트: 리터럴 2문자 표기인 `\\ud800`과 JSON 이스케이프 `\ud800`의 차이를 생각해 보세요!)
3. **백엔드 선택**: 브라우저 오프라인 모드, 로컬 CLI 검사 가능성, 그리고 멀티 프로세스 Pi Roam 동기화가 필요합니다. 위의 5가지 백엔드 표에서 각 요구 사항에 정확히 대응하는 백엔드를 연결해 보세요.

**다음 장**: [Ch 11 · Chord v2 통합과 Rust `@earendil-works/pi-env` 데몬 →](/ko/pi-durable/ch11/chord-and-pi-env)

> **출처**: `packages/durable/src/storage/{memory,sqlite,jsonl,indexeddb,store}/`, `packages/durable/src/storage/sqlite/migrations.ts`, `packages/durable/src/env/index.ts`, `packages/durable/src/testing/storage-conformance.ts`.
