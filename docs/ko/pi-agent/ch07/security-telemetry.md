---
title: "Ch 07 · 보안 경계, pi-telemetry 프로듀서 및 평가 스위트"
---

<div class="section-kicker">PI AGENT · CH 07 · SECURITY, TELEMETRY & EVALS</div>

# Ch 07: 보안 경계, `pi-telemetry` 프로듀서 및 평가 스위트

## Watch It Break: 운영 환경의 세 가지 사각지대

Pi를 실제 개발자 워크플로와 CI 파이프라인에 투입하면 미묘한 세 가지 장애 양상이 드러납니다.

1. **잘못된 신뢰 가정**: 팀이 로컬에서 돌아가는 Pi의 `coding-agent` 프로세스가 프롬프트 주입을 받은 `bash` 명령의 `~/.ssh`나 `process.env.OPENAI_API_KEY` 읽기를 막아 줄 것이라 착각합니다. 그렇지 않습니다 — `pi`는 사용자의 OS 계정 권한 그대로 실행됩니다!
2. **불투명한 지연 시간과 은밀한 텔레메트리 우려**: 한 턴에 19초가 걸렸을 때 시간이 OAuth 토큰 갱신에 쓰였는지, 프로바이더 재시도 3회에 쓰였는지, 압축(compaction)인지, 느린 `rg` 스캔인지 알 길이 없습니다. 동시에 엔터프라이즈 사용자는 설치 분석 데이터를 외부로 자동 전송(phone home)하는 도구를 거부합니다.
3. **문서 드리프트**: 문서는 CLI 플래그나 확장 훅이 특정 방식으로 동작한다고 설명하지만, 코드는 7번의 마이너 릴리스를 거치며 진화하고, 결국 `docs/`를 읽은 에이전트가 낡은 예제를 따라 하다가 실패합니다.

Pi `v1.11.0`은 명시적인 로컬 보안 모델, 로컬 우선 **`@earendil-works/pi-telemetry`** 파이프라인(`v1.7.0`에서 설치 텔레메트리를 완전히 제거한 뒤 정비), 그리고 Docker 기반의 **9개 평가 검증 스위트**로 이 세 문제를 모두 해결합니다.

---

## 1. 로컬 OS 사용자 보안 경계

Pi의 위협 모델은 보여주기식 방어가 아니라 의도적으로 정직한 경계를 취합니다.

- **기본 경계 = 로컬 OS 사용자**: 프로젝트를 신뢰하고 워크스테이션에서 `pi`를 네이티브로 실행하면, `bash`, `powershell`, `read`, `write`, `edit` 및 신뢰된 프로젝트 확장 기능은 사용자 본인과 동일한 OS 사용자 권한과 환경 변수로 실행됩니다.
- **프로젝트 신뢰 사다리(Project Trust Ladder)가 *실제로* 보호하는 대상**: *신뢰하지 않은* 저장소를 열면 명시적으로 승인하기 전까지 `.pi/extensions/`, `.pi/packages/`, 그리고 프로젝트 `.pi/settings.json` 재정의의 자동 실행을 차단합니다([Ch 05](/ko/pi-agent/ch05/config-trust-extensions)).
- **강력한 격리가 필요할 때**: 임시방편적인 호스트 명령 차단 목록(denylist)에 기대지 마세요. 프로세스 전체 또는 도구를 실제 컨테이너나 VM 내부에 격리해야 합니다. [Ch 08](/ko/pi-agent/ch08/v111-pi-schema-gondolin)의 **4가지 공식 컨테이너화 및 Gondolin 패턴**을 참고하거나, **Pi Roam**의 Server Secrets Vault + 격리된 55 MiB 세션 워커를 사용하세요([3권 · Pi Roam](/ko/pi-roam/)).

---

## 2. `ClientIdentity` + `PI_ATTRIBUTION` (`v1.7.0`에서 설치 텔레메트리 완전 제거)

**`v1.7.0`** 버전에서 Pi는 **설치 및 업데이트 외부 전송 텔레메트리를 완전히 삭제**했습니다. `enableInstallTelemetry` 설정과 `PI_TELEMETRY` 환경 변수는 모두 코드베이스에서 사라졌습니다.

그 자리에는 외부 HTTP 클라이언트 식별과 로컬 관측성(observability)의 깔끔한 분리가 들어섰습니다.

1. **명시적 요청 귀속 (`ClientIdentity` + `PI_ATTRIBUTION`)**:
   `packages/ai/src/utils/identity.ts`에 정의되어 있으며 `packages/agent/src/agent-loop.ts:40`에서 기본값이 설정됩니다.

<<< @/snippets/pi-agent/default-identity.ts

   기존 `getPiUserAgent()`를 대체합니다. 호출자와 하위 앱은 `ClientIdentity`를 필드 단위(`client`, `attribution`)로 재정의할 수 있어, 모델 프로바이더에는 깔끔하고 명시적인 `User-Agent` / attribution 헤더만 전달됩니다 — 숨겨진 백그라운드 핑은 단 하나도 없습니다.

