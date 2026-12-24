---
title: "Ch 06 · MCP 2026-07-28, Codemode api() 및 pi-tui"
---

<div class="section-kicker">PI AGENT · CH 06 · MCP, CODEMODE & TUI</div>

# Ch 06: MCP `2026-07-28`, Codemode `api()` 및 `pi-tui`

## Watch It Break: 규모가 커질 때 드러나는 세 가지 통합 병목

Mini-Pi를 실제 개발 인프라 — 총 140개 도구를 제공하는 MCP 서버 6대, 다단계 API 집계, 50,000줄 규모의 스트리밍 터미널 세션 — 에 연결하는 순간 세 가지 벽이 곧바로 나타납니다.

1. **컨텍스트 잠식과 상태 유지(stateful) MCP 끊김**: 140개의 원시 MCP JSON Schema를 매 프롬프트마다 그대로 쏟아부으면 사용자가 한 글자도 입력하기 전에 35,000+ 입력 토큰이 소모됩니다. 또한 기존 상태 유지 MCP 세션은 무상태(stateless) HTTP 로드 밸런서 뒤에서 쉽게 끊어집니다.
2. **핑퐁식 도구 지연**: GitHub 이슈 50건을 필터링하고 댓글 3개를 다는 작업을 개별 LLM 도구 턴으로 처리하면, 12줄짜리 스크립트 한 번으로 끝날 일이 53번의 순차 모델 왕복으로 늘어납니다.
3. **터미널 CPU 포화**: 10 ms마다 도착하는 SSE 토큰마다 50,000줄 스크롤백 버퍼를 다시 렌더링하고 1,000줄 에디터의 줄바꿈을 매번 다시 계산하면 CPU 코어 하나가 포화되고 키 입력까지 버벅입니다.

Pi `v1.11.0`은 이 세 문제를 역할이 분명한 패키지 세 개로 해결합니다: `@earendil-works/pi-mcp`(5,430 LOC), `@earendil-works/pi-codemode`(3,965 LOC), `@earendil-works/pi-tui`(18,805 LOC).

---

## 1. `@earendil-works/pi-mcp`: 무상태 `2026-07-28`, `PipeTransport` 및 2단계 `/oauth`

| 기능 | `v1.11.0` 메커니즘 | 해결하는 문제 |
| --- | --- | --- |
| **무상태 MCP `2026-07-28`** | 상태 유지 `initialize`에서 **`server/discover`**(`packages/mcp/src/`)로 자동 폴백 | 서버 측 세션 고정(affinity) 없이도 서버리스 게이트웨이와 로드 밸런서 뒤에서 깔끔하게 동작합니다. |
| **`PipeTransport`** | 임의의 양방향 바이트 스트림 위에서 JSON-RPC 통신(`pi-env`의 `openProcess()`에 바로 연결) | 추가 포트를 열지 않고도 *원격 Linux/SSH/Radius 머신 위*에서 stdio MCP 서버를 실행합니다. |
| **2단계 `/oauth` (`@earendil-works/pi-mcp/oauth`)** | OAuth 로그인을 시작(리다이렉트 URL + PKCE 상태)과 콜백 완료로 분리하고 커스텀 `fetch`(`pi-env`의 `connectionFetch()` 포함)를 지원 | 비공개 사내 MCP 서버를 대상으로 브라우저/웹/원격 OAuth 인증을 수행할 수 있습니다. |
| **지연 네임스페이스 (`mcp__<server>`)** | `pi.registerPendingNamespace("mcp__<server>", readyPromise)`(`v1.10.0`)와 통합 | 느린 MCP 서버가 시작을 막지 않고 백그라운드에서 연결되며, Codemode의 `mcp__<server>` 호출은 준비될 때까지 깔끔하게 대기합니다. |
| **설정 스키마 (`/config-schema`)** | 전용 `@earendil-works/pi-mcp/config-schema` 진입점 | `coding-agent`와 `Pi Roam` 전반에서 검증 로직을 공유합니다. |

