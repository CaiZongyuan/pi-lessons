---
title: "Ch 06 · Inbox, pi.live, 이중 replay: safe 및 압축 경합"
---

<div class="section-kicker">PI DURABLE · CH 06 · RUNS, REPLAY & COMPACTION</div>

# Ch 06: Inbox, `pi.live`, 이중 `replay: "safe"` 및 압축 경합

## Watch It Break: 멀티턴 실행에 숨어 있는 4가지 미묘한 버그

실제 사용자 트래픽 아래에서 에이전트를 계속 실행할 때 무엇이 무너지는지 살펴봅시다.
1. **잔류 입력(Stranded inputs)**: 마지막 도구가 막 끝나는 순간에 사용자가 후속 프롬프트를 제출하거나, 인박스에 대기 중인 프롬프트 2개가 남아 있는 상태에서 실행을 중단합니다. 명시적인 드레인 경계(`postTools` vs `final`)와 `abort().withdrawn`이 없으면 메시지가 조용히 증발하거나 유령 실행을 유발합니다.
2. **업그레이드 이후의 위험한 리플레이**: v1에서 `replay: "safe"`로 표시된 도구가 실행 도중 크래시했는데, 실제로 데이터베이스를 변경하고 있어서 v2에서 `replay: "unsafe"`로 하향 조정되었습니다. 예전 체크포인트만 확인하면 위험한 데이터 변경을 그대로 재실행해 버립니다!
3. **이벤트 루프를 가로막는 승인 게이트**: `beforeTool` 훅이 `bash("rm -rf ...")` 실행 전에 사람 승인을 받고 싶지만, `beforeTool`이 `{ block }`이나 `{ allow }`만 반환할 수 있으면 취약하고 임시방편적인 대기 루프를 억지로 만들어야 합니다.
4. **오래된(stale) 압축 경합**: 백그라운드 압축이 엔트리 `40`에서 시작되어 요약에 6초가 걸리는 사이, 사용자가 엔트리 `45`에서 대화를 초기화(reset)합니다. 압축 작업이 `seq 50`에 자신의 `head` 마커를 맹목적으로 덧붙이면, 초기화 이전의 대화 이력이 되살아나 버립니다!

Pi Durable `v1.11.0`은 `packages/durable/src/harness/` 안에서 이 네 가지 문제를 모두 깔끔하게 해결합니다.

---

## 1. 3가지 제출 유형, `admit(tx, draft)` 및 `abort().withdrawn`

대화로 들어오는 모든 외부 입력은 **3가지 제출 유형(submission kinds)** 중 하나로 `pi.inbox`를 거칩니다.

| 제출 유형 | 역할 | 유휴(Idle) vs. 실행 중(Busy) 동작 |
| --- | --- | --- |
| **`input`** | 사용자 메시지(및 선택적 첨부 파일)를 추가하고 어시스턴트 응답을 기대합니다. | 유휴: 즉시 실행을 시작합니다(`whenIdle: "reject"`인 경우 제외 → `ConversationIdle` 예외 발생). 실행 중: `pi.inbox` 대기열에 적재합니다(또는 `ConversationBusy`로 거부). |
| **`write`** | LLM 생성을 강제하지 *않고* 영구 엔트리를 트랜스크립트에 추가합니다. | 다음 인박스 드레인 경계(`postTools` 또는 `final`)에 배치됩니다. |
| **`continue`** | 기존 트랜스크립트에서 생성을 재개합니다(예: `runFailure` 이후 재시도하거나 응답받지 못한 사용자 엔트리를 이어서 처리). | 중복 사용자 메시지를 추가하지 않고 실행을 시작하거나 이어 갑니다. |

`v1.6.1`–`v1.11.0`의 깔끔한 API 업그레이드 두 가지:
- **`admit(tx, draft)`**(`v1.6.1`에서 `submit(tx, draft)`에서 이름 변경): 호출자가 *자신의 스토리지 트랜잭션 안에서* 비즈니스 문서 갱신과 함께 제출을 원자적으로 접수할 수 있게 해 주어, 앱 상태 갱신과 에이전트 프롬프트 큐 등록 사이의 틈을 완전히 없앱니다!
- **`Conversation.abort()`가 `{ withdrawn }`을 반환**(`v1.11.0`): 대기열에 있던 제출 중 어느 항목이 철회되었는지 명시적으로 보고합니다(`onAbort: "keep"`을 준수해 보호된 제어 제출은 대기열에 유지).