2. **실제 `pi-telemetry` 프로듀서 (`@earendil-works/pi-telemetry`, 1,473 LOC)**:
   - 대부분 빈 계약만 담고 있던 초기 `v1.0.4`와 달리, `v1.11.0`은 `pi-ai`와 `pi-durable` 모두에 스키마 타입이 지정된 실제 프로듀서를 탑재합니다.
     - **`AI_TELEMETRY_SCHEMA`** (`packages/ai`): 프로바이더 요청, 재시도 시도(`onResponse`), 스트리밍 TTFT/소요 시간(`durationMs`), 토큰 사용량, 비용 귀속에 대한 스팬과 메트릭.
     - **`DURABLE_TELEMETRY_SCHEMA`** (`packages/durable/src/harness/telemetry.ts`): 원자 커밋, 그룹 커밋 배치, 태스크 단계 전이, 슬리핑/시그널 깨어남, 압축 경합(compaction races)에 대한 스팬.
   - **컨텍스트 전파, Span Links, `TelemetryStore` 및 `renderTrace()`**:
     - 비동기 경계와 프로세스 경계를 넘어(심지어 내구성 태스크가 재시작된 이후에도!) `TelemetryCarrier`를 전달합니다.
     - **`TelemetryStore`** (Chord/Roam에서는 `maxQueuedSpans = 10_000` 설정의 `@earendil-works/chord/telemetry-sqlite`가 백엔드를 담당)는 스팬과 메트릭을 로컬에 버퍼링하며, **`renderTrace()`** (`@earendil-works/pi-telemetry/render`)는 외부 SaaS 수집기 없이 터미널이나 진단 화면 안에 워터폴 플레임그래프를 바로 렌더링합니다.

::: doc-gap 문서 ≠ 코드 참고 (v1.11.0 확인됨)
`packages/telemetry/README.md`는 `AI_TELEMETRY_SCHEMA`와 `DURABLE_TELEMETRY_SCHEMA`를 문서화하도록 업데이트되었지만, README 본문에는 존재하지 않는 `AGENT_TELEMETRY_SCHEMAS` 상수에 대한 잔여 언급이 아직 남아 있습니다. 항상 `@earendil-works/pi-ai`에서 `AI_TELEMETRY_SCHEMA`를, `@earendil-works/pi-durable`에서 `DURABLE_TELEMETRY_SCHEMA`를 가져와 사용하세요.
:::

---

## 3. `@earendil-works/pi-evals`: 호스트 평가 3종 + 문서 평가 6종

Pi는 결정론적인 로컬 모의 서버(`acme-server.ts`)를 상대로 **격리된 Docker 컨테이너 내부에서 실제 Pi 에이전트를 실행**(`packages/evals/docker/Dockerfile`)하고 그 출력을 자동 채점하여 스스로를 검증합니다.

| 분류 | 정확한 평가 스위트 (`packages/evals/evals/`) | 검증 항목 |
| --- | --- | --- |
| **호스트 평가 3종** | `smoke.eval.ts`, `codemode-tools.eval.ts`, `documentation-audit.eval.ts` | 종단 간 도구 루프 실행, 30개 이상의 카탈로그 픽스처(`lab/catalog/*.json` 및 `lab/scenarios/*.ts`)에 걸친 Codemode `api()` 탐색 및 QuickJS 스크립트 정확도, 그리고 자동화된 문서 대 코드 감사 |
| **문서 평가 6종** | `custom-provider.docs.eval.ts`, `extensions.docs.eval.ts`, `models.docs.eval.ts`, `openai-provider.docs.eval.ts`, `prompt-templates.docs.eval.ts`, `tui.docs.eval.ts` | 깨끗한 Pi 에이전트에 공식 `docs/*.md` 가이드*만* 제공하고 동작하는 커스텀 프로바이더, 확장 기능, 모델 설정, OpenAI 호환 어댑터, 프롬프트 템플릿 또는 TUI 컴포넌트를 구축하도록 요구 — 문서에 필수 import나 API 세부 사항이 누락되어 있으면 평가가 실패합니다! |

::: takeaway 핵심 불변식
Docs Eval은 문서를 실행 가능한 명세로 취급합니다. 깨끗한 컨테이너 안에서 `docs/extensions.md`를 읽은 에이전트가 컴파일되고 테스트를 통과하는 확장 기능을 첫 시도에 구현하지 못한다면, 그것은 문서의 버그입니다.
:::

---

## Try Breaking This

1. **느린 턴을 로컬에서 추적해 보기**: 429 재시도와 압축(compaction)이 발생하는 세션에 `TelemetryStore` + `renderTrace()`를 연결해 보세요. 재시도된 `pi-ai` 요청을 부모 `AgentSession` 턴과 연결하는 스팬 링크는 무엇인가요?
2. **위협 모델 점검하기**: 셸에 `ANTHROPIC_API_KEY`가 export된 상태에서 신뢰할 수 없는 코드가 담긴 저장소에서 `pi`를 실행한다고 가정해 보세요. `bash`로 테스트를 실행할 수 있도록 프로젝트를 신뢰하면, 악성 테스트가 `process.env.ANTHROPIC_API_KEY`를 읽을 수 있을까요? (답이 “그렇다, 그리고 이를 차단하고 싶다”라면 바로 [Ch 08](/ko/pi-agent/ch08/v111-pi-schema-gondolin)로 이동하세요!)
3. **왜 `docs/` 평가를 Docker 안에 두어야 할까요?**: `tui.docs.eval.ts` 실행이 깨끗한 컨테이너 이미지 대신 실수로 호스트의 `~/.pi/agent/settings.json`이나 캐시된 `node_modules`를 읽어들인다면 어떤 일이 벌어질지 생각해 보세요.

**다음**: [Ch 08 · `pi-schema` eval 없는 컴파일러와 Gondolin 격리 →](/ko/pi-agent/ch08/v111-pi-schema-gondolin)

> **출처**: `packages/ai/src/utils/identity.ts`, `packages/telemetry/src/`, `packages/durable/src/harness/telemetry.ts`, `packages/evals/evals/`, `packages/coding-agent/CHANGELOG.md` (v1.7.0).
