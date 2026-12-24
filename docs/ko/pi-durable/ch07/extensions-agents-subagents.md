---
title: "Ch 07 · 10개 훅, pi-schema 도구, 핫 리로드 및 휴면 서브에이전트"
---

<div class="section-kicker">PI DURABLE · CH 07 · EXTENSIONS, AGENTS & SUBAGENTS</div>

# Ch 07: 10개 훅, `pi-schema` 도구, 핫 리로드 및 휴면 서브에이전트

## Watch It Break: 실행 중 플러그인 핫 리로드와 폴링 기반 서브에이전트

확장 가능한 에이전트 플랫폼에서 흔히 벌어지는 두 가지 대표적인 운영 장애를 떠올려 봅시다.
1. **실행 중 플러그인 라이브 리로드가 진행 중인 실행을 망가뜨림**: 12개의 대화가 턴 한가운데 있는 상태에서 도구 확장이나 시스템 프롬프트 섹션을 업데이트합니다. 단순한 서버는 프로세스 전체를 재시작해 스트림을 끊어 버리거나, 진행 중인 기존 태스크의 스키마를 조용히 변형시켜 다음 단계에서 크래시를 일으킵니다.
2. **서브에이전트 폴링 폭풍**: 부모 코딩 에이전트가 4개의 병렬 서브에이전트(예: 테스트 러너, 린터, 보안 감사, 문서 검사기)에 작업을 위임합니다. 부모가 `while (!done) await sleep(2000)` 루프를 돌며 기다린다면, 대기 중인 모든 부모가 워커를 점유한 채 불필요한 읽기로 SQLite를 계속 두드리게 됩니다!

Pi Durable `v1.11.0`은 **조합 가능한 10개 태스크 훅**, **`pi-schema`로 검증되는 타입 안전 도구**, **단일 항목 `pi.system` 차분(diff)**, **`registryReader()` 라이브 리로드**, 그리고 **시그널 휴면 서브에이전트(`SubmissionSettled`)**로 이 두 문제를 모두 해결합니다.

---

## 1. 10개 Durable 훅 (`packages/durable/docs/spec.md` §8.3)

확장은 `hook(TaskToken, handlers)`로 훅을 등록합니다. 디스패치는 태스크 이름으로 매칭되므로 태스크가 리로드되어도 훅이 유지되며, 커밋 라인 바깥에서 확장 순서대로 실행되고 `api.memo(...)`를 통해 영구적인 선착순(first-writer-wins) 결정을 기록합니다.

| # | 훅 | 조합 시맨틱 | 일반 예외 발생 시 동작 | 추가 / 업데이트 |
| --- | --- | --- | --- | --- |
| 1 | **`beforeRequest`** | 모델 요청 컨텍스트에 대한 치환 체인 | 보고 후 계속 | 코어 |
| 2 | **`beforeProviderRequest`** | 원시 프로바이더 요청 본문에 대한 치환 체인 | 보고 후 계속 | **신규 (`v1.11.0`)** |
| 3 | **`afterResponse`** | 모든 관찰자 실행 | 보고 후 계속 | 코어 |
| 4 | **`onYield`** | `undefined`가 아닌 첫 번째 결과 우선: 계속 실행 또는 태스크 생성 (`live.run.yield`) | 보고 후 계속 | 강화 (`v1.6+`) |
| 5 | **`beforeTool`** | 인자 치환 체인; 첫 번째 `{ block }` 또는 `{ sleep }` / `{ wait }` 휴면(park) 우선 | **Fail-closed: 오류 텍스트와 함께 도구 차단!** | 파크 게이트 (`v1.6+`) |
| 6 | **`afterTool`** | 결과 치환 체인(합성 오류를 포함한 **모든** 도구 결과에 대해 실행) | 보고 후 계속 | 확장 (`v1.11`) |
| 7 | **`afterTools`** | 모두 실행; 요청된 `hookTask()`들을 확장 순서대로 이어 붙임 | 보고 후 계속 | 서브태스크 (`v1.6+`) |
| 8 | **`afterRun`** | 모든 관찰자 실행; 요청된 `hookTask()`가 종료 상태(terminal)에 도달할 때까지 `pi.live.run.afterRun`을 실행 중(busy)으로 유지 | 보고 후 계속 | **신규 (`v1.6+`)** |
| 9 | **`onRunEnd`** | 읽기 전용 커밋 후 관찰자(`RunEndApi`), *어떠한 태스크에서도 호출되지 않으며* 대기(await)나 재실행도 하지 않음 | 보고 후 계속 | **신규 (`v1.11.0`)** |
| 10 | **`beforeCompact`** | 첫 번째 결정 우선(압축 재정의 또는 건너뛰기) | 보고 후 계속 | 코어 |

