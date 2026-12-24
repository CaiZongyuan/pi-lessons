---
title: "세션, 하네스, Code Mode, 서브에이전트 및 검색"
---

<div class="section-kicker">PI ROAM / CH 04 · SESSIONS, HARNESS & CODE MODE</div>

# 세션, 하네스, Code Mode, 서브에이전트 및 검색

---

Pi Roam은 활성 세션마다 격리된 55 MiB Worker 하나를 실행하면서도, 수백 개의 휴면 세션을 사이드바에서 즉시 탐색하고 검색할 수 있게 유지합니다. 이 장에서는 Server 측 Desired/Observed 메타데이터와 라우트 게이팅에서 출발해, Worker 내부의 Acting/Shaping Durable Harness, 64 MiB QuickJS Code Mode의 Durable 휴면 대기(파킹), 동일 Worker 내 서브에이전트, 세션 간 Agent-to-Agent 네트워크, 그리고 파생 FTS 검색까지 차례대로 살펴봅니다.

## 1. Desired/Observed 분리, `admitRoute` 및 초안 되돌리기(Return-to-Draft)

세션 워크스페이스(`pi.sessions.session`, `leaf: true`, `agent: true`)를 생성하면 고정 Thing인 **`AgentKind`**(`pi.sessions.agent`)가 원자적으로 함께 만들어지며, 생성자는 `Admin`으로, 해당 세션의 에이전트는 `Editor`로 설정됩니다. 핵심은 **`AgentKind`가 Worker가 아니라 Server에 상주한다**는 점입니다.

| 평면 | 쓰기 주체 | 주요 필드 | Worker를 깨우는가? |
| --- | --- | --- | --- |
| **Desired** | 사용자, 설정 UI, 인가된 에이전트 | `model`, `location`, `main` 대화 ID, `settings`, `subagents` | **아니오** (Server SQLite 캐시) |
| **Observed** | 내부 `OwnAgent { session }` 경유 세션 Worker | `conversations` 요약, `busy`, `active`, `wakeAt` | **아니오** (사이드바와 검색은 Server를 읽음) |

모든 `OwnAgent` 보고서에는 단조 증가하는 **`(ctx.incarnation, seq)`** 펜스가 실리므로, 종료가 늦어진 이전 Worker가 재시작된 새 Worker의 관측 값을 덮어쓸 수 없습니다.

### Server 라우트 게이팅 (`apps/roam/src/server.ts:1273-1284`의 `admitRoute`)

`Session({ session })`으로 hold를 중계하기 전에 Server는 `admitRoute`를 강제합니다.
- **Server 주체(principal)**: 항상 허용됩니다.
- **다른 모든 세션 Worker**: **항상 거부됩니다**(`"a worker reaches no other session's worker"`) — 세션 간 측면 이동을 원천 차단합니다.
- **사람 호출자**: `SessionAccess { session, callerKey }`와 `WorkerRefusals[session]`을 반응형으로 관찰합니다. 접근 권한이 회수되면 중계가 즉시 끊어집니다.

Worker 내부에서는 `AgentConversation`(`plugins/sessions/agent-conversation.ts`)이 `admitBySessionAccess`를 통해 세션 접근 권한을 네 가지 Chord 틱으로 매핑합니다. 즉 `read`(`view`, `entries`, `image`), `send`(`submit`, `withdraw`), `stop`(`abort`, `cancelCompaction`), `configure`(`compact`)입니다. 내부 `SessionControl` 계약 덕분에 Server 측 플러그인(HTML 위젯의 `pi.send`, `agent-to-agent`, 타이머)도 안전하게 메시지를 주입할 수 있습니다.

사용자가 **Stop**을 누르면(`plugins/sessions/stop.ts`) Worker는 `StopsDoc`을 증가시키고 Durable 실행을 중단한 뒤, 취소된 **사람** 입력을 `ReturnsDoc`에 기록해 해당 사용자가 열어 둔 모든 탭에 편집 가능한 초안으로 다시 나타나게 합니다. 반면 **`onAbort: "keep"`**이 붙은 플러그인, 위젯, 서브에이전트의 대기열 메시지는 그대로 유지됩니다.

