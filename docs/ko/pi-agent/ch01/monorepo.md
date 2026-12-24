---
title: "Ch 01 · 아키텍처와 12개 패키지 모노레포 v1.11"
---

<div class="section-kicker">PI AGENT · CH 01 · ARCHITECTURE</div>

# Ch 01: 아키텍처와 12개 패키지 모노레포 (`v1.11.0`)

## 문제 제기: 왜 모든 기능을 하나의 패키지에 넣지 않는가?

60줄짜리 Mini-Pi에 프로바이더 어댑터, OAuth 로그인, 터미널 차분 렌더링, MCP 서버, QuickJS 샌드박싱, 크래시 내성 스토리지, 다중 프로세스 라이브 워크스페이스를 단일 `coding-agent` 패키지에 계속 덧붙이면 세 가지 문제가 즉시 터집니다.

1. **런타임 종속**: Cloudflare Worker나 브라우저 탭은 도구 스키마를 검증하거나 Claude 토큰을 스트리밍하려는 것만으로 Node `fs`나 터미널 이스케이프 시퀀스 드라이버를 가져올 수 없습니다.
2. **순환 의존성**: 확장 기능, 내구성 워크플로, CLI가 서로의 전역 상태를 임포트하면 도구 시그니처 하나만 바꿔도 모든 소비자가 깨집니다.
3. **추상화 누수**: Pi `v1.0.4`에서는 실험적 클라이언트/서버 스택(`pi-server`, `pi-client`, `pi-protocol` 및 `packages/coding-agent/src/experimental/` 아래 약 9.9K LOC)이 코딩 에이전트 내부에 뒤엉켜 있었습니다.

**`v1.11.0`(`a6f957f279`)**에서 Pi는 구 실험 스택을 삭제하고(`v1.2.0`), `eval` 없는 `@earendil-works/pi-schema`를 추가했으며(`v1.5.0`), 저장소 전체를 총 **265,427줄의 소스 코드**(TypeScript 246,947줄 + `pi-env`의 Rust 18,480줄)로 이루어진 **깔끔하게 계층화된 12개 라이브러리 패키지**와 별도의 최상위 **`apps/`** 디렉터리(`apps/roam`, `apps/roam-mac`, `apps/roam-windows`, 그리고 퇴역 예정 프로토타입 `apps/p2`)로 정리하여 이 문제를 해결했습니다.

---

## 12개 패키지 모노레포 (`v1.11.0`)

| 패키지 디렉터리 | npm 패키지 (`v1.11.0`) | 소스 LOC | 계층 | 책임 |
| --- | --- | --- | --- | --- |
| `packages/schema` | `@earendil-works/pi-schema` | 4,307 | L0 · 기반 | 의존성 0, `eval` 없는 JSON Schema Draft 2020-12 / 7 클로저 컴파일러 (8.5 KB gzip) |
| `packages/telemetry` | `@earendil-works/pi-telemetry` | 1,473 | L0 · 기반 | 컨텍스트 전파, 스팬 링크, 메트릭, `TelemetryStore`, `renderTrace()` |
| `packages/ai` | `@earendil-works/pi-ai` | 28,609 | L1 · 모델 와이어 | 11개 채팅 API, 3개 이미지 API, 5개 분류기 API, 44개 프로바이더, 10개 OAuth 플로우, `O(n)` 스트리밍 |
| `packages/tui` | `@earendil-works/pi-tui` | 18,805 | L1 · 터미널 UI | 차분 렌더러(`readonly string[]`), 적응형 `[16ms, 100ms]` 페이싱, 증분 `Editor`, OSC 7501/7577 |
| `packages/agent` | `@earendil-works/pi-agent-core` | 2,328 | L2 · 루프 코어 | 최소 `runLoop`, Steering/Follow-up 큐, 병렬 도구 배치, `Agent` 클래스 |
| `packages/mcp` | `@earendil-works/pi-mcp` | 5,430 | L2 · 프로토콜 | 무상태 MCP `2026-07-28`(`server/discover`), `PipeTransport`, 2단계 `/oauth` |
| `packages/codemode` | `@earendil-works/pi-codemode` | 3,965 | L2 · 샌드박스 | QuickJS 스크립트 러너, `api()` 탐색, 결정론적 `sandbox.start()`, `/portable`, `/cloudflare` |
| `packages/env` | `@earendil-works/pi-env` | 3,591 TS + 18,480 Rust | L2 · 실행 환경 | 크로스 OS 실행 데몬, 바이너리 프레이밍 v1, `pi-env hold` 유지 PTY, `X25519MLKEM768` Radius 릴레이 |
| `packages/chord` | `@earendil-works/chord` | 85,749 | L3 · 라이브 런타임 | 크로스 프로세스 라이브 객체, SQLite 델타 스토어, Wire v5 `K=2`, 4단계 핫 리로드 |
| `packages/durable` | `@earendil-works/pi-durable` | 35,426 | L3 · 내구성 엔진 | 원자적 커밋 게이트, 6상태 태스크(`sleeping` + 시그널), 그룹/지연 커밋, 5개 스토리지 백엔드 |
| `packages/coding-agent` | `@earendil-works/pi-coding-agent` | 74,394 | L4 · CLI 하네스 | `AgentSession`, 10개 섹션 프롬프트, 8개 도구, JSONL 트리, Compaction, 35개 메서드 확장 API, 5개 모드 |
| `packages/evals` | `@earendil-works/pi-evals` | 1,348 | L4 · 검증 | Docker 기반 벤치마크 러너: 호스트 평가 3종 + 문서 평가 6종 |

