---
title: "Ch 08 · 윈도우 watch(), ConversationTranscript 및 10,000-op 병합"
---

<div class="section-kicker">PI DURABLE · CH 08 · OBSERVATION & TRANSCRIPT</div>

# Ch 08: 윈도우 `watch()`, `ConversationTranscript` 및 10,000-op 병합

## Watch It Break: 느린 브라우저 탭이 서버를 OOM으로 몰아넣는 순간

4,000개의 트랜스크립트 엔트리가 쌓인 긴 코딩 세션에서 스트리밍 모델이 초당 80회 토큰 업데이트를 3개의 브라우저 탭으로 내보내고 있다고 상상해 봅시다 — 그중 하나는 불안정한 3G 망의 스마트폰 백그라운드에 놓여 있습니다.

1. **무제한 이벤트 버퍼**: 이벤트 스트림 API(`watchEvents()`)에서는 소비되지 못한 모든 토큰 델타가 서버 메모리에 큐잉됩니다. 모바일 탭이 단 10분만 멈춰 있어도 48,000개의 이벤트 백로그가 누적되어 호스트가 OOM으로 쓰러집니다!
2. **전체 이력 페이로드 폭주**: 재연결할 때마다 4,000개 엔트리 전체를 전송하면(`viewState()`) 브라우저 UI 스레드가 멈추고 수 메가바이트에 달하는 JSON 직렬화 비용이 소모됩니다.
3. **이중 버퍼 어댑터**: Chord v2(`self.follow`)가 Durable의 비동기 `WatchHandle`을 감싸던 구조에서는 업데이트가 중첩된 두 개의 비동기 큐를 통과하며 지연 시간과 메모리 오버헤드를 키웠습니다.

**`v1.5.0`–`v1.11.0`**에서 Pi Durable은 단호한 파괴적 단순화를 단행했습니다. **이벤트 스트림과 레거시 상태 스냅샷 API 전체를 삭제**하고, **윈도우 기반 상태 관측**, **`ConversationTranscript`**, **주소 추적형 `DocumentWatch`**, **제로 카피 동기 `Observer<T>`**, 그리고 **10,000-op 병합(coalescing)**으로 대체했습니다.

---

## 1. `v1.5.0`에서 제거된 API(와 이를 대체한 API)

::: footgun 파괴적 변경 (v1.5.0)
`Session.documentState()`, `Conversation.viewState()`, `Harness.taskGraph()`, `DocumentState`, 그리고 **`watchEvents()` / `AgentEvent` / `AgentEventStream`** 서브시스템 전체(구 명세 §9.4)가 **영구 삭제**되었습니다. 이제 UI 상태는 별도의 병렬 이벤트 로그가 아니라 영구 상태 윈도우와 문서에서만 엄격하게 파생됩니다.
:::

| 제거됨 (`v1.0.3`) | 대체 API (`v1.11.0`) | 더 나은 이유 |
| --- | --- | --- |
| `watchEvents()` / `AgentEventStream` | `Conversation.watch()` + `pi.live` 문서 감시 | 중복 이벤트 스트림 제거; 재연결 시 언제나 정확한 최신 상태에 즉시 착지 |
| `Conversation.viewState()` (전체 이력) | 윈도우 기반 `ConversationView`(`ConversationWindow`: `{ from?, min = 50, max = 2 * min }`, `before` 커서) + **`ConversationTranscript`** | 상수 시간 초기 로드; 활성 꼬리 부분을 잘라내지 않고 위쪽으로 매끄러운 무한 스크롤 가능 |
| `Session.documentState()` | 주소 추적형 **`DocumentWatch<T>`** | 문서 퇴역과 재생성을 가로질러 구독 유지 |
| `Harness.taskGraph()` | **`TaskGraphNode.blocked`**를 포함한 `observeTaskGraph()` / `inspect()` | 폴링 없이 마이그레이션·레지스트리 차단 사유를 실시간으로 노출 |
| `subscribeCommits()` | 동기 **`observeCommits()`** (`Observer<T>`) | Chord v2 `self.follow`와의 제로 버퍼 통합 |

---

## 2. 윈도우 기반 `Conversation.watch()`와 `ConversationTranscript`

모든 UI 클라이언트가 페이지네이션 병합과 재연결 공백(gap) 복구를 일일이 직접 구현하지 않아도 되도록, `packages/durable/src/harness/transcript.ts`는 **`ConversationTranscript`**를 기본 제공합니다.

- **`Conversation.watch(window)`**는 가시 엔트리의 실시간 슬라이딩 윈도우를 전달합니다(기본값 `min = 50`, 새 엔트리가 제자리에 추가될 때 하단을 잘라내지 않고 최대 `max = 2 * min = 100`까지 확장).
- 클라이언트 측 **`ConversationTranscript`**는 네 가지 깔끔한 연산을 제공합니다.
  - **`merge(view)`**: 들어오는 각 윈도우 스냅샷/델타를 렌더링된 목록에 매끄럽게 반영합니다.
  - **`loadEarlier()`**: `Conversation.entries()`를 통해 `before` 커서를 사용하여 더 오래된 엔트리를 위쪽으로 페이지 단위 로드합니다.
  - **`fillGap()`** 및 **`resume` 윈도우**: 장시간 연결이 끊긴 뒤 재연결했을 때 클라이언트가 캐시한 엔트리와 서버의 최신 윈도우 사이에 공백(gap)이 생기면, `ConversationTranscript`가 행의 깜빡임이나 중복 없이 그 공백을 명시적으로 추적하고 메워 줍니다!

