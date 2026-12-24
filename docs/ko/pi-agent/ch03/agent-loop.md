---
title: "Ch 03 · runLoop, 큐, 병렬 도구 및 agent_settled"
---

<div class="section-kicker">PI AGENT · CH 03 · AGENT LOOP & SESSION</div>

# Ch 03: `runLoop`, 큐, 병렬 도구 및 `agent_settled`

## Watch It Break: Mini-Pi에서 드러나는 세 가지 동시성·수명 주기 버그

Mini-Pi를 업그레이드해 여러 도구 호출을 병렬 실행(`Promise.all`)하도록 바꾸고 터미널 UI에 연결해 보세요. `"Add tests to src/utils.ts and deploy"`를 실행하자마자 세 가지 미묘한 버그가 바로 드러납니다.

1. **순서가 뒤섞인 `toolResult`와 중단으로 생긴 빈 구멍**: 모델이 `[read("a.ts"), bash("pnpm test"), read("b.ts")]`를 호출합니다. `read("b.ts")`는 2 ms 만에, `read("a.ts")`는 5 ms 만에 끝나고 `bash`가 아직 실행 중일 때 사용자가 `Esc`를 누릅니다. 완료되는 대로 결과를 발행하고 `bash`를 놓쳐 버리면, `messages[]`에는 순서가 뒤섞인 결과와 짝을 잃은 고아 `toolCall`이 남습니다.
2. **잘못된 큐 의미론**: 사용자가 `pnpm test` 실행 *도중*에 "배포는 건너뛰어"라고 입력하고, 현재 작업 완료 *이후*를 위해 "끝나면 PR 열어줘"도 함께 대기열에 넣습니다. 단일 FIFO 큐만 쓰면 "PR 열어줘"가 테스트 한가운데에 끼어들거나, "배포는 건너뛰어"가 `deploy`가 이미 실행된 *뒤*에야 처리됩니다!
3. **너무 이른 "완료" 신호**: 3번째 턴(Turn 3)에서 HTTP 429가 발생합니다. 루프가 `agent_end`를 발행하자 UI가 입력창 잠금을 풀고 터미널 벨을 울리는데, 1.5초 뒤 `AgentSession`의 자동 재시도가 사용자의 새 프롬프트 위로 스트리밍을 다시 쏟아냅니다.

`packages/agent/src/agent-loop.ts`(`pi-agent-core` 전체 2,328 LOC)와 `packages/coding-agent/src/core/agent-session.ts`는 이 세 문제를 정교하게 모두 제거합니다.

---

## 1. 중첩 `runLoop`와 Steering vs. Follow-up 큐

`runLoop()`(`packages/agent/src/agent-loop.ts:154`)는 역할이 뚜렷이 구분된 두 사용자 큐로 구동되는 **2단계 중첩 루프**입니다.

<<< @/snippets/pi-agent/run-loop-nested.ts

| 큐 | 폴링 위치 | 전달 모드 (`all` vs `one-at-a-time`) | 목적 |
| --- | --- | --- | --- |
| **Steering** (`getSteeringMessages`) | 루프 시작 시, `prepareNextTurn` 직후, 그리고 각 도구 라운드 직후(내부 루프) | 설정 가능 (`setSteeringMode`) | 진행 중인 실행의 방향을 즉시 전환 ("배포 건너뛰고 lint만 실행") |
| **Follow-up** (`getFollowUpMessages`) | 내부 루프에 대기 도구와 Steering이 모두 0개일 때만(외부 루프) | 설정 가능 (`setFollowUpMode`) | 현재 작업을 방해하지 않고 다음 작업을 예약 ("그다음 변경 이력 초안 작성") |

### 인터랙티브 랩: 중첩 `runLoop` 및 이중 큐 시뮬레이터 (`LAB 3.1`)

턴 중간에 Steering 및 Follow-up 메시지를 주입하고 `one-at-a-time`과 `all` 전달 모드를 전환하며 정확한 턴 전이를 관찰해 보세요.

<LiveLab id="3.1" />

---

## 2. 병렬 도구 배치: 사전 검증 → 동시 실행 → 소스 순서 재정렬

어시스턴트 턴이 `N`개의 도구 호출을 내보내면, `runLoop`는 엄격한 **3단계 파이프라인**을 실행합니다(기본값 `toolExecution: "parallel"`, `"sequential"`로 변경 가능).

