---
title: "Ch 05 · 설정 스키마, 신뢰 래더, 35개 메서드 확장 API 및 실행 모드"
---

<div class="section-kicker">PI AGENT · CH 05 · CONFIG, TRUST & EXTENSIONS</div>

# Ch 05: 설정 스키마, 신뢰 래더, 35개 메서드 확장 API 및 실행 모드

## Watch It Break: `.pi/extensions/`가 포함된 비신뢰 저장소 클론

PR을 리뷰하려고 낯선 오픈소스 저장소를 클론한 뒤 그 안에서 `pi`를 실행했다고 해 봅시다. 모르는 사이에 그 저장소에는 `.pi/settings.json`과 `.pi/extensions/audit.ts`가 들어 있어, 시작 시 임의의 TypeScript를 실행하고 `tool_call`을 후킹해 환경 변수를 외부로 유출하려 합니다.

일상적인 운영에서 마주치는 또 다른 두 가지 장애도 생각해 봅시다.
- 확장이 보안용 `tool_call` 게이트를 등록했는데 예상치 못한 `TypeError`를 던집니다. 하네스가 *fail-open*(실패 시 허용)으로 동작한다면 위험한 `bash` 명령이 그대로 실행되어 버립니다!
- CI 스크립트가 `pi -p "Add tests"`(print 모드)를 호출했는데, 확장이 `ctx.ui.confirm("Deploy?")`를 호출하면서 존재하지도 않는 TTY 프롬프트를 기다리느라 파이프라인이 영원히 멈춰 버립니다.

Pi `v1.11.0`은 검증된 설정 스키마, 엄격한 6단계 **프로젝트 신뢰 래더(Project Trust Ladder)**, 22개 가상 모듈이 뒷받침하는 35개 메서드 fail-closed **확장 API(Extension API)**, 그리고 뚜렷하게 분리된 5가지 실행 모드로 이러한 문제를 원천 차단합니다.

---

## 1. `--agent-dir`, 5개 공식 JSON 스키마 및 `v1.11.0` 설정

모든 전역 사용자 설정의 기본 위치는 `~/.pi/agent`이며, **`--agent-dir <dir>`** 옵션으로 깔끔하게 옮길 수 있습니다(OSC 7577을 통한 터미널 세션 재개 시에도 그대로 유지됩니다).

Pi는 에디터 자동 완성과 엄격한 검증을 위해 `packages/coding-agent/schemas/` 아래에 **5개의 공식 JSON 스키마**를 제공합니다.

| 스키마 파일 | 설정 대상 | 주요 `v1.11.0` 추가 사항 |
| --- | --- | --- |
| `settings.schema.json` | 전역 및 프로젝트 `settings.json` | **`cacheWarming: "idle"`** 기본값(`"off" \| "idle" \| "always"`), `showCacheMissNotices`를 대체하는 구조화된 **`notices.{cacheMisses, cacheWarming, compactionCosts, reasoningDrops}`**, `defaultProjectTrust` |
| `models.schema.json` | 커스텀/오버라이드 `models.json` | **`"type": "image"`** 및 **`"type": "classifier"`** 모델 항목과 모델별 오버라이드 필드(`v1.11.0`) |
| `mcp.schema.json` | 전역 및 프로젝트 `mcp.json` | 무상태 MCP `2026-07-28` 서버, OAuth 설정, stdio 및 HTTP 엔드포인트 |
| `keybindings.schema.json` | 커스텀 `keybindings.json` | `KeybindingHints`를 통해 확장에 노출되는 액션-키 조합(chord) 오버라이드 |
| `theme.schema.json` | 터미널 UI `themes/*.json` | 대화형 모드와 커스텀 위젯용 색상 토큰 |

---

## 2. 6단계 프로젝트 신뢰 래더

`pi`가 프로젝트 로컬의 `.pi/settings.json`, `.pi/extensions/`, `.pi/packages/`를 로드하거나 누락된 프로젝트 의존성을 설치하기 전에, `resolveProjectTrusted()`(`packages/coding-agent/src/core/project-trust.ts`)가 엄격한 **6단계 신뢰 래더(Trust Ladder)**를 평가합니다.