## 2. Acting(`thingTools`) 대 Shaping(`thingHarness`) 및 12개 `AgentTools`

각 Worker 내부의 **`plugins/harness/`**는 `@earendil-works/pi-durable@1.11.0`을 실행합니다. 워크스페이스의 Thing과 권한 부여(Grant)는 런타임에 동적으로 바뀌므로, 에이전트 역량은 두 가지 프리미티브로 분리됩니다(`apps/roam/docs/harness.md`).

| 기준 | Acting (`thingTools`) | Shaping (`thingHarness`) |
| --- | --- | --- |
| **적용 대상** | 조작 가능한 엔티티 Kind (문서, HTML 위젯, 워크스페이스, 댓글) | 환경을 구성하는 Kind/Interface (도구 모음, 머신, 프로바이더, 프롬프트, 훅) |
| **마운트 방식** | **항상 설치됨**; 구체적인 Thing을 미리 열지 않음 | 워크스페이스 Thing이나 Grant가 바뀔 때마다 **반응형으로 재계산** |
| **인가 및 준비 완료** | 도구 호출마다 `getThingWith(Kind, id, tick, ctx)` 호출 | 반응형 `againWhen` 및 `ready()` 대기 (상한 `READY_MS = 10s`) |
| **승인 게이트** | 하위 Thing의 `tx.check`에 의존 | Durable `beforeTool` 훅을 등록해 사람 승인을 기다리는 동안 태스크를 **`RequestSettled`**에 휴면 대기 |

**12개 내장 도구 모음 전체**는 `override: true` Global 시드로 `AgentTools` 인터페이스를 구현합니다(도구별 토글 가능 또는 `manage`를 통한 에이전트 관리 가능): `pi.tools.coding`, `pi.model-tools.tools`, `pi.subagents.tools`, **`pi.agent-to-agent.messages`**, `pi.harness.codemode`, `pi.context.tools`, `pi.harness.places`, `pi.docs.tools`, `pi.terminals.tools`, `pi.vcs.tools`, `pi.control.tools`, `pi.ports.forwards`.

## 3. Code Mode: 64 MiB QuickJS 스레드와 Durable 승인 휴면 대기

Code Mode(`plugins/harness/codemode.ts`, `src/codemode-worker.ts`, 그리고 **`apps/roam/src/worker.ts:193-204`**의 **`codemodeWorker`**)는 `@earendil-works/pi-codemode@1.11.0` 내부에서 다단계 에이전트 스크립트를 실행합니다.

1. **`tools` 전역 객체와 일대일 대응 명명**: Code Mode 스크립트 안에서는 직접 코딩 도구가 `tools` 위에 배치되며(`tools.read`, `tools.write`, `tools.edit`, `tools.bash`), 평면 이름(`tools.pi__markdown_documents__document__edit(...)`)과 네임스페이스 점 표기 호출(`tools.pi.markdown_documents.document.edit(...)`)을 모두 지원합니다. 지연 네임스페이스는 매 프롬프트를 부풀리지 않고 `api(...)`로 필요할 때만 불러옵니다.
2. **지연 기동 64 MiB QuickJS WASI 스레드**: 첫 스크립트가 실행될 때만 **`CODEMODE_HEAP_BYTES = 64 MiB`** 상한의 Node `worker_threads` 워커를 띄우며, 컴파일 캐시 부트스트랩으로 콜드 스타트를 줄입니다(~40 ms → ~20 ms).
3. **제로 RAM 사람 승인 슬립 + 결정론적 리플레이**: 스크립트는 `sandbox.start()`의 결정론적 가상 시계/PRNG 아래에서 실행되며, 모든 중첩 도구 호출은 Durable `pi.tool` 하위 태스크로 수행됩니다. 스크립트가 `beforeTool` 승인 게이트에 걸리면 대기 중인 호출이 Durable `sleeping` 상태로 전환되고, **64 MiB QuickJS 스레드는 즉시 종료되며 전체 세션 Worker도 유휴 슬립으로 들어갈 수 있습니다**. 몇 시간 뒤 사람이 승인하면 **`RequestSettled`**가 발생해 Worker가 깨어나고 스크립트를 결정론적으로 리플레이합니다. 이미 끝난 `tools.read` 호출은 다시 실행되지 않고 Durable 저널에서 그대로 재생되어 승인된 줄부터 깔끔하게 재개됩니다.