1. **직렬 사전 검증(소스 순서대로)**:
   - 도구를 조회합니다. 존재하지 않으면 **`config.missingToolError?.(toolCall)`**(`v1.11.0`)을 호출합니다. 덕분에 Codemode 같은 확장은 일반적인 `"Tool X not found"` 대신 모델이 `await tools.X(...)`를 호출하도록 유도하는 맞춤형 힌트(`directCallError`)를 반환할 수 있습니다.
   - 도구별 `prepareArguments`를 실행하고 `pi-schema`(`validateToolArguments`)로 파라미터를 검증합니다.
   - `beforeToolCall` 훅을 직렬로 실행합니다. 어떤 훅이든 `{ block: true, reason }`을 반환하면 실행 시작 전에 해당 슬롯을 오류 결과로 전환합니다.
2. **동시 실행 (`Promise.all`)**:
   - 준비되고 차단되지 않은 모든 도구가 공유 `AbortSignal`과 함께 동시에 실행되며, 실시간 `tool_execution_update` 이벤트를 스트리밍하고 **`ToolResultMessage.durationMs`**(`AssistantMessage.durationMs`에 대응)를 기록합니다.
   - **배치 중간 중단 안전성 (`v1.6+`)**: 배치 도중 `signal`이 중단되면, 중단되었거나 아직 실행되지 않은 모든 슬롯에 **`createErrorToolResult("Operation aborted")`**(`agent-loop.ts:626, 721, 750`)를 합성합니다. 어시스턴트 메시지의 모든 `toolCall`에 대응하는 `toolResult`가 보장되어 고아 ID가 단 하나도 생기지 않습니다!
3. **소스 순서 확정 및 재정렬**:
   - 3번 도구가 2 ms 만에 끝나고 1번 도구가 4초 걸리더라도, `runLoop`는 **엄격한 소스 순서 `[call_0, call_1, call_2]`** 대로 `afterToolCall`을 실행하고 최종 `toolResult` 메시지를 발행·추가합니다. 이로써 결정론적 리플레이와 프로바이더 검증이 항상 어시스턴트의 호출 순서와 일치합니다.

### 인터랙티브 랩: 병렬 도구 배치 워터폴 (`LAB 3.2`)

병렬(parallel)과 순차(sequential) 실행을 비교하고, `beforeToolCall` 차단을 유발하거나 배치 중간 중단을 주입해 `"Operation aborted"` 합성과 소스 순서 재정렬 과정을 확인해 보세요.

<LiveLab id="3.2" />

---

## 3. `AgentSession`: 6개 루프 훅과 `prompt()`의 10단계 사전 검증 게이트

`AgentSession`(`packages/coding-agent/src/core/agent-session.ts`)은 `packages/agent`를 수정하지 않고 `Agent`를 감싸며, **6개의 루프 훅**을 통해 자신을 연결합니다.

| `AgentLoopConfig` 훅 | `AgentSession`이 연결하는 동작 |
| --- | --- |
| `prepareNextTurn` | 도구 턴 사이에 임계치 기반 자동 압축을 실행하고 모델/사고(thinking) 설정 변경을 확인 |
| `prepareRequest` | `diffSystemPromptSections()`를 계산해 시스템 프롬프트/도구 선언 패치를 추가 |
| `transformContext` | 메시지 투영에 확장 기능의 `context` 및 `context_with_system` 훅을 실행 |
| `convertToLlm` | `AgentMessage`(커스텀 메시지, 분기 요약, 압축 요약)를 필터링·변환해 전송용 `Message[]`로 구성 |
| `beforeToolCall` / `afterToolCall` | 확장 기능의 `tool_call`(fail-closed) 및 `tool_result` 훅을 실행하고 반환된 이미지 크기를 조정 |
| `missingToolError` | 활성 도구들의 `directCallError(name, loadout)`에 위임 (`v1.11.0`) |

`AgentSession.prompt(text, options)`는 `runLoop`에 진입하기도 전에 순서가 정해진 **10개의 사전 검증 게이트**를 통과합니다.
1. 이미 스트리밍 중이면 거부하거나 라우팅합니다(`streamingBehavior`: `"steer"` | `"followUp"`, 생략 시 오류).
2. 대화형/CLI 프롬프트 템플릿과 `@file` 첨부를 확장합니다.
3. 확장 기능의 `input` 훅을 실행합니다(`{ action: "handled" }` 또는 `{ action: "transform", text, images }` 반환 가능).
4. 해당되는 경우 내장 또는 확장 슬래시 커맨드를 파싱하고 디스패치합니다.
5. 진행 중인 자동 재시도/압축 상태를 기다리거나 깔끔하게 중단합니다.
6. 세션에 유효한 모델이 선택되어 있는지 확인합니다.
7. 프로바이더 인증 / OAuth 토큰 가용성을 확인하고 해결합니다.
8. `before_agent_start` 확장 훅을 실행합니다(메시지 주입이나 시스템 프롬프트 교체 가능).
9. 초기 엔트리를 `SessionManager`(JSONL 트리)에 영속화합니다.
10. `agent.prompt()`(또는 `agent.continue()`)를 디스패치하고 종결(settlement) 추적을 활성화합니다.

