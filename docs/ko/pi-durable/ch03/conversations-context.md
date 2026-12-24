---
title: "Ch 03 · 트랜스크립트 엔트리, 10가지 컨텍스트 도출 규칙 및 핸드오프"
---

<div class="section-kicker">PI DURABLE · CH 03 · CONVERSATIONS & CONTEXT</div>

# Ch 03: 트랜스크립트 엔트리, 10가지 컨텍스트 도출 규칙 및 핸드오프

## 깨지는 순간 보기: 압축이나 사용자 입력 직후 프롬프트 캐시가 깨지는 이유

대화가 시작되거나 압축(compaction)될 때 영속 이벤트가 발생하는 정확한 순서를 살펴봅시다.
1. 사용자가 `"Add tests to src/utils.ts and deploy"`를 보내면, Harness는 **`pi.user` 엔트리를 가장 먼저 커밋**합니다(LLM 에이전트가 결정되기 전부터 사용자 입력을 영속화하기 위해서입니다!).
2. *그다음에야* `pi.generation`이 시스템 프롬프트를 렌더링하고 **두 번째로 `pi.system`을 커밋**합니다.
3. 이제 디스크에 기록된 원시 엔트리 순서를 보세요: `[user, system, ...]`.
4. 압축 후에도 활성 범위는 유지된 엔트리(`assistant` 메시지가 포함될 수도 있습니다!)로 시작하고, 그 뒤에 압축 이후의 새 `pi.system` 베이스라인이 이어집니다: `[compaction_summary, kept_assistant, ..., pi.system_baseline]`.

이 원시 엔트리 순서를 그대로 Anthropic이나 OpenAI에 보내면, **프로바이더는 맨 앞에 위치한 `system` 메시지만 초기 시스템 프롬프트와 도구 세트로 인식합니다**. 맨 앞이 아닌 위치의 `pi.system` 때문에 어댑터는 다음 턴에서 도구 목록을 다시 써야 하고, **프롬프트 캐시가 100% 무효화**됩니다!

Pi Durable은 포크, 편집, 순서가 어긋난 도구 결과, 실패한 어시스턴트 턴, 리셋, 베이스라인 끌어올리기 등 트랜스크립트의 모든 경계 사례를 **10가지 결정론적 컨텍스트 도출 규칙**(`packages/durable/docs/spec.md §2.1`, 구현은 `packages/durable/src/harness/context.ts`)으로 제거합니다.

---

## 1. 트랜스크립트 엔트리와 내장 종류

모든 트랜스크립트 엔트리는 `{ id, conversationId, kind, data, model?, head?, edits? }`를 가진 불변 `EntryRecord`입니다. 내장 종류는 다음과 같습니다.
- **`pi.user`** / **`pi.assistant`** / **`pi.toolResult`**: 모델 입력에 기여하는 표준 메시지.
- **`pi.system`**: 위치 기반 시스템 프롬프트 베이스라인 또는 섹션/도구 차이 패치.
- **`pi.compaction`** / **`pi.reset`**: 스토리지에서 이전 엔트리를 *삭제하지 않고* 활성 컨텍스트의 시작 지점을 앞으로 옮기는 **헤드 마커**(`entry.head = EntryId`).
- **`pi.edit`**(또는 `entry.edits[]`): 이전 `EntryId`를 대상으로 하는 브랜치 지역 `omit` 또는 `replace` 컨텍스트 편집.

UI 뷰(`Conversation.watch()`)는 헤드 마커가 그대로 놓인 원시 가시 윈도우를 읽고, 모델 호출은 **`Conversation.context()`를** 읽습니다. 덕분에 UI 렌더링과 LLM 컨텍스트 도출이 깔끔하게 분리됩니다.

---

## 2. 10가지 결정론적 트랜스크립트 → 컨텍스트 규칙 (`spec.md §2.1`)

대화와 선택적 컷오프 `EntryId`가 주어지면 `deriveRange()`(`packages/durable/src/harness/context.ts:192`)는 **정확히 10가지 결정론적 규칙**을 실행합니다(또한 `readContextFrom()` / `advanceRange()`로 캐시된 범위를 증분 확장하므로 일반 턴마다 전체 이력을 다시 스캔하지 않습니다!).