---

## 2. `@earendil-works/pi-codemode`: QuickJS 이중 경계, `inlineBudget = 0` 및 `api()`

모델이 140개 도구 스키마를 오가며 핑퐁하게 만드는 대신, **Codemode**는 격리된 **QuickJS** 워커 풀 내부에서 실행되는 단일 스크립트 실행 도구를 모델에 제공합니다.

- **이중 실행 경계(Dual Execution Boundary)**: JavaScript 로직, 반복문, 필터, 임시 변수는 **철저히 QuickJS 프라이빗 메모리 내부**에만 머뭅니다(파일시스템 없음, `process.env` 없음, 원시 네트워크 없음). 호스트 부수효과는 명시적으로 브리지된 호스트 도구(`await tools.github.listIssues(...)`)를 `await`할 때**만** 발생하며, 각 호출은 여전히 호스트 스키마 검증과 `beforeToolCall` 훅의 보호를 받습니다!
- **`inlineBudget = 0` + `api()` 탐색 (`@earendil-works/pi-codemode/discovery`)**: 모든 MCP 도구의 전체 TypeScript 선언을 시스템 프롬프트에 인라인하는 대신(`inlineBudget = 0`으로 프롬프트 오버헤드를 거의 0으로 유지), Codemode는 경량 **`api()`** 탐색 헬퍼를 노출해 도구 설명 분량을 약 **1/3**로 줄이고 모델이 실제로 필요한 네임스페이스와 시그니처만 온디맨드로 조회하게 합니다.
- **결정론적 `sandbox.start()`**: 스크립트 초기화와 비동기 호스트 호출 재개를 분리하므로, 영속 런타임([Pi Durable](/ko/pi-durable/)과 [Pi Roam](/ko/pi-roam/))은 승인 도구가 대기하는 동안 실행 중인 QuickJS 스크립트를 정지시켜 두고 워커 스레드를 종료한 뒤, 깨어날 때 저널로부터 결정론적으로 리플레이할 수 있습니다!
- **제한된 워커 풀**: `PI_CODEMODE_MAX_WORKERS = 2`가 기본적으로 동시 실행되는 QuickJS 워커 아이솔레이트 수를 제한해 무거운 도구 스크립트가 호스트 이벤트 루프를 고갈시키지 못하도록 막습니다.
- **Zero-Node 서브패스**: `/portable`(브라우저/엣지 안전)과 `/cloudflare`(Cloudflare Durable Objects 샌드박스)를 함께 제공합니다.

### 인터랙티브 랩: Codemode 이중 경계 (`LAB 6.4`)

변수와 제어 흐름은 QuickJS 내부에 갇혀 있으면서 브리지된 `await tools.*()` 호출만 호스트의 권한·훅 경계를 넘나드는 과정을 확인해 보세요.

<LiveLab id="6.4" />

---

## 3. `@earendil-works/pi-tui`: 캐시 기반 차분 렌더링, 적응형 페이싱 및 OSC 7501/7577

`pi-tui`는 빠른 토큰 스트림 중에도 네이티브 스크롤백을 포기하거나 CPU를 과도하게 태우지 않으면서, 사용자의 터미널에 풍부한 대화형 코딩 세션을 직접 렌더링합니다.

