---
title: "Ch 08 · pi-schema eval 없는 컴파일러와 Gondolin 격리"
---

<div class="section-kicker">PI AGENT · CH 08 · v1.11.0 SCHEMA & ISOLATION</div>

# Ch 08: `pi-schema` eval 없는 컴파일러와 Gondolin 격리

## Watch It Break: `v1.5.0`–`v1.11.0` 전면 재작성을 강제한 두 가지 프로덕션 장벽

실제 프로덕션 배포 환경에서 완전히 성격이 다른 두 가지 장벽이 Pi `v1.0.4`를 무너뜨렸습니다.

1. **`eval()` / CSP 장벽**: 기존의 JSON Schema 검증기(Ajv, TypeBox `TypeCompiler`)는 `new Function(...)`을 사용해 스키마를 컴파일합니다. Pi를 Cloudflare Workers, 엄격한 CSP가 적용된 브라우저 확장, 또는 `--disallow-code-generation-from-strings` 플래그가 켜진 Node 환경에 배포하면 시작하자마자 `EvalError: Code generation from strings disallowed for this context` 오류로 즉시 크래시합니다. 설상가상으로 신뢰할 수 없는 외부 MCP 서버가 미해결 댕글링 `$ref` 하나만 보내도 도구 등록 전체가 통째로 실패해 버렸습니다.
2. **호스트 OS 샌드박스의 환상**: Pi `v1.0.4`는 호스트 OS 샌드박스(Seatbelt / Bubblewrap) 위에 구축된 `examples/extensions/sandbox/`를 함께 제공했습니다. 그러나 실제 운영에서는 Linux 배포판 차이와 macOS 업데이트마다 OS별 정책 프로파일이 수시로 깨졌고, 더 심각한 문제는 실제로는 보호되지 않는 셸 API 키가 안전하게 지켜지고 있다는 잘못된 안도감을 사용자에게 심어 주었다는 점입니다.

`v1.5.0`–`v1.11.0`에서 Pi는 이 두 문제를 **`@earendil-works/pi-schema`**와 **명확하게 계층화된 4가지 컨테이너/마이크로 VM 격리 패턴**(**Gondolin `0.14.0`** 포함)으로 대체했습니다.

---

## 1. `@earendil-works/pi-schema`: 의존성 0·eval 없는 클로저 컴파일러

`packages/schema/`(`4,307` LOC)는 JSON Schema Draft 2020-12와 Draft 7을 **중첩된 순수 JavaScript 클로저**로 컴파일합니다 — `eval` 없음, `new Function` 없음, **런타임 의존성 0**, 그리고 용량은 단 **8.5 KB(gzip 기준)**에 불과합니다.

### 핵심 수치 및 표준 준수 (`v1.11.0`)

| 지표 | 검증된 수치 | 엔지니어링 세부 사항 |
| --- | --- | --- |
| 번들 크기 및 의존성 | **8.5 KB gzip · 런타임 의존성 0** | Node, 브라우저, QuickJS, Cloudflare Workers에서 네이티브로 실행 |
| JSON-Schema-Test-Suite | 핵심 테스트 **2,222 / 2,223** 통과 | Draft 2020-12: `1,297/1,298`; Draft 7: `925/925`; Formats(`/formats` 하위 경로): `895/895` |
| 검증 지연 시간 | **`31 ns`** (`read` 도구) · **`411 ns`** (중첩 태그드 유니언) | `lit()`로 판별되는 객체 유니언을 `O(1)` 태그 디스패치로 컴파일하며, 유효 입력 빠른 경로에서는 메모리 할당 0 |
| 오류 진단 | 지연 JSON Pointer 컴파일 | `check(v)`는 빠른 불리언 클로저를 실행하고, `errors(v)`는 첫 실패 이후에*만* 진단 워커를 컴파일하며, `validate(v)`는 강제 변환 없이 `{ ok, value \| errors }`를 반환 |

### 3패스 타입 강제 변환 (`compile(schema, { coerce: true })`)

LLM 도구 호출에서는 숫자 `42` 대신 문자열 `"42"`를 내보내거나 생략된 선택적 속성에 `null`을 채워 보내는 일이 흔합니다. `parse(v)` / `coerce(v)`(`packages/schema/src/coerce.ts`)는 구조적 공유(structural sharing)를 유지하면서 결정론적인 **3패스 강제 변환**을 수행합니다.

1. **1패스**: 선택적 속성에 들어 있는 `null` 값을 제거합니다.
2. **2패스**: TypeBox `1.3.27`의 `Value.Convert` 호환 규칙을 적용합니다.
3. **3패스**: JSON Schema의 `type`에 따라 Ajv 방식의 원시 타입 강제 변환을 적용합니다.

### 기형적인 외부 MCP 스키마에 대한 방어 강화

외부 MCP 서버는 깨진 `$ref`나 구형 Draft 7 정의를 일상적으로 보내옵니다.

- **`draft: "2020-12" | "7"`**: 최신 스키마와 레거시 도구 스키마를 모두 지원합니다.
- **`unresolvedRefs: "reject"`**(`"throw"`와 대비): 댕글링 `$ref`가 나타나도 전체 세션의 확장/MCP 등록을 크래시시키지 않고, 단순히 `false`를 반환하는 클로저로 컴파일합니다!
- **TypeBox `Static<T>` 호환성 및 `equal(a, b)`**: `packages/schema/src/typebox-static.ts`는 런타임에 `typebox`를 설치하지 않고도 기존 TypeBox 1.x 스키마에서 TypeScript 타입을 도출하며, `equal(a, b)`가 모노레포 전역의 `typebox/value`를 대체합니다. 한편 `coding-agent`의 가상 모듈 `pi-ai-extension-view.ts` 덕분에 `Type`을 임포트하는 기존 서드파티 확장도 매끄럽게 계속 동작합니다(단, `Type.Refine`, `Type.Codec`, `Format.Set` 같은 비표준 TypeBox 런타임 훅은 `pi-schema` 검증 중 더 이상 실행되지 않습니다).