---

## 3. 주소 추적형 `DocumentWatch`, 동기 `Observer<T>` 및 10,000-op 축약

### 주소 추적형 `DocumentWatch<T>`
`DocumentWatch`는 일회성 `DocumentId` 인스턴스 하나가 아니라 **논리 문서 주소** `(kind, scope, ownerId, key?)`를 추적합니다.
- 문서가 퇴역하면 감시기는 **`{ kind: "value", value, ops: [], retired: true }`**를 발행하면서도 **구독을 그대로 열어 둡니다**.
- 이후 정확히 같은 주소에 새 인스턴스가 생성되면 감시기가 투명하게 루트 교체 **`[["r", newValue]]`**를 발행하므로, 클라이언트가 수동으로 재구독 루프를 작성할 필요가 전혀 없습니다!

### 동기 `Observer<T>`와 `PendingOps` 10,000-op 축약
Durable은 `WatchHandle`, `WatchCall`, `WatchEnd`를 `@earendil-works/chord/watch`에서 직접 재수출하며, 완전히 동일한 **`PendingOps`** 백프레셔 엔진을 공유합니다.
- **동기 `Observer<T>`**(`observeDoc`, `observeConversation`, `observeTaskGraph`, `observeCommits`): 커밋 발행 배치 안에서 업데이트를 동기적으로 전달하므로(중간 비동기 큐 0개!) Chord v2의 `self.follow`가 델타를 Wire v5로 곧바로 포워딩할 수 있습니다.
- **10,000-op 축약(Collapse)**: 느린 모바일 브라우저 탭 같은 비동기 `WatchHandle` 소비자의 경우, 들어오는 JSON 델타 연산이 `PendingOps` 안에서 병합됩니다. 읽지 않은 연산이 **10,000 ops**를 초과하면 `PendingOps`가 **큐 전체를 단 하나의 루트 교체 연산 `["r", latestSnapshot]`으로 축약**하므로, 소비자가 아무리 느려도 서버 메모리 사용량이 엄격하게 `O(size of latest state)`로 상한이 고정됩니다!

### `TaskGraphNode.blocked` (`packages/durable/src/harness/scheduler.ts`)
실행 중인 태스크를 검사하거나 관측할 때 모든 노드는 **`blocked?: BlockedReason`**(`missing_task | task_too_old | migration_failed`)을 노출하며, 레지스트리 리로드와 마이그레이션 실패 시 모두 자동으로 갱신되므로 운영자 대시보드에서 대기 중인 태스크가 *왜* 진행되지 않는지 즉시 설명해 줍니다.

---

## 4. 인터랙티브 랩: Observer 파이프라인과 10,000-op 병합 (`LAB D.8.4`)

느린 소비자 탭에 스로틀을 걸고 고속 스트리밍 델타를 **10,000-op 임계치** 너머까지 쏟아부은 뒤, `PendingOps`가 RAM 누수 없이 백로그를 단 하나의 루트 교체 `["r", value]`로 축약하는 과정을 직접 관찰해 보세요.

<LiveLab id="D.8.4" />

---

## Try Breaking This

1. **10,000 ops 넘겨 보기**: `LAB D.8.4`에서 소비자를 일시 정지한 뒤 스트리밍 델타 10,001개를 발행하고 다시 재개해 보세요. 소비자가 자잘한 패치 10,001개 대신 루트 교체 1건만 수신하면서도 최신 상태와 완전히 일관성을 유지하는지 확인해 보세요!
2. **문서 퇴역과 재생성**: 태스크 범위 문서가 퇴역(`retired: true`)한 뒤 2초 후에 같은 주소에 새 인스턴스가 생성된다고 가정해 봅시다. `DocumentWatch`를 열어 둔 채 유지하는 설계가 클라이언트의 재구독 도중 업데이트를 놓치는 경쟁 조건(race condition)을 어떻게 원천 차단할까요?
3. **왜 `watchEvents()`를 삭제했을까요?**: UI가 일시적 이벤트 스트림으로 도구 호출의 실시간 진행 상황을 그리던 도중 브라우저가 새로고침되면 어떤 일이 벌어질지 생각해 보세요. `pi.live`와 `ConversationTranscript`를 감시하는 방식은 어떻게 페이지 새로고침을 사소한 문제로 만들어 줄까요?

**다음 장**: [Ch 09 · 5가지 스토리지 백엔드, SQLite 스키마 v3 및 JSONL `flushDir` →](/ko/pi-durable/ch09/storage-backends)

> **출처**: `packages/durable/src/harness/{transcript,view,task-graph,scheduler}.ts`, `packages/durable/docs/spec.md` (§9), `packages/chord/src/watch/`.