| 최적화 / 프로토콜 | `v1.11.0` 구현 | 실측 효과 |
| --- | --- | --- |
| **`readonly string[]` 렌더 캐시** | `Component.render()`가 캐시된 불변 `readonly string[]` 슬라이스를 반환하고 `TuiMainScreen`이 화면 밖 줄을 캐시 | 50,000줄 재렌더링이 **57 ms → 8 ms**로 단축되고 **~40 MB**의 메모리 할당을 절감 |
| **적응형 프레임 페이싱 `[16ms, 100ms]`** | 최근 5개 렌더 프레임 소요 시간 중앙값의 `2×`를 프레임 간격으로 계산해 **`[16ms, 100ms]`** 범위로 고정(clamp) | 빠를 때는 부드러운 60 fps를 유지하고 대규모 diff에서는 자동으로 10 fps까지 물러나 스트리밍 CPU 사용량을 반 코어 미만으로 유지 |
| **증분 `Editor` 레이아웃** | 커서 이동 및 편집 시 변경된 문단·줄만 다시 줄바꿈 | 1,000줄 프롬프트 안에서 커서를 위로 이동하는 시간이 **365 ms → 0.5 ms**로 단축 |
| **OSC 7501 프로그램 상태** | `packages/tui/src/program-status.ts`: `\x1b]7501;state=...:app=...:kind=...:msg=...\x1b\\` 형식으로 6가지 상태 **`idle \| working \| blocked \| done \| error \| clear`** 전달(`blocked`의 세부 `kind`는 `permission \| question \| auth`) | Pi가 작업 중인지, 승인 대기로 멈췄는지, 완료되었는지, 오류 상태인지를 터미널 탭·상태 표시줄에 네이티브 표시(`OSC 7501;?` 질의 또는 `PI_PROGRAM_STATUS=1`로 감지) |
| **OSC 7577 세션 재개** | 제한 플래그(`--agent-dir`, `--tools`, `--no-extensions`)를 보존하는 불투명(opaque) 재개 토큰 발행 | 지원 터미널에서 중단된 Pi 세션을 동일한 격리 플래그 그대로 끊김 없이 복원 |

::: footgun
`TuiMainScreen`은 도구 출력에서 **OSC 133** 셸 프롬프트 마커(`packages/tui/src/tui-main-screen.ts:233`)를 명시적으로 제거합니다. 최신 터미널은 `OSC 133;A`를 새 셸 프롬프트로 해석해 현재 활성화된 **OSC 7501** 프로그램 상태를 성급하게 지워 버리기 때문입니다!
:::

### 인터랙티브 랩: `TuiMainScreen` vs. `TuiAltScreen` 차분 렌더러 (`LAB 6.6`)

메인 화면 스크롤백 렌더링과 대체 화면(alt-screen) 전체 프레임 diff를 비교하고, 전각 CJK/이모지 줄을 주입해 최소 ANSI 델타 패치를 관찰해 보세요.

<LiveLab id="6.6" />

---

## Try Breaking This: 직접 깨뜨려 보기

1. **QuickJS 탈출 시도하기**: `LAB 6.4`에서 Codemode 스크립트 내부로부터 `process.env.ANTHROPIC_API_KEY`나 `fs.readFileSync()`를 직접 읽어 보세요. 모든 부수효과가 *반드시* 명시적인 `await tools.*()` 브리지를 거쳐야 하는 이유는 무엇인가요?
2. **Codemode에 숨겨진 도구의 직접 호출**: `inlineBudget = 0`이 `github_list_issues`를 최상위 도구 선언에서 숨겨 Codemode `api()`를 통해서만 접근할 수 있게 만들었다고 가정해 봅시다. 모델이 직접 `toolCall("github_list_issues")`를 환각 호출하면, 어떤 `v1.11.0` 훅이 그 턴을 구출하나요? ([Ch 05](/ko/pi-agent/ch05/config-trust-extensions)의 `directCallError`를 참고하세요.)
3. **왜 적응형 페이싱을 `[16ms, 100ms]`로 제한할까요?**: 상한을 제거했을 때(예: `2000ms`), 또는 초당 300토큰 속도의 Groq 스트림 중에 하한을 `0ms`로 내렸을 때 각각 어떤 일이 벌어질까요?

**다음 장**: [Ch 07 · 보안 경계, `pi-telemetry` 프로듀서 및 평가 →](/ko/pi-agent/ch07/security-telemetry)

> **출처**: `packages/mcp/src/`, `packages/codemode/src/discovery.ts`, `packages/tui/src/{tui-main-screen,program-status}.ts`, `packages/coding-agent/src/modes/interactive/program-status-reporter.ts`.