::: takeaway 핵심 불변식
**`beforeTool`**이 **유일한 fail-closed 훅**이라는 점에 주목하세요. `beforeTool` 보안 게이트가 처리되지 않은 오류를 던지면, Pi Durable은 검증되지 않은 호출을 그대로 실행하는 대신 오류 텍스트와 함께 도구를 차단합니다!
:::

---

## 2. `pi-schema` 도구: `output`, `structuredOutput` 및 `subject`

`defineTool()`(`packages/durable/src/harness/define.ts`)은 처음부터 끝까지 `@earendil-works/pi-schema`를 사용합니다(`eval` 없음, TypeBox 의존성 없음).
- **`parameters`**: `beforeTool`과 `execute` 이전에 컴파일된 `pi-schema` 클로저로 검증됩니다.
- **`output` + `structuredOutput`**: 도구는 출력 스키마(`output`)를 선언하고, 사람이 읽기 좋은 텍스트/이미지와 함께 기계적으로 검증된 **`structuredOutput`**을 반환할 수 있습니다. 유효하지 않은 `structuredOutput`은 하위 소비자(Codemode 스크립트나 서브에이전트 호출자 등)를 조용히 손상시키는 대신 `onReport({ kind: "extension_error" })`를 발생시킵니다.
- **`subject(args)`**: 파일 경로나 명령어 조각처럼 간결하고 읽기 쉬운 레이블을 계산하여 `pi.live.tools[]`와 `pi.live.nestedTools[]`에 노출하므로, UI가 의미 있는 진행 상황 요약을 즉시 표시할 수 있습니다.
- **`wrapTool()` / `wrapSection()`**: 도구나 프롬프트 섹션을 가로채는 조합 가능한 데코레이터입니다. *(주의할 함정: 래퍼는 절대로 자체 `ToolPark`를 도입해서는 안 됩니다. 독자적으로 휴면(park)하는 래퍼는 `invalid_park`로 호출을 종료시킵니다!)*

---

## 3. 에이전트 해석, 단일 항목 `pi.system` 차분 및 `registryReader()` 핫 리로드

모든 대화는 단계(phase) 경계마다 유효한 `Agent`(모델, 도구, 섹션, 훅, 설정)를 결정론적으로 해석합니다.

1. **단일 항목 `pi.system` 차분(diff)**: 매 LLM 요청 직전에 `pi.generation`은 원하는 섹션 및 도구 선언을 리플레이된 트랜스크립트 상태와 비교합니다. 바뀐 내용이 없다면 새 `pi.system` 항목은 **단 하나도** 커밋되지 않습니다! 섹션이나 도구가 바뀌었다면(예: 플러그인 핫 리로드 이후), Pi Durable은 **컴팩트한 위치 기반 `pi.system` 차분 항목 1개만** 덧붙여 이전 트랜스크립트 항목의 불변성을 유지하고 프롬프트 캐시를 따뜻하게(warm) 지켜 줍니다.
2. **`registryReader()`를 통한 핫 리로드 (`packages/durable/src/harness/registry-reader.ts`)**: 리액티브 레지스트리(예: Chord v2의 `RegistryValue<RegistrySnapshot>`)를 Durable의 `RegistryReader`(`snapshot()` + 동기 `subscribe()`)로 어댑팅합니다.
   - 정의가 변경되거나 제거된 실행 중 태스크는 `task_outdated`(`missing_task | task_too_old | migration_failed`)를 발생시키며, 이전 정의로 깔끔하게 마무리되거나 호환되는 정의가 돌아올 때까지 깔끔하게 블록 상태(`TaskGraphNode.blocked`)를 유지합니다 — 프로세스 재시작이 전혀 필요 없습니다!