---

## 2. 공식 컨테이너화 및 격리 패턴 4가지 (`v1.11.0`)

`v1.5.0`에서 Pi는 `examples/extensions/sandbox/`를 제거하고 `packages/coding-agent/docs/containerization.md`에 **위협 경계를 정직하게 드러내는 4가지 격리 아키텍처**를 문서화했습니다.

| # | 패턴 | 격리 단위 | 실제 자격 증명(크리덴셜) 경계 | 진입점 / 구현 |
| --- | --- | --- | --- | --- |
| **1** | **Plain Docker** | `pi` 프로세스 전체를 컨테이너 내부에 배치 | 분리된 이름 있는 볼륨 `pi-agent-home` (호스트의 `~/.pi/agent`를 **절대** 바인드 마운트하지 말 것!) | `node:24-bookworm-slim` 기반 `Dockerfile.pi` + `npm install -g --ignore-scripts @earendil-works/pi-coding-agent` |
| **2** | **Docker Sandboxes** | 컨테이너 샌드박스 + 호스트 시크릿 프록시 | **강력한 키 격리**: 실제 API 키는 호스트 프록시에 머물며 `sbx secret set` / `sbx secret set-custom`을 통해 외부 HTTP 요청에 주입되므로 에이전트 컨테이너는 원본 키를 절대 보지 못함 | `sbx run --kit "docker.io/sbx/pi-kit:latest" pi` |
| **3** | **NVIDIA OpenShell** | 정책 기반 샌드박스 (FS, 프로세스, 외부 네트워크 통신, 자격 증명) | 정책으로 통제되는 게이트웨이; 파일 반입/반출은 `upload` / `download`로 명시적 수행 | `openshell sandbox create --name pi-sandbox --from pi -- pi` |
| **4** | **Gondolin `0.14.0` Micro-VM** | **도구 단위**: `pi`는 호스트에 남고, 7개 내장 도구만 로컬 QEMU Linux Micro-VM 안에서 실행 | **환경 변수 자격 증명 경계가 아님!** VM이 호스트 환경 변수를 그대로 상속하며, 커널·프로세스·파일시스템(`/workspace` ← `cwd`)만 격리 | `packages/coding-agent/examples/extensions/gondolin/` (`@earendil-works/gondolin@0.14.0`, Node `>= 23.6` + QEMU) |

### Gondolin `0.14.0`: VM 내부 vs. 호스트 측 정확한 경계

| Gondolin QEMU Micro-VM 내부에서 실행 (`cwd` → `/workspace`) | 호스트 머신에 남아 있는 영역 |
| --- | --- |
| 내장 도구 `read`, `write`, `edit`, `bash`, `grep`, `find`, `ls` 및 대화형 `!` 셸 명령 | `pi` Node 프로세스, `pi-tui` 터미널 UI, 외부 LLM HTTP 호출, 그리고 **모든 서드파티 확장 도구**(VM으로 자동 라우팅되지 않음!) |

::: footgun
Gondolin 단독 구성을 `ANTHROPIC_API_KEY`나 `OPENAI_API_KEY`를 지키는 프롬프트 인젝션 방화벽으로 간주하지 마세요. Gondolin은 호스트 파일시스템과 커널을 격리할 뿐, 상속된 환경 변수 시크릿이나 임의의 서드파티 확장 도구는 격리하지 **않습니다**. 신뢰할 수 없는 도구 실행으로부터 API 키를 숨겨야 하는 위협 모델이라면 **Docker Sandboxes**(호스트 프록시 시크릿 주입), **NVIDIA OpenShell**, 또는 **Pi Roam**의 Server Secrets Vault와 격리 워커([Book 03 · Pi Roam](/ko/pi-roam/))를 사용하세요.
:::

---

## Try Breaking This

1. **`unresolvedRefs: "reject"`와 `"throw"` 비교 실험**: `{ "$ref": "#/$defs/Missing" }`를 `compile(schema, { unresolvedRefs: "reject" })`에 전달해 보세요. 컴파일은 정상적으로 성공하면서 `validator.check(anything)`이 예외 없이 깔끔하게 `false`를 반환하는지 검증해 보세요.
2. **올바른 격리 경계 선택하기**: 팀원이 호스트의 대화형 TUI·테마·사용자 지정 폰트는 그대로 쓰고 싶으면서, 신뢰할 수 없는 `npm test` 스크립트는 macOS 호스트 파일시스템에서 떼어 놓고, 동시에 `bash`가 `OPENAI_API_KEY`를 출력하지 못하게 막고 싶어 합니다. 왜 Gondolin *단독*으로는 부족하며, 어떤 패턴이 모든 요구사항을 충족할까요?
3. **단일 프로세스 Pi Agent의 마지막 장벽에 부딪히기**: `pi-schema`와 Gondolin까지 갖췄더라도, `bash("pnpm deploy")` 실행 도중에 `SIGKILL`이 날아오거나 노트북 덮개를 닫아 Node 프로세스가 죽으면 어떻게 될까요? 바로 그 실패에서 다음 책이 시작됩니다: **[Book 02 · Pi Durable (Lesson 0: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기) →](/ko/pi-durable/zero-to-hero)**.

> **출처**: `packages/schema/src/{compiler,checks,validator,coerce,builders,typebox-static}.ts`, `packages/coding-agent/docs/containerization.md`, `packages/coding-agent/examples/extensions/gondolin/`, `packages/coding-agent/src/core/extensions/virtual-modules.ts`.