### 인박스 드레인 경계(`postTools` vs. `final`)와 `pi.live` 지연 진행 기록
`pi.generation`은 정확히 두 경계에서 `pi.inbox`를 비웁니다(drain).
- **`postTools` 경계**: 도구 라운드가 끝난 직후(그리고 `control.handoff` 리셋 이후), 다음 LLM 턴에 들어가기 전에 방향 전환(steering) 입력과 `write`를 비웁니다.
- **`final` 경계**: 모델이 도구 호출이 0개인 최종 응답을 반환했을 때, `pi.live.run`을 비우기 전에 남아 있는 대기 입력(및 `onYield` 연속 작업 / `afterRun` 하위 태스크)을 확인합니다.

실행이 이어지는 동안 스트리밍 토큰과 실시간 도구 표준 출력은 **지연 영속화**(`persistWithinMs = 1000`)로 `pi.live`에 커밋되므로, 디스크 IOPS를 포화시키지 않고도 관측자에게 매끄러운 실시간 업데이트를 제공합니다.

### 인터랙티브 랩: 인박스 드레인 경계, `pi.live` 잠금 및 잔류 입력 (`LAB D.6.2`)

도구 라운드 도중과 최종 응답 시점에 `input`과 `write` 제출을 큐에 넣고 중단(abort)을 발생시켜, `postTools` 대 `final` 드레인 규칙을 직접 검증해 보세요.

<LiveLab id="D.6.2" />

---

## 2. 이중 `replay: "safe"`, `ToolPark`, `beforeTool` 슬립 게이트 및 `afterTool`

`packages/durable/src/harness/tool.ts` 내부에서 `pi.tool`은 세 가지 엄격한 불변식을 강제합니다.

1. **이중 `replay: "safe"` 검사**: `execute` 단계에서 크래시 복구가 일어날 때 도구는 **오직 다음 두 조건을 모두 만족할 때만** 재실행됩니다.
   - **현재 등록된 도구 정의**가 `replay: "safe"`를 선언했고, **동시에**
   - 실행 시작 전 기록된 **영구 의도 체크포인트**에도 `replay: "safe"`가 기록되어 있어야 합니다.
   *둘 중 어느 한쪽*이라도 `"unsafe"`(기본값)라면, Pi Durable은 이전에 커밋된 모든 진행 내역을 보존한 명시적 중단 결과를 합성하며 **안전하지 않은 부수효과를 절대 두 번 실행하지 않습니다**.
2. **`ToolPark`와 `beforeTool` `{ sleep }` 게이트 (`v1.6.0`–`v1.6.1`)**:
   - `ToolRegistration.execute()` **및** `beforeTool` 훅 모두 **`{ kind: "sleep", checkpoint?, until?, signals? }`** 또는 **`{ kind: "wait", checkpoint?, on, policy }`** 값을 반환할 수 있습니다!
   - 이로써 사람 승인이 일급 크래시 안전 기본 요소로 승격됩니다. `beforeTool`이 승인 시그널을 기다리며 도구 호출을 `sleeping` 상태로 파킹하면 워커가 몇 시간 동안 재시작하거나 절전해도 안전하며, 시그널이 도착하면 도구가 깨어나 정상 실행하거나 깔끔하게 거부합니다.
   - 도구는 중단 시 외부 리소스(예: 원격 컨테이너 종료 또는 API 작업 취소)를 정리하기 위해 `cancel(args, api, context)`도 선언할 수 있습니다.
   - **Codemode 일시 중단 (`v1.11.0`)**: `@earendil-works/pi-durable/codemode` 내부의 대기 중인 중첩 도구 호출이 모두 파킹되면, 전체 QuickJS 스크립트가 `sleeping`으로 전환되어 워커 메모리를 해제하고 깨어날 때 `NestedCallDoc`에서 결정론적으로 리플레이합니다!