### 최상위 `apps/` 디렉터리

| 앱 디렉터리 | `v1.11.0`에서의 역할 |
| --- | --- |
| `apps/roam` | `@earendil-works/pi-roam@1.11.0` — `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, `pi-schema` 위에 직접 구축된 개인용 에이전트 OS("One Pi per Person", `pi-coding-agent` 의존성 0). [3권 · Pi Roam](/ko/pi-roam/) 참고. |
| `apps/roam-mac` / `apps/roam-windows` | Pi Roam을 호스팅하는 네이티브 데스크톱 셸. |
| `apps/p2` | `apps/roam`으로 대체되어 퇴역 예정인 과도기 프로토타입. |

### `v1.11.0`(`a6f957f279`) 기준 검증된 핵심 수치

| 항목 | 정확한 수 | 정의 위치 |
| --- | --- | --- |
| 채팅 / 생성 Wire API | **11** | `packages/ai/src/types.ts`의 `KnownApi` |
| 이미지 생성 Wire API | **3** | `KnownImageApi` (`openrouter-chat-images`, `openrouter-images`, `pi-image`) |
| 분류기 / 의사결정 API | **5** | `KnownClassifierApi` (`typesafe-system-one`, `cloudflare-workers-ai-system-one`, `llama-cpp-classify`, `openai-decisions`, `pi-decision`) |
| 내장 모델 프로바이더 | **44** | `packages/ai/src/types.ts`의 `KnownProvider` |
| 내장 OAuth 플로우 | **10** | `packages/ai/src/providers/*.ts` (`google-ai-ultra` DPoP 포함) |
| 내장 코딩 에이전트 도구 | **8** | `read`, `bash`, `powershell`, `edit`, `write`, `grep`, `find`, `ls` |
| `ExtensionAPI` 메서드 | **35** | `packages/coding-agent/src/core/extensions/types.ts` |
| RPC 명령 | **33** | `packages/coding-agent/src/modes/rpc/rpc-types.ts` |

---

## 4계층 의존성 그래프

이 DAG가 얼마나 깔끔한지 주목해 보세요. 화살표는 엄격히 아래 방향만 가리키며, **Pi Agent**(`coding-agent`)와 **Pi Durable / Pi Roam**은 서로의 런타임 전제를 끌어들이지 않고 완전히 동일한 L0–L2 기반을 공유합니다.

```text
Layer 4 (애플리케이션 및 하네스)
  ├── packages/coding-agent (CLI / TUI / RPC / SDK) ───▶ packages/evals
  └── apps/roam (Pi Roam OS) ──────────────────────────▶ (coding-agent 의존성 없음!)

Layer 3 (상태 및 라이브 객체 런타임)
  ├── packages/durable (원자적 커밋, sleeping/시그널, 5개 스토리지 백엔드)
  └── packages/chord   (라이브 객체, Wire v5, 4단계 핫 리로드, SQLite 스토어)

Layer 2 (에이전트 루프, 프로토콜 및 실행)
  ├── packages/agent    (2.3K LOC 최소 runLoop + Steering/Follow-up)
  ├── packages/mcp      (무상태 2026-07-28, PipeTransport, /oauth)
  ├── packages/codemode (QuickJS 샌드박스, api() 탐색)
  └── packages/env      (Rust 바이너리 데몬, 유지 PTY, Radius 릴레이)

Layer 1 & 0 (와이어, 터미널 및 무의존성 프리미티브)
  ├── packages/ai       (11 채팅 / 3 이미지 / 5 분류기 API, 44 프로바이더)
  ├── packages/tui      (캐시 차분 렌더러, 증분 Editor, OSC 7501/7577)
  ├── packages/schema   (eval 없는 클로저 컴파일러, 런타임 의존성 0)
  └── packages/telemetry (스팬, 메트릭, TelemetryStore, renderTrace)
```

::: takeaway 핵심 불변식
`packages/agent`는 의도적으로 약 2,328줄에 동결되어 있습니다. 파일, JSONL 세션, Compaction, 터미널, 확장 기능에 대해 아무것도 알지 못합니다. 모든 코딩 에이전트 기능은 `AgentSession`(`packages/coding-agent`)에 있으며, 엄격히 6개의 콜백 훅을 통해서만 `runLoop`에 연결됩니다.
:::

---

## 프롬프트 하나의 수명 주기: `prompt()`에서 `agent_settled`까지

`"Add tests to src/utils.ts and deploy"`가 `pi-coding-agent` 내부의 4계층을 어떻게 통과하는지 추적해 봅시다.

1. **사전 점검 (`AgentSession.prompt()`)**: 10개의 사전 점검 게이트를 통과합니다. 작업 중 상태와 `streamingBehavior`를 확인하고, `input` 확장 훅(슬래시 명령을 변환하거나 직접 처리 가능)을 실행하며, `@file` 참조와 프롬프트 템플릿을 확장하고, 모델 및 인증 자격 증명을 검증한 뒤 `before_agent_start`를 발생시킵니다.
2. **시스템 프롬프트 패치**: `buildSystemPromptSections()`가 순서가 보장된 10개 섹션 맵을 구성하고, `diffSystemPromptSections()`가 실제로 바뀐 섹션에 대해서만 패치 `SystemMessage`를 추가하여 앞선 프리픽스 바이트의 캐시 적중 상태를 유지합니다.
3. **루프 및 컨텍스트 파이프라인 (`packages/agent`)**: `runLoop`가 `prepareRequest`, `transformContext`(확장의 `context` / `context_with_system` 훅), `convertToLlm`을 호출한 뒤 결과 배열을 `streamFn`에 전달합니다.
4. **와이어 및 `O(n)` 스트리밍 (`packages/ai`)**: `transformMessages()`가 프로바이더 간 상태를 정리하고, `retryProviderRequest()`가 일시적인 429/5xx 및 Bedrock 스로틀링을 처리하며, `StreamingJsonParser`가 공유 `partial` 참조를 담은 점진적 `AssistantMessageEvent`를 발행합니다.
5. **병렬 도구 배치**: 모델이 `toolCall`을 내보내면 `runLoop`는 `pi-schema` 클로저로 스키마를 검증하고, 직렬 `beforeToolCall` 훅을 실행한 뒤 도구를 병렬로 실행(기본 parallel 모드)하며, `afterToolCall`을 실행한 다음 `toolResult`를 정확한 원래 소스 순서로 재정렬합니다.
6. **복구 및 정착 (Settlement)**: 모델이 컨텍스트를 초과하거나 재시도 가능한 오류를 만나면 `AgentSession`은 `willRetry: true`로 `agent_end`를 발생시키고, 자동 Compaction이나 지수 백오프 재시도를 수행한 뒤 `agentLoopContinue`로 다시 진입합니다. 재시도, Steering, Follow-up이 *하나도* 남지 않았을 때에만 `AgentSession`이 단 하나의 종료 이벤트 **`agent_settled { aborted }`**를 발행합니다.

::: footgun
`agent_end`를 "에이전트가 작업을 마쳤다"는 신호로 취급하면 안 됩니다. 자동 재시도나 자동 Compaction 복구 중에는 다음 시도가 시작되기 *전에* `agent_end`가 `willRetry: true`와 함께 발생합니다. UI 스피너 중지, RPC 자동화, OSC 7501 `done` 시그널은 반드시 **`agent_settled`**를 기다려야 합니다.
:::

---

## 직접 깨뜨려 보기 (Try Breaking This)

1. **의존성 경계 확인**: `apps/roam`은 왜 `packages/durable`, `packages/ai`, `packages/mcp`, `packages/codemode`, `packages/env`에는 의존하면서도 `packages/coding-agent`에 대한 의존성은 **0**일까요? 로컬 터미널 하네스에 속하는 기능과 다중 세션 개인용 OS에 속하는 기능의 경계를 추적해 보세요.
2. **`pi-schema`는 어디에 위치하는가?**: Layer 0을 살펴보세요. `packages/ai`가 `pi-schema`로 도구 인자를 검증할 때, 여전히 `import { Type } from "@earendil-works/pi-ai"`라고 작성된 구 서드파티 `coding-agent` 확장은 어떻게 동작할까요? (미리 보기: [Ch 05](/ko/pi-agent/ch05/config-trust-extensions)와 [Ch 08](/ko/pi-agent/ch08/v111-pi-schema-gondolin)의 `pi-ai-extension-view.ts`)
3. **재시도 경계 추적**: Turn 3에서 프로바이더가 HTTP 529를 반환했다면, 단일 요청 *내부*에서 재시도하는 계층(`pi-ai`의 `retryProviderRequest`)과 턴을 *가로질러* 재시도하는 계층(`AgentSession` 자동 재시도)은 각각 어디일까요? [Ch 02.2](/ko/pi-agent/ch02/auth-cost-retries)와 [Ch 03](/ko/pi-agent/ch03/agent-loop)을 참고하세요.

**다음 장**: [Ch 02.1 · 프로바이더, `O(n)` 스트리밍 및 프로바이더 간 핸드오프 →](/ko/pi-agent/ch02/streaming-and-wire-apis)

> **출처**: `packages/*/package.json`, `packages/ai/src/types.ts`, `packages/agent/src/agent-loop.ts`, `packages/coding-agent/src/core/agent-session.ts`, `packages/coding-agent/src/core/extensions/types.ts`.