### 인터랙티브 랩: 4단계 에이전트 해석, `pi.system` 차분 및 핫 리로드 (`LAB D.7.3`)

대화 도중에 확장의 도구 또는 프롬프트 섹션을 수정하고, 4단계 에이전트 해석, 최소화된 위치 기반 `pi.system` 차분, 그리고 캐시 영향을 직접 관찰해 보세요.

<LiveLab id="D.7.3" />

---

## 4. 휴면 서브에이전트 패턴 (`SubmissionSettled`)

`v1.11.0`에서는 서브에이전트에 작업을 위임할 때 **폴링 루프가 전혀 필요 없고**, **메모리(RAM)를 점유하지도 않습니다**.

1. 부모 도구가 소유권이 지정된 자식 `ConversationId`(`owner: { taskId }`)를 생성(또는 조회)합니다.
2. 부모가 **`notify: { taskId: parentTaskId, signal: SubmissionSettled, key }`**와 함께 자식 대화에 submission을 원자적으로 접수(admit)합니다.
3. 부모 도구가 **`{ kind: "sleep", signals: [{ token: SubmissionSettled, key }] }`**(`ToolPark`)을 반환합니다.
4. 부모 태스크가 **`sleeping`** 상태에 들어갑니다 — Pi Roam이나 Cloudflare Durable Objects에서 실행 중이라면 부모 워커가 완전히 절전(hibernate) 상태에 들어갈 수 있습니다!
5. 자식 대화의 실행이 완료(또는 실패/중단)되면 하네스가 부모 태스크에 `SubmissionSettled`를 원자적으로 전달하며, 자식의 최종 응답 항목 ID와 함께 부모를 곧바로 계속 실행(continuation) 단계로 깨웁니다!

---

## Try Breaking This

1. **래퍼 휴면(park) 함정**: `beforeTool` 훅을 쓰는 대신 `wrapTool(bashTool, ...)`을 사용해 래퍼 자체 내부에서 `{ kind: "sleep" }`을 반환하는 승인 프롬프트를 추가했다고 가정해 봅시다. `define.ts:53`을 확인해 보세요. 어떤 오류가 호출을 종료시키나요?
2. **`onRunEnd` vs. `afterRun` 비교**: *대화가 화면상 실행 중(busy) 상태(`pi.live.run` 설정됨)로 유지되는 동안* 후속 영구 압축 태스크나 요약 태스크를 생성하려면 `afterRun`과 `onRunEnd` 중 무엇을 써야 할까요? 반대로 커밋 이후 fire-and-forget 방식의 웹훅 알림만 보내고 싶다면 어떨까요?
3. **서브에이전트 중단 연쇄**: 휴면 서브에이전트 패턴에서 자식 서브에이전트가 실행 중일 때 사람이 *부모* 대화에서 Stop을 클릭하면, 소유된 자식 대화에는 어떤 일이 벌어질까요?

**다음 장**: [Ch 08 · 윈도우 `watch()`, `ConversationTranscript` 및 10,000-op 병합 →](/ko/pi-durable/ch08/observation-transcript)

> **출처**: `packages/durable/docs/spec.md` (§7–§8), `packages/durable/src/harness/{define,registry-reader,agent,prompt,tool}.ts`.