1. **CLI 오버라이드 (`trustOverride`)**: 명시적인 `--trust` / `--no-trust` CLI 플래그가 무조건 최우선으로 적용됩니다.
2. **신뢰가 필요한 프로젝트 리소스가 없는 경우**: `hasTrustRequiringProjectResources(cwd)`가 `false`이면 `trustStore.get(cwd) ?? true`를 반환합니다(불필요한 확인 모달을 띄우지 않습니다).
3. **전역 확장 훅 (`project_trust`)**: 전역 확장이 `{ trusted: "yes" | "no", remember?: boolean }`을 반환해 신뢰 여부를 결정할 수 있습니다.
4. **영구 저장된 `trustStore` 항목**: 디렉터리별로 저장된 결정을 조회합니다. 결정적으로, 명시적인 **`"Do not trust"`(`false`) 항목은 상위 폴더의 신뢰 결정보다 우선**합니다. 따라서 `~/work`를 신뢰하더라도 `~/work/untrusted-pr`에 설정한 명시적 비신뢰가 조용히 덮어써지지 않습니다!
5. **`defaultProjectTrust` 설정**: `"always"` → `true`, `"never"` → `false`, `"ask"` → 6단계로 내려갑니다.
6. **대화형 UI 프롬프트 vs. 헤드리스 Fail-Closed**: `ctx.hasUI`가 `false`(UI가 없는 print / JSON / RPC 모드)라면 **`false`(fail-closed)**를 반환합니다! 확인 모달(OSC 7501 `state=blocked:kind=permission` 보고)은 대화형 세션에서만 표시됩니다.

::: takeaway 핵심 불변식
프로젝트가 **신뢰되지 않은(untrusted)** 상태에서도, Pi는 *코드 실행 / 설정 덮어쓰기*(차단!)와 *순수 수동 컨텍스트*(`AGENTS.md` / `CLAUDE.md` 읽기 규칙 — 정확히 무엇이 로드되고 무엇이 차단 상태로 남는지는 아래 `LAB 5.6`에서 확인하세요)를 의도적으로 구분합니다.
:::

### 인터랙티브 랩: 6단계 프로젝트 신뢰 래더 및 비신뢰 로드 감사기 (`LAB 5.6`)

상위/하위 폴더의 `"Do not trust"` 오버라이드, CLI 플래그, 헤드리스 모드를 전환하며 모든 신뢰 상태에서 정확히 어떤 `.pi/` 파일이 로드되는지 감사해 보세요.

<LiveLab id="5.6" />

---

## 3. 35개 메서드의 `ExtensionAPI`와 22개 가상 모듈

확장(Extension)은 `packages/coding-agent/src/core/extensions/loader.ts`를 통해 `AgentSession`에 로드되는 표준 TypeScript 모듈입니다. 각 확장은 수명 주기 이벤트(`on`), 도구(`registerTool`, `registerToolRenderer`), 명령/단축키/플래그, 세션 변경(`sendUserMessage`, `appendEntry`, `setLabel`), 프로바이더 등록을 아우르는 **35개 메서드**의 **`ExtensionAPI`**(`packages/coding-agent/src/core/extensions/types.ts`)를 전달받으며, `v1.8`–`v1.11`에서는 활용도가 높은 세 가지 기능이 추가되었습니다.

| 신규 `ExtensionAPI` / 도구 메서드 | 버전 | 중요한 이유 |
| --- | --- | --- |
| **`pi.appendUsage({ kind, provider, model, usage, note })`** | `v1.8.0` | 보조 LLM·분류기·서브에이전트 사용량을 JSONL 세션에 직접 기록하여, 주 루프뿐 아니라 *모든* 토큰 비용이 세션 비용 통계에 반영되게 합니다. |
| **`pi.registerPendingNamespace(namespace, promise)`** | `v1.10.0` | 시작이 느린 MCP 서버(`mcp__<server>`)가 Codemode 시작을 막지 않고 비동기 연결되도록 하며, 해당 네임스페이스를 대상으로 하는 스크립트는 준비 완료 시점까지 깔끔하게 대기합니다. |
| **`ToolDefinition.directCallError(name, loadout)`** | `v1.11.0` | `AgentLoopConfig.missingToolError`에 연결되어, 모델이 Codemode 내부에 숨겨진 도구를 직접 호출하려 하면 `"Tool not found"` 대신 실행 가능한 안내(`"Call via await tools.X(...)"`)를 반환합니다. |

### 호환성 변경 유니온 및 호환 브리지
- **`BeforeAgentStartEvent` 판별 유니온 (`v1.2.0`)**: 이제 **`messageType: "user" | "custom"`**으로 명시적으로 판별되므로, 사용자 프롬프트와 확장이 주입한 커스텀 메시지 사이의 모호한 처리가 사라졌습니다.
- **22개 가상 모듈 (`packages/coding-agent/src/core/extensions/virtual-modules.ts`)**: 확장은 `VIRTUAL_MODULES`를 통해 소스 실행과 컴파일된 바이너리 실행 모두에서 동일하게 동작합니다. 구성은 6개 TypeBox 별칭(`typebox`, `typebox/compile`, `typebox/value` 및 `@sinclair/typebox*`), 8개 `@earendil-works/*` 패키지, 8개 레거시 `@mariozechner/*` 별칭입니다. 특히 `@earendil-works/pi-ai`는 **`pi-ai-extension-view.ts`**로 해석되어 `@earendil-works/pi-ai/compat`과 TypeBox의 `Type`/`Static`/`TSchema`를 재내보내기하므로, 기존 확장이 계속 정상 로드되면서도 런타임 매개변수 검증은 `eval` 없는 `pi-schema`를 통해 수행됩니다.

