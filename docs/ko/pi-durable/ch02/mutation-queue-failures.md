---
title: "Ch 02 · 레코드, 그룹 커밋 & SessionFailed"
---

<div class="section-kicker">PI DURABLE · CH 02 · SESSION & COMMITS</div>

# Ch 02: 레코드, 그룹 커밋 & `SessionFailed`

## 망가지는 순간 보기: 실패한 커밋 하나가 인메모리 상태를 오염시킬 때

영구 세션 엔진에서 발생할 수 있는 두 가지 장애를 떠올려 봅시다.
1. **단일 차선 병목**: 4 ms 지연의 원격 SQLite / Durable Object 디스크를 백엔드로 둔 서버 하나에서 독립된 사용자 대화 128개가 실행 중입니다. 모든 커밋이 하나의 큐에서 직렬로 줄을 서서 기다린다면(`tx1 → 4ms fsync → tx2 → 4ms fsync`), 최대 처리량은 ~250 commits/sec(128개 세션 전체 합산 ~5 풀 턴/sec)까지 추락합니다.
2. **스플릿 브레인 롤백 버그**: 어떤 트랜잭션이 인메모리 캐시를 수정하고 ID `42`와 `43`을 할당한 직후, `Storage.commit()`이 `EIO` / 디스크 가득 참 / 플랫폼 리셋 오류를 던집니다. 그것도 디스크에 바이트가 실제로 영속화되었는지 알 수 *없는* 상태에서 말입니다! 만약 프로세스가 이 불확실한 인메모리 상태 위에 후속 커밋을 계속 처리한다면, 메모리와 디스크는 소리 없이 영원히 갈라지고 맙니다.

Pi Durable `v1.11.0`은 **강타입 레코드 5종**, **키 추적을 지원하는 그룹 커밋(Group Commit)**, 그리고 치명적인 **`SessionFailed`**와 복구 가능한 **`StorageRequestError`**의 명확한 분리를 통해 이 두 문제를 모두 해결합니다.

---

## 1. 5가지 레코드 종류와 단조 증가 명목 ID

`Session`에 영속화되는 모든 객체는 5가지 레코드 종류(`packages/durable/src/types.ts`) 중 하나에 속하며, 각 레코드는 `Session` 전역에서 단조 증가하는 명목 정수형 `Id<Kind>`(`recordIds`에 저장)로 식별됩니다.

| 레코드 종류 | 명목 타입 | 예약 / 순서 규칙 |
| --- | --- | --- |
| **Conversation** | `ConversationId` | `ROOT_CONVERSATION_ID = 1`은 루트 대화용으로 예약되며, 자식 대화는 선택적 `parent` 분기와 `owner` 태스크/대화를 기록합니다. |
| **Entry** | `EntryId` | `Session`당 엄격한 오름차순이며, 커밋된 뒤에는 불변입니다(수정은 추가 전용 `edits` 또는 `head` 마커를 사용합니다). |
| **Task** | `TaskId<Result>` | 6상태 머신(`pending \| running \| waiting \| sleeping \| completing \| terminal`), `restarts`, `abortRequested`, `background`를 추적합니다. |
| **Submission** | `SubmissionId` | 선택적 `requestId` 중복 제거와 상태(`queued \| placed \| done \| unanswered`)를 갖는 수신함 항목(`input \| write \| continue`)입니다. |
| **Document** | `DocumentId` | `session \| conversation \| task` 범위에 속하며, `(documentId, seq)`로 색인된 베이스(Base) + 델타(Delta) 리비전을 저장합니다. |

모든 원자 커밋에는 엄격하게 증가하는 **`Seq`**(`next_seq`)가 부여됩니다. **ID와 `Seq`의 빈 번호(gap)는 명시적으로 허용됩니다**. 트랜잭션이 스토리지에 도달하기 *전에* 중단될 때(예: `tx` 콜백 내부에서 애플리케이션이 `throw`한 경우), 이미 발급된 ID는 절대 재사용되지 않으며 어떤 상태도 기록되지 않습니다.

---

## 2. 그룹 커밋 (`Storage.commit(batches, receive, context)`)

`v1.5.0+`(`packages/durable/docs/group-commit.md`)에서 `Session`은 단일 직렬 변경 큐를 **충돌을 인식하는 그룹 커밋(Group Commit)**으로 업그레이드했습니다.