### 인터랙티브 랩: `prompt()` 10-게이트 사전 검증 프로브 (`LAB 3.7`)

실행 중(busy) 상태, `streamingBehavior`, API 키 누락, `input` 훅 가로채기를 전환하며 정확히 어느 게이트가 프롬프트를 수락, 큐 등록, 변환 또는 거부하는지 확인해 보세요.

<LiveLab id="3.7" />

---

## 4. `agent_end (willRetry)` vs. `agent_settled { aborted }`

단일 사용자 프롬프트 하나가 내부적으로 **여러 번의** `runLoop` 실행을 유발할 수 있습니다. 예를 들어:
- 1차 시도에서 컨텍스트 오버플로 발생 → `runLoop`가 `agent_end`(`willRetry: true`)를 발행하고, `AgentSession`이 압축을 수행한 뒤 `agentLoopContinue`를 호출합니다.
- 2차 시도에서 HTTP 529 발생 → `runLoop`가 `agent_end`(`willRetry: true`)를 발행하고, `AgentSession`이 백오프 대기 후 재시도합니다.
- 3차 시도 성공 → `runLoop`가 `agent_end`(`willRetry: false`)를 발행하고, `AgentSession`이 **`agent_settled { aborted: false }`**를 발행합니다.

::: takeaway 핵심 불변식
`agent_end`는 **단일 `runLoop` 호출 하나가 끝났음**을 뜻합니다(`willRetry: true`가 붙을 수 있음). 반면 **`agent_settled`**는 모든 재시도, 압축, Steering, Follow-up이 끝난 *뒤*에 `{ aborted: boolean }`을 담아 **종결된 프롬프트 수명 주기당 정확히 한 번만** 발행됩니다.
:::

### 인터랙티브 랩: `agent_end (willRetry)` vs. `agent_settled` 트레이스 (`LAB 3.8`)

오버플로 + 압축 또는 일시적 529 재시도를 주입해 `agent_end`는 여러 번 발행되는 반면 `agent_settled`는 마지막에 단 한 번만 발행되는 과정을 추적해 보세요.

<LiveLab id="3.8" />

---

## Try Breaking This (직접 깨뜨려 보기)

1. **`prepareNextTurn` 도중의 Steering**: `prepareNextTurn` 내부에서 자동 압축이 3초 걸리고, 압축이 진행되는 동안 사용자가 Steering 메시지를 제출했다고 가정해 보세요. 앞서 본 `agent-loop.ts` 스니펫을 다시 살펴보세요. `runLoop`가 `prepareNextTurn` 직후에 `getSteeringMessages()`를 다시 폴링하는 조건이 *오직* `pendingMessages.length === 0`일 때로 제한된 이유는 무엇일까요?
2. **병렬 vs. 순차 경쟁 조건**: 두 개의 병렬 `edit` 호출이 *같은* 파일 경로 `src/utils.ts`를 대상으로 합니다. `runLoop`가 `Promise.all`로 도구를 동시에 실행하는데, 두 `edit` 호출이 서로의 디스크 쓰기를 덮어쓰지 못하게 막는 장치는 무엇일까요? (힌트: [Ch 04](/ko/pi-agent/ch04/coding-agent-core)의 `file-mutation-queue.ts`!)
3. **중단된 종결(Aborted settlement)**: 5초짜리 재시도 백오프 대기 중에 사용자가 `Esc`를 누르면, 최종 `agent_settled` 이벤트의 `aborted` 값은 무엇이 될까요?

**다음 장**: [Ch 04 · 10개 섹션 시스템 프롬프트, 8개 내장 도구, JSONL 트리 및 압축 →](/ko/pi-agent/ch04/coding-agent-core)

> **출처**: `packages/agent/src/agent-loop.ts`, `packages/agent/src/types.ts`, `packages/coding-agent/src/core/agent-session.ts`.