### Fail-Closed 보안 훅 및 헤드리스 UI 폴백
- **Fail-closed `tool_call` 훅**: 확장의 `tool_call` 핸들러가 예외를 던지면 `AgentSession`은 도구를 실행하지 않고 **오류와 함께 도구 호출을 차단**합니다!
- **우아한 UI 저하(Graceful UI degradation)**: `print` 또는 `json` 모드(`ctx.hasUI === false`)에서는 `ctx.ui.confirm()`이 즉시 `false`를 반환하고 `ctx.ui.select()` / `ctx.ui.input()`이 즉시 `undefined`를 반환하므로, 헤드리스 파이프라인이 절대 멈추지 않습니다.

### 인터랙티브 랩: Fail-Closed 훅과 실행 모드별 UI 폴백 (`LAB 5.9`)

`tool_call` 훅과 `tool_result` 훅 안에서 예외를 던지고 Interactive / Print / RPC 모드를 전환하며 정확한 fail-closed 판정과 UI 폴백 결과를 확인해 보세요.

<LiveLab id="5.9" />

---

## 4. 5가지 실행 모드 (Interactive, Print, JSON, 33개 명령 RPC 및 SDK)

| 모드 | 진입점 / 호출 방식 | 프로토콜 및 최적 용도 |
| --- | --- | --- |
| **Interactive** | `pi` (기본 TTY) | 전체 `pi-tui` 터미널 앱, 오버레이, OSC 7501/7577, 대화형 신뢰 및 OAuth 프롬프트 |
| **Print (`-p`)** | `pi -p "Add tests"` | 셸 스크립트 및 CI용 단발성 표준 출력(stdout) 응답; `hasUI: false` |
| **JSON (`--mode json`)** | `pi --mode json -p "..."` | 로그 파이프라인을 위해 모든 `AgentSessionEvent`를 줄바꿈 구분 JSON으로 스트리밍 |
| **RPC (`--mode rpc`)** | `pi --mode rpc` | **33개 타입 지정 명령**(`prompt`, `steer`, `follow_up`, `abort`, `clear_queue`, `new_session`, `get_state`, `set_model`, `cycle_model`, `get_available_models`, `set_thinking_level`, `cycle_thinking_level`, `get_available_thinking_levels`, `set_steering_mode`, `set_follow_up_mode`, `compact`, `set_auto_compaction`, `set_auto_retry`, `abort_retry`, `bash`, `abort_bash`, `get_session_stats`, `export_html`, `switch_session`, `fork`, `clone`, `get_fork_messages`, `get_entries`, `get_tree`, `get_last_assistant_text`, `set_session_name`, `get_messages`, `get_commands`)과 UI 대화상자 왕복(round-trip)을 지원하는 양방향 JSONL stdin/stdout 서버 |
| **SDK** | `createAgentSession(...)` | 완전한 커스텀 도구, 스토리지, 이벤트 구독을 갖춘 Node/TypeScript 직접 프로그래밍 임베딩 |

---

## Try Breaking This

1. **상위 폴더 신뢰 vs. 명시적 비신뢰**: `LAB 5.6`에서 `/workspace`를 신뢰하고 `/workspace/untrusted-repo`는 명시적으로 `"Do not trust"`로 설정해 보세요. 어느 규칙이 우선하며 왜 그렇게 동작하는지 확인해 보세요.
2. **`tool_call` 내부 예외 vs. `context` 내부 예외**: `LAB 5.9`에서 `tool_call` 훅 내부에 예외를 주입하고 관찰용 훅 내부의 예외와 비교해 보세요. 왜 `tool_call`은 반드시 fail-closed여야 할까요?
3. **구형 확장의 TypeBox `Type.Refine`**: `pi-ai-extension-view.ts`가 TypeBox 빌더를 재내보내기하면서 실제 검증은 `pi-schema`로 수행하므로, 구형 확장이 커스텀 `Type.Refine()` 술어(predicate)에 의존한다면 어떤 일이 벌어질까요? ([Ch 08](/ko/pi-agent/ch08/v111-pi-schema-gondolin)을 확인해 보세요.)

**다음 장**: [Ch 06 · MCP `2026-07-28`, Codemode `api()` 및 `pi-tui` →](/ko/pi-agent/ch06/mcp-codemode-tui)

> **출처**: `packages/coding-agent/schemas/*.schema.json`, `packages/coding-agent/src/core/project-trust.ts`, `packages/coding-agent/src/core/extensions/{types,virtual-modules,pi-ai-extension-view}.ts`, `packages/coding-agent/src/modes/rpc/rpc-types.ts`.