3. **`afterTool`은 모든 결과에서 실행됨**: `v1.11.0`에서는 스키마 검증 실패, `beforeTool` 차단, 크래시 중단, 제공되지 않은 도구 등 Harness가 합성한 오류를 포함해 **모든** 도구 결과에 `afterTool` 훅이 일관되게 호출되므로, 감사 로그와 UI 상세 정규화 로직이 실패 경로를 놓치지 않습니다.

### 인터랙티브 랩: `pi.tool` 이중 `replay: "safe"` 검증기 (`LAB D.6.5`)

`tool.replay`와 `checkpoint.replay`를 각각 독립적으로 바꾸고 `SIGKILL`을 주입하여, 정확한 리플레이 대 중단 판정 결과를 확인해 보세요.

<LiveLab id="D.6.5" />

---

## 3. 이중 임계치 압축, stale 경합 및 블로킹 `model_error`

`packages/durable/src/harness/compaction.ts`는 사용자를 기다리게 하지 않으면서 긴 세션을 빠르게 유지하기 위해 **두 가지 토큰 임계치**를 사용합니다.

| 임계치 | 트리거 동작 | 실패 처리 |
| --- | --- | --- |
| **`backgroundTokens`** (소프트) | 사용자가 대화를 이어 가는 동안 백그라운드 `pi.compaction` 태스크를 동시에 실행합니다. | 논블로킹: 오류 시 `pi.live.compactionFailure`만 기록하며 대화는 계속 사용할 수 있습니다. |
| **`reserveTokens`** / **오버플로** (하드/블로킹) | 압축이 요약을 생성해 `head`를 전진시킬 때까지 다음 생성을 차단합니다. | **블로킹 실패는 `reason: "model_error"`로 실행을 종결하고**(`compaction.ts:221`, `generation.ts:569`), 무한 루프에 빠지는 대신 `pi.live.runFailure` + `compactionFailure`를 영속화합니다. |

**오래된(stale) 압축 가드 (`spec.md` §8.7)**: 새 `pi.compaction` `head` 마커를 커밋하기 직전, 압축은 대화의 최신 `head`가 자신의 `firstKept` 대상을 지나쳐 전진하지 **않았는지**(예: 동시 `reset()`이나 먼저 끝난 이전 압축으로 인해 전진하지 않았는지) 검증합니다. 이미 오래된(stale) 상태라면 압축은 쓸모없어진 요약을 깔끔하게 폐기하므로, 과거 이력이 최신 `head`를 덮어쓰는 일은 절대 일어나지 않습니다!

### 인터랙티브 랩: 이중 임계치 압축 및 stale 경합 (`LAB D.6.6`)

컨텍스트 토큰 수를 `backgroundTokens`와 `reserveTokens` 경계에 걸쳐 조절하고 백그라운드 압축을 `reset()`과 경합시켜, stale 거부 동작을 실시간으로 관찰해 보세요.

<LiveLab id="D.6.6" />

---

## Try Breaking This (직접 깨뜨려 보기)

1. **이중 `"safe"` 규칙 시험하기**: `LAB D.6.5`에서 *체크포인트*는 `"safe"`(v1 코드 모의)로, *등록된 도구*는 `"unsafe"`(v2 긴급 패치 모의)로 설정해 보세요. Pi Durable이 재실행을 거부하는 이유는 무엇일까요?
2. **오래된(stale) 압축 경합**: `LAB D.6.6`에서 엔트리 20에 백그라운드 압축을 시작하고, 압축이 끝나기 전에 엔트리 25에서 `reset()`을 실행한 뒤 압축이 완료되도록 두세요. 왜 이 압축의 커밋은 반드시 폐기되어야 할까요?
3. **`beforeTool` 슬립 + 중단**: `beforeTool` 훅이 `{ kind: "sleep", signals: [ApprovalSignal] }`을 반환했고, 슬립 도중 사용자가 중지(`abort()`)를 클릭했다고 가정해 봅시다. 이 도구의 `execute()`가 실행될 가능성이 있을까요?

**다음 장**: [Ch 07 · 10개 훅, `pi-schema` 도구, 핫 리로드 및 휴면 서브에이전트 →](/ko/pi-durable/ch07/extensions-agents-subagents)

> **출처**: `packages/durable/src/harness/{inbox,live,tool,generation,compaction}.ts`, `packages/durable/src/codemode/codemode.ts`, `packages/durable/docs/spec.md` (§6–§8).