<LiveLab id="R.4" />

## 4. 동일 Worker 서브에이전트와 세션 간 Agent-to-Agent

- **서브에이전트 (`plugins/subagents`)**: 보조 대화는 **정확히 동일한 55 MiB 세션 Worker 내부**에서 실행되며(메타데이터는 `pi.sessions.agent`에 저장) Code Mode의 `pi__subagents__tools` 아래에 노출됩니다. 메인 에이전트만 `spawn`/`update`/`stop`을 사용할 수 있어(`scope: "main"`, 재귀 생성을 차단) 무한 분기를 막고, `context: "fork"`는 **턴 진입 체크포인트**에서 대화 이력을 분기하며(`"fresh"`는 빈 상태로 시작) 서브에이전트별 `model`, `location`, `tools` 허용 목록을 지정할 수 있습니다.
- **Agent-to-Agent (`plugins/agent-to-agent`)**: `override: true`인 **`pi.agent-to-agent.messages`**가 제어하며, 활성화된 각 Thing이 격리된 에이전트 네트워크를 정의합니다(프로젝트에서 덮어쓰면 울타리가 쳐진 네트워크가 생성되고, 숨기면 네트워킹이 비활성화됩니다). 각 세션의 수신함은 `open` 또는 `replies` 상태이며(세션이 `Private`이면 자동으로 `replies`로 강화됨), 발신된 모든 메시지는 대상 세션에 **일회성 `reply`** 권한(`send`로 한 번만 회신 가능 — `answer`나 `stop` 불가)을 부여하고 Server 측 `SessionControl`을 통해 라우팅되므로 Worker끼리 직접 연결되는 일은 없습니다.

## 5. 가상화 Transcript와 제로 웨이크 파생 검색

- **Transcript (`plugins/transcript/`)**: Durable 윈도우 뷰(`ConversationWindow` + `ConversationTranscript`)와 네이티브 CSS `content-visibility: auto`, `contain-intrinsic-block-size: auto 0px`(`KEEP_ROWS = 30`, `STEP_ROWS = 10`, `TRIM_PAST = 100`)을 결합합니다. Safari `< 27`용 reverse-flex 스크롤 고정, 4단계 `DetailLevel`, Elanor `Ticker`/`TextReveal` 스무딩, 그리고 **64줄 윈도우 구문 강조(`apps/roam/src/api/v1/web/code-colors.ts:50`의 `BLOCK_LINES = 64`)**를 갖춘 지연 로딩 Shiki/KaTeX/Pele 엔진을 사용합니다.
- **파생 검색 (`plugins/search/`)**: 열려 있는 Worker들이 커밋된 메시지를 **`<data>/server/search.sqlite`**로 배치 푸시합니다(재구축이 가능하므로 의도적으로 `pi.backup`에서 제외됨). `SessionSearch`는 Server에서 직접 FTS를 실행하고 인메모리 `SessionAccess`로 필터링하므로, **Worker를 0개도 깨우지 않으면서** 존재 여부 유출도 완전히 차단합니다.

> **다음 장:** [5장: 플러그인 아키텍처, RootSet 탈취 방지 및 Apply 루프 →](/ko/pi-roam/ch05/plugins-and-apply)

> **출처**: `apps/roam/src/server.ts`, `worker.ts`, `codemode-worker.ts`, `src/api/v1/web/code-colors.ts`, `apps/roam/docs/harness.md`, `plugins/sessions/`, `plugins/harness/`, `plugins/subagents/README.md`, `plugins/agent-to-agent/README.md`, `plugins/transcript/`, `plugins/search/`