- **서로 겹치지 않는 키**(예: Conversation #12와 Conversation #87)를 건드리는 콜백들은 각자의 쓰기 배치를 동시 준비한 뒤, 묶인 배치 배열을 **`Storage.commit(batches, receive, context)`**로 넘깁니다.
- 아직 공개되지 않은 진행 중 배치가 이미 변경(dirty)한 키를 읽으려는 트랜잭션은 해당 배치가 확정될 때까지 `Session` 대기열에서 깔끔하게 대기합니다.
- `Storage.commit()`은 `{ kind: "stored", stored }`(모든 배치가 연속된 `seq` 아래 원자적으로 영속화됨) 또는 `{ kind: "refused", stored, refused }`(거부된 배치는 `Session`을 오염시키지 않고 새로 공개된 상태 기준으로 안전하게 재시도됨) 중 하나를 반환합니다.
- 지연 진행 커밋(`persistWithinMs = 1000`) 및 커밋당 O(1) 스케줄러와 결합하면, 128개 동시 세션의 처리량이 **~5 runs/s → ~440 runs/s**로, 2,048개 세션은 **100 → 805 runs/s**로 끌어올려집니다.

---

## 3. `SessionFailed` vs. `StorageRequestError` (그리고 깔끔한 `close()`)

`v1.11.0`에서는 기존 `StorageRejected` 오류가 제거되고, 오해의 여지가 없는 2계층 오류 계약(`packages/durable/src/errors.ts`)으로 대체되었습니다.

| 오류 클래스 | 발생 시점 | Session에 미치는 영향 |
| --- | --- | --- |
| **`StorageRequestError`** | 영속적 부수효과가 전혀 없는 **읽기** 메서드가 잘못된 호출자 요청(알 수 없는 대화 ID, 일치하지 않는 스캔 커서 등)을 거부할 때. | **읽기에서는 비치명적**: *해당 읽기만* 실패하며 `Session`은 계속 실행됩니다. *(참고: `commit()`에서 던져진 경우에는 다른 커밋 오류와 마찬가지로 치명적입니다.)* |
| **`SessionFailed`** | 어떤 `Storage` 메서드든 예기치 않은 I/O / 플랫폼 오류를 던지거나, 커밋을 반영할 수 없거나, 내부 `Harness` 관리 작업(`scheduler` 커밋, 내부 리스너, `registry.snapshot()`)이 예외를 던질 때. | **`Session`을 영구적으로 오염(poison)시킴**: `onReport({ kind: "storage_failed", error })`를 발생시키고 이후의 모든 커밋과 실행을 거부한 뒤 깔끔하게 닫힙니다. **해결 방법: `Session`을 닫고 다시 열기** — 다시 열면 디스크에 실제로 커밋된 상태에서 결정론적으로 복구됩니다! |
| **`ReadOnlySession`** | `{ readOnly: true }`로 연 `Harness`에서 상태를 변경하는 커밋이나 태스크 실행을 시도할 때. | 쓰기를 안전하게 거부하며, `Session`은 읽기용으로 계속 사용할 수 있습니다. |

### 정상적인 `close()`는 `restarts`를 증가시키지 않습니다
호스트가 정상 종료될 때(`harness.close()`), 실행 중인 태스크는 `restarts` 카운터를 증가시키지 않고 **`pending`** 상태로 되돌아갑니다. 반면 갑작스러운 `SIGKILL`은 디스크에 태스크를 `running` 상태로 남겨 두므로, 다음 부팅 시 크래시를 감지하고 `restartLimit`(기본값 `5`)에 대해 `restarts`를 증가시킵니다. 덕분에 정상 배포나 스케일 투 제로(scale-to-zero) 휴면은 크래시 루프 보호를 오작동시키지 않습니다!

::: footgun
`SessionFailed`를 잡은(`catch`) 뒤 같은 `Session` / `Harness` 인스턴스의 메서드를 계속 호출해서는 안 됩니다. 실패한 `Storage.commit()`은 다시 불러오기 전까지 디스크 상태를 알 수 없게 만들므로, 오염된 인스턴스는 소리 없는 스플릿 브레인 손상을 막기 위해 의도적으로 이후의 모든 변경을 차단합니다.
:::

---

## 4. 인터랙티브 랩: 변경 큐, ID 빈 번호 & `SessionFailed` 인젝터 (`LAB D.2.4`)

`tx` 내부의 애플리케이션 예외(사용되지 않은 ID 빈 번호를 남기고 안전하게 롤백되며 `Session`은 정상 유지)와 `Storage.commit()`의 I/O 장애(깔끔한 재오픈이 필요한 치명적인 `SessionFailed` 오염)를 비교해 보세요.

<LiveLab id="D.2.4" />

---

## 직접 깨뜨려 보기

1. **ID 빈 번호 살펴보기**: `LAB D.2.4`에서 ID `14`가 발급된 직후 트랜잭션 #2 내부에 애플리케이션 오류를 주입해 보세요. 트랜잭션 #3이 `14`를 재사용하지 않고 ID `15`를 받는 이유는 무엇인가요?
2. **오염 vs. 비치명적 읽기**: 호출자가 `storage.scanEntries()`에 잘못된 커서를 넘겨 `StorageRequestError`가 발생했을 때와 `storage.commit()`이 `StorageRequestError`를 던졌을 때 어떤 차이가 있나요?
3. **정상 재시작 vs. `SIGKILL`**: 장시간 실행 태스크가 활성 상태인 동안 롤링 배포를 10번 연속 수행했습니다. 정상적인 `close()`에서는 태스크가 `restartLimit = 5`에 걸리지 않는데, 연속 5회의 OOM `SIGKILL`에서는 태스크가 종료되는 이유는 무엇인가요?

**다음**: [Ch 03 · Transcript 항목, 10가지 컨텍스트 도출 규칙 & Handoff →](/ko/pi-durable/ch03/conversations-context)

> **출처**: `packages/durable/src/errors.ts`, `packages/durable/src/types.ts`, `packages/durable/docs/group-commit.md`, `packages/durable/docs/spec.md`.