| 규칙 | 정확한 변환 (`packages/durable/docs/spec.md §2.1`) |
| --- | --- |
| **1. 헤드 `H` 찾기** | 컷오프 이하의 가시 엔트리 가운데 `head` 포인터를 가진 가장 최신 엔트리 `H`(`pi.compaction` 또는 `pi.reset`)를 찾습니다. |
| **2. 시작점 계산** | `from = H.head`로 설정하고, `H`가 없으면 트랜스크립트 맨 앞을 시작점으로 삼습니다. |
| **3. 가시 범위 스캔** | `from`부터 컷오프까지 모든 가시 엔트리를 스캔합니다(자식 엔트리를 순회한 뒤 각 포크의 `parent.at`을 상한으로 부모 엔트리를 거슬러 올라갑니다). |
| **4. 최신 편집 적용** | 각 대상 `EntryId`에 대해 **범위 안에서 가장 최신 편집이 우선**합니다(더 오래된 헤드 마커에 실린 편집도 포함). `omit`은 `[]`을 기여하고, `replace`는 `edit.messages`로 치환합니다. |
| **5. 활성 엔트리 선택** | `H`가 존재하면 활성 엔트리는 **`[H, ...non-head entries in range]`**(`H`와 범위 내 비헤드 엔트리들)이고, 그렇지 않으면 스캔한 전체 범위입니다. |
| **6. 시스템 패치 보존** | 모든 위치 기반 `system` 메시지와 그 섹션/도구 변경 사항을 제자리에 유지합니다. |
| **7. 도구 결과 정렬** | 각 어시스턴트의 `toolResult`(다음 어시스턴트 메시지 이전에 발견된 것)를 사이에 낀 사용자·시스템 메시지보다 앞으로 옮겨 해당 어시스턴트 메시지 바로 뒤에 **정확한 `toolCall` 순서**로 배치합니다. |
| **8. 누락 결과 합성 / 불일치 결과 제거** | 결과가 없는 `toolCall`(예: 포크 경계 절단 또는 중단된 꼬리)에는 오류 `toolResult`(`"Tool result unavailable: history ends before this call completed."`, `details: { reason: "missing_result" }`)를 합성합니다. 앞선 호출이 없는 고아 `toolResult`는 버립니다. |
| **9. 제외 메시지 필터링** | 모델에 기여하지 않는 엔트리와 `stopReason`이 **`"aborted"`, `"error"`, `"deferred"`인** 어시스턴트 메시지를 제거합니다. |
| **10. 베이스라인 `pi.system` 선두 이동 (`leadWithSystem`)** | 그 앞에 **`user` 메시지만 존재하거나**, 그것이 **베이스라인 `pi.system`**(`H` 이후 첫 번째 `pi.system`, 또는 앞서 `system` 메시지를 담은 엔트리가 없는 첫 번째 `pi.system` — 단 편집 대상이 된 경우 제외)일 때 **첫 번째** `system` 메시지를 인덱스 `0`으로 이동합니다. 어시스턴트 메시지 뒤에 오는 *비베이스라인* `system` 메시지는 제자리에 남습니다! |

::: takeaway 핵심 불변식
규칙 10(`context.ts:242-279`의 `findBaseline` + `leadWithSystem`)이 바로 영속 실행 전반에서 프롬프트 캐시 안정성을 지키는 핵심입니다. `pi.user`나 압축 후 유지된 `assistant` 메시지가 `pi.system`보다 *먼저* 커밋되었더라도, 규칙 10은 저장된 엔트리를 전혀 건드리지 않은 채 매 프로바이더 요청 직전에 베이스라인 `pi.system`을 결정론적으로 인덱스 `0`으로 끌어올립니다.
:::

---

## 3. 포크, 리셋 및 동일 실행을 이어 가는 `control.handoff`

- **포크 (`parent: { conversationId, at }`)**: 포크는 불변 조상 `EntryId`(`parent.at`)를 가리키는 새 `ConversationId`를 만듭니다. 엔트리를 복사하지 않으며, 컨텍스트 스캔이 자식 엔트리에서 `parent.at`까지 순회하며 부모 이력을 매끄럽게 이어받습니다.
- **리셋 (`Conversation.reset(handoff?)`)**: UI 스크롤백을 위해 이전 이력을 모두 보존한 채 완전히 새로운 컨텍스트를 시작하는 `pi.reset` 헤드 마커(`head = self.id`)를 추가합니다(선택적으로 `user` 핸드오프 메시지로 시드할 수 있습니다).
- **도구 `control.handoff` (`packages/durable/src/harness/generation.ts:1316`)**: 도구는 `{ control: { handoff: "Summary of phase 1; now deploy..." } }`를 반환할 수 있습니다. 도구 라운드가 끝날 때 호출 순서상 마지막 `handoff`가 **대기 중인 쓰기/스티어링보다 앞서** `pi.reset` 헤드 마커를 추가하고, 새 컨텍스트에서 **정확히 동일한 활성 실행을 그대로 이어 갑니다**. 덕분에 긴 다단계 워크플로도 사용자의 실행을 종료하거나 제출을 조기 정산하지 않고 컨텍스트 예산을 깔끔하게 초기화할 수 있습니다!

---

## 4. 인터랙티브 랩: 트랜스크립트 → 모델 컨텍스트 규칙 스테퍼 (`LAB D.3.2`)

압축 헤드 마커, 브랜치 지역 편집, 중단된 어시스턴트 턴, 고아 도구 호출, 입력 이후의 `pi.system` 베이스라인이 모두 담긴 실제 트랜스크립트에서 10가지 도출 규칙을 한 단계씩 밟아 보세요.

<LiveLab id="D.3.2" />

---

## 직접 깨뜨려 보기

1. **규칙 10의 가드 시험하기**: `LAB D.3.2`에서 어시스턴트 턴 앞의 베이스라인 `pi.system` *더 앞쪽*에 사용자 정의 `system` 메시지를 삽입해 보세요. 왜 `findBaseline()`이 `null`을 반환하며 뒤쪽 `pi.system`의 선두 이동을 거부할까요?
2. **도구 실행 도중 포크하기**: `toolCall` 2개를 방출한 `assistant` 엔트리를 가리키는 `parent.at`에서 `toolResult` 엔트리가 기록되기 *전에* 대화를 포크했다고 가정해 봅시다. 포크된 대화를 다음 LLM 요청에 유효하게 만들어 주는 정확한 규칙은 무엇인가요?
3. **두 도구가 `control.handoff`를 반환할 때**: 도구 3개가 병렬 배치로 실행되는 가운데 1번 도구와 3번 도구가 모두 `control.handoff`를 반환했습니다. `generation.ts:1317`에 따르면 어느 쪽이 채택되며, 왜 리셋 엔트리가 대기 중인 Steering 메시지 *앞에* 기록될까요?

**다음 장**: [Ch 04 · 타입 안전 문서, 필수 `checkpointWhen` 및 내장 문서 →](/ko/pi-durable/ch04/documents-revisions)

> **출처**: `packages/durable/docs/spec.md` (§2.1), `packages/durable/src/harness/context.ts`, `packages/durable/src/harness/generation.ts`, `packages/durable/src/entries.ts`.
