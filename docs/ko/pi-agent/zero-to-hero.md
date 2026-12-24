---
title: "Lesson 0: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0"
---

<div class="section-kicker">PI AGENT · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent `v1.11.0`

코딩 에이전트를 가장 정확하게 이해하는 방법은 **가장 단순한 동작 코드부터 직접 작성한 뒤, 실제 운영 장애를 하나씩 주입해 망가뜨려 보는 것**입니다. Pi Monorepo `v1.11.0`(커밋 `a6f957f279`)에는 12개 패키지와 `apps/`가 자리 잡고 있지만, 그 모든 설계는 “단발성 스트림 호출”이 현장에서 부딪힌 구체적인 실패를 하나씩 막아낸 결과물입니다.

이 레슨에서는 15줄 `stream()`에서 시작해 60줄 `Mini-Pi` 도구 루프를 만들고, 네 가지 운영 장애를 차례로 주입하며 Pi Agent `v1.11.0`의 어떤 파일과 메커니즘이 그것을 해결하는지 인터랙티브 랩과 함께 확인합니다.

---

## Step 1 · 15줄 원시 `stream()` (손발 없는 두뇌)

먼저 `@earendil-works/pi-ai`로 모델에 프롬프트를 단 한 번 보내는 최소 코드입니다.

```ts
import { getModel, stream } from "@earendil-works/pi-ai";

const model = getModel("anthropic", "claude-sonnet-4-6");
const s = stream(model, {
  systemPrompt: "You are a concise TypeScript coding assistant.",
  messages: [
    {
      role: "user",
      content: "src/utils.ts에 단위 테스트를 추가하고 pnpm test를 통과시켜 주세요.",
      timestamp: Date.now(),
    },
  ],
});

for await (const ev of s) {
  if (ev.type === "text_delta") process.stdout.write(ev.delta);
}
```

겉으로는 15줄이지만, `packages/ai`(`v1.11.0`)는 이미 그 아래에서 거대한 이기종 프로토콜 계층을 통일하고 있습니다.

- **11개 채팅 / 3개 이미지 / 5개 분류기 API, 44개 프로바이더, 10개 OAuth 플로우**(`v1.9–v1.11`에 추가된 `google-ai-ultra` DPoP 인증과 Bedrock 스로틀링 재시도 가능 처리 포함)를 단일 `EventStream`으로 정규화합니다.
- `v1.5.0–v1.6.1`에서 도입된 **`StreamingJsonParser`**와 **`ToolCallArgumentsStream`** 덕분에 대형 `write` 도구 호출 인자 파싱이 O(n²) 반복 재파싱에서 **O(n) 점진 파싱**으로 전환되었습니다.

### 장애 주입 #1: 모델이 “실제 파일을 읽겠다”고 요구할 때

위 코드에 `tools: [readTool]`을 넘겨 같은 작업을 요청하면, 모델은 답변 텍스트 대신 아래 응답을 내고 스트림을 종료합니다.

```text
stopReason: "toolUse"
toolCall:   { id: "call_01", name: "read", arguments: { path: "src/utils.ts" } }
```

하지만 15줄 코드는 **아무것도 실행하지 못한 채 멈춰 버립니다**. 도구를 실행할 러너도, 그 결과를 다음 턴에 되돌려 넣을 외부 루프도 없기 때문입니다. 사람이 직접 파일을 열어 복사·붙여넣기해야 한다면 에이전트라 부를 수 없습니다.

---

## Step 2 · 60줄 `Mini-Pi` 도구 루프 구현하기

이제 `read`, `edit`, `bash` 세 도구와 모델이 더 이상 도구를 부르지 않을 때까지 반복하는 `while (true)` 루프를 붙입니다. 에이전트의 본질을 그대로 드러내는 **60줄 `Mini-Pi`**입니다.

```ts
import { readFile, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process";
import { getModel, stream, type Message } from "@earendil-works/pi-ai";

const tools = [
  {
    name: "read",
    description: "Read a UTF-8 file",
    parameters: { type: "object", properties: { path: { type: "string" } }, required: ["path"] },
    run: async ({ path }: { path: string }) => readFile(path, "utf8"),
  },
  {
    name: "edit",
    description: "Write UTF-8 content to a file",
    parameters: {
      type: "object",
      properties: { path: { type: "string" }, content: { type: "string" } },
      required: ["path", "content"],
    },
    run: async ({ path, content }: { path: string; content: string }) => {
      await writeFile(path, content, "utf8");
      return `wrote ${path}`;
    },
  },
  {
    name: "bash",
    description: "Run a shell command",
    parameters: { type: "object", properties: { cmd: { type: "string" } }, required: ["cmd"] },
    run: async ({ cmd }: { cmd: string }) => execSync(cmd, { encoding: "utf8" }),
  },
] as const;

export async function miniPi(userPrompt: string) {
  const model = getModel("anthropic", "claude-sonnet-4-6");
  const messages: Message[] = [{ role: "user", content: userPrompt, timestamp: Date.now() }];

  while (true) {
    const s = stream(model, {
      systemPrompt: "Read files before editing. Verify with tests.",
      messages,
      tools: tools.map(({ name, description, parameters }) => ({ name, description, parameters })),
    });
    const assistant = await s.result();
    messages.push(assistant);

    const calls = assistant.content.filter((b) => b.type === "toolCall");
    if (calls.length === 0) return assistant;

    for (const call of calls) {
      const tool = tools.find((t) => t.name === call.name);
      try {
        const text = tool ? await tool.run(call.arguments as any) : `Unknown tool: ${call.name}`;
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text }],
          isError: !tool,
          timestamp: Date.now(),
        });
      } catch (err) {
        messages.push({
          role: "toolResult",
          toolCallId: call.id,
          toolName: call.name,
          content: [{ type: "text", text: String(err) }],
          isError: true,
          timestamp: Date.now(),
        });
      }
    }
  }
}
```

### 구체적 단일 프롬프트 트레이스 (3턴 완결)

`miniPi("src/utils.ts에 단위 테스트를 추가하고 pnpm test를 통과시켜 주세요.")`를 실행하면 `messages` 배열은 다음과 같이 자랍니다(실제 Pi 런타임에서는 앞단에 `+model` 섹션이 추가된 **10개 섹션 시스템 프롬프트**가 자동 조합됩니다).

| 턴 | 모델 출력 / 도구 실행 | `messages`에 추가되는 항목 | 루프 판정 |
| --- | --- | --- | --- |
| **Turn 1** | `read({ path: "src/utils.ts" })` 요청 | `assistant(toolCall)` + `toolResult(파일 원문)` | `calls.length === 1` → 계속 |
| **Turn 2** | `edit("src/utils.test.ts")`, `bash("pnpm test")` 요청 | `assistant(2 toolCalls)` + `toolResult("wrote ...")` + `toolResult("3 passed")` | `calls.length === 2` → 계속 |
| **Turn 3** | 테스트 통과를 확인하고 최종 답변(`stopReason: "stop"`) | `assistant(text: "테스트를 추가했고 모두 통과했습니다.")` | `calls.length === 0` → 종료 |

놀라울 만큼 간결하지만, **이 60줄을 실무에 투입하면 1시간도 못 버티고 네 군데에서 깨집니다**. 하나씩 깨뜨려 보면서 Pi `v1.11.0`의 해법을 확인합시다.

---

## Step 3 · 장애 A: 실행 중 방향 전환(Steering)과 병렬 도구 배치

### 개입 불가와 직렬 실행 병목

Turn 2의 `bash("pnpm test")`가 돌아가는 와중에 사용자가 “잠깐, 배포는 건너뛰고 lint만 돌려줘”라고 개입하려 해도, 60줄 `Mini-Pi`에는 중간 지시를 받을 큐가 없습니다. 결국 **`Ctrl-C`로 프로세스를 강제 종료하고 대화 문맥을 날리는 수**밖에 없습니다. 또한 `read` 3개를 `for` 루프로 직렬 실행하면 지연 시간이 3배로 늘어납니다.

### Pi `v1.11.0`의 해법: `runLoop` 중첩 이중 큐와 병렬 배치

`packages/agent/src/agent-loop.ts`의 **`runLoop`**은 무상태 루프를 **내부 루프 + 외부 루프의 이중 구조**로 나눕니다.

- **Steering 큐 (`getSteeringMessages`)**: 도구 실행 사이와 내부 루프 끝에서 즉시 비워집니다. 사용자가 방향을 틀면 남은 불필요한 도구를 건너뛰고 새 지시를 바로 모델에 전달합니다.
- **Follow-up 큐 (`getFollowUpMessages`)**: 모델이 도구 호출을 마치고 내부 루프를 빠져나오기 직전에만 비워집니다. “지금 작업 끝나면 이어서 이것도 해줘”를 깔끔하게 예약할 수 있습니다.
- **`agent_end (willRetry)` vs 단발성 `agent_settled`**: 일시적 오류나 컨텍스트 압축 재시도 중에는 `agent_end`가 `{ willRetry: true }`로 발행되고, 모든 재시도와 Follow-up이 완전히 끝났을 때만 **`agent_settled`**가 정확히 한 번 발행됩니다.
- **병렬 도구 배치**: 기본 `toolExecution: "parallel"` 모드에서는 **직렬 사전 검증 → 병렬 `execute()` → 원래 소스 순서대로 재정렬**을 수행해 성능과 결정론적 결과 순서를 동시에 확보합니다.

아래 인터랙티브 랩에서 Steering 개입과 Follow-up 예약이 내부·외부 루프 어느 시점에 소비되는지 직접 실험해 보세요.

<LiveLab id="3.1" />

---

## Step 4 · 장애 B: 장시간 세션의 컨텍스트 초과와 모델 전환 프로토콜 충돌

### 컨텍스트 오버플로와 프로바이더 전환 충돌

1. **80턴의 HTTP 400 오버플로**: 모든 `toolResult`를 메모리 배열에 무제한 쌓으면 40~80턴 무렵 `contextWindow`를 초과해 세션이 즉시 중단됩니다.
2. **배열은 분기할 수 없음**: 다른 구현을 시험했다가 이전 시점으로 되돌리고 싶어도 단일 배열로는 이력을 보존할 수 없습니다.
3. **모델 교체 시 스키마 거부**: 전반부를 Claude(확장 사고 `thinking` 블록 포함)로 진행하고 후반부에 OpenAI나 Gemini로 전환하면, 타사 `thinking` 블록과 중단으로 짝을 잃은 고아 `toolCall`이 상대 API 검증에 걸려 오류가 발생합니다.

### Pi `v1.11.0`의 해법: JSONL 트리, 안전한 Compaction, `transformMessages()` (`v1.3+`)

- **추가 전용 JSONL 트리 (`packages/coding-agent/src/core/session-manager.ts`)**: 각 줄이 `id`와 `parentId`를 가져 원본을 훼손하지 않고 어느 지점에서든 분기·재개할 수 있습니다.
- **경계를 지키는 Compaction**: 오래된 대화를 요약할 때 **`assistant(toolCall)`과 대응 `toolResult` 사이는 절대 자르지 않도록** 경계를 보정해 짝이 깨진 400 오류를 차단합니다.
- **2패스 `transformMessages()` (`packages/ai/src/api/transform-messages.ts:128-132`)**:
  - **1패스**: 메시지 정규화와 모델 간 호환성 변환을 수행합니다. **`v1.3.0` 이후의 중요한 변경점**으로, 다른 모델에서 생성된 `thinking` 블록은 일반 텍스트로 강등하지 않고 **깔끔하게 폐기(drop)**합니다.
  - **2패스**: 대응 `toolResult`가 사라진 고아 `toolCall`에 합성 오류 `toolResult`를 보충해 어떤 프로바이더로 넘겨도 프로토콜 불변식을 유지합니다.

아래 랩에서 프로바이더 전환 시 2패스 변환과 고아 복구 과정을 직접 확인해 보세요.

<LiveLab id="2.5" />

---

## Step 5 · 장애 C: 엄격한 CSP의 스키마 실패, MCP 프롬프트 비대화, `eval` 금지 환경

### 검증기 실패와 프롬프트 비대화

1. **런타임 검증기 실행 불가**: 기존 Ajv / TypeBox 검증은 `eval` / `new Function`에 의존해 엄격한 CSP나 Cloudflare Workers(`--disallow-code-generation-from-strings`)에서 동작하지 않습니다.
2. **MCP 도구 60개가 컨텍스트를 잠식**: 여러 MCP 서버를 붙이면 첫 턴부터 수만 토큰이 도구 스키마 설명으로 소모됩니다.
3. **중간 산출물의 LLM 왕복**: 파일 10개를 읽어 패턴만 추출하려 해도 전체 원문이 모델 컨텍스트를 오염시킵니다.

### Pi `v1.11.0`의 해법: `pi-schema`, 무상태 MCP `2026-07-28`, Codemode `api()`

| 문제 | Pi `v1.11.0` 핵심 메커니즘 | 소스 위치 및 실측치 |
| --- | --- | --- |
| **`eval` 없는 고속 스키마 검증** | **`@earendil-works/pi-schema`(`v1.5+`)**: 런타임 의존성 0, **완전 `eval`-free** 순수 클로저 컴파일러. 깨진 `$ref`가 섞인 외부 MCP 스키마도 `unresolvedRefs: "reject"`로 안전 격리. 기존 확장은 `virtual-modules.ts`가 TypeBox 호환 브리지를 제공 | `packages/schema/src/compiler.ts` (8.5 KB gzip, `read` 검증 **`31 ns`**, 테스트 스위트 2,222/2,223 통과) |
| **MCP 지연 연결과 무상태화** | **무상태 MCP `2026-07-28`**: `initialize` 실패 시 `server/discover` 자동 폴백, `pi-env` 위에서 원격 stdio MCP를 돌리는 `PipeTransport`, 시작을 막지 않는 `pi.registerPendingNamespace()`(`v1.10+`) | `packages/mcp/src/`, `packages/coding-agent/src/` |
| **도구 설명 압축과 스크립트 실행** | **Codemode `api()` & `inlineBudget = 0`**: 모델이 짧은 JS를 작성해 QuickJS WASI 샌드박스 안에서 `await tools.X(...)`를 직접 호출. `api()` 탐색 진입점으로 프롬프트 점유량을 약 **1/3**로 축소하며, 모델이 지연 도구를 잘못 직접 호출하면 `ToolDefinition.directCallError()`가 올바른 호출 방식을 안내 | `packages/codemode/src/discovery.ts` (`/portable`, `/cloudflare`, 결정론적 `sandbox.start()`) |

호스트 부수효과 경계와 QuickJS 프라이빗 컨텍스트 분리는 아래 랩에서 바로 조작해 볼 수 있습니다.

<LiveLab id="6.4" />

---

## Step 6 · 장애 D: 위험한 `bash` 격리 (Gondolin `0.14.0`), 고속 TUI, 텔레메트리

마지막으로 에이전트에 `bash`를 안전하게 맡기기 위한 세 가지 운영 계층을 정리합니다.

- **Gondolin `0.14.0` 마이크로 VM과 4단계 격리 매트릭스 (`packages/coding-agent/docs/containerization.md`)**: OS별로 취약했던 구 호스트 OS 샌드박스(`examples/extensions/sandbox/`)는 `v1.5.0`에서 제거되고, 공식 격리는 **1) 네이티브 Docker**, **2) Docker Sandboxes(`sbx secret set` 기반 호스트 프록시 키 주입)**, **3) NVIDIA OpenShell**, **4) Gondolin `0.14.0` QEMU Linux Micro-VM 확장**(`examples/extensions/gondolin/`)으로 정리되었습니다. Gondolin은 `read`/`write`/`edit`/`bash`/`grep`/`find`/`ls` 7개 내장 도구와 `!` 셸을 VM 내부 `/workspace`로 위임하지만, **호스트 환경 변수와 서드파티 확장 도구는 호스트에 남는다**는 경계를 명시합니다. API 키 유출 방지가 위협 모델이라면 Docker Sandboxes나 Pi Roam Secrets Vault를 선택해야 합니다.
- **고속 `pi-tui` (`packages/tui/src/`)**: `Component.render()`가 캐시 가능한 `readonly string[]`을 반환하며, 적응형 프레임 스로틀링(`[16ms, 100ms]`), `Editor` 증분 레이아웃(1,000줄 커서 이동 `365 ms → 0.5 ms`), 호스트 터미널 연동 프로토콜 **OSC 7501**(상태 보고)과 **OSC 7577**(복구 토큰)을 제공합니다.
- **실제 프로듀서 기반 `pi-telemetry` (`packages/telemetry/src/`)**: `AI_TELEMETRY_SCHEMA`, Span Links, `TelemetryStore`, `/render`를 제공하며, `v1.7.0`에서 설치 텔레메트리(`PI_TELEMETRY`)는 완전히 제거되었습니다.

---

## 여기서 마주하는 다음 벽: `deploy()` 도중에 `SIGKILL`이 떨어지면?

여기까지의 Pi Agent는 **단일 프로세스가 살아 있는 동안에는 완벽**합니다. 그러나 `bash("deploy")`가 10단계 중 **6단계**까지 진행된 순간 노트북 전원이 꺼지거나 `kill -9`(`SIGKILL`)이 날아오면 어떻게 될까요?

JSONL 파일에는 `assistant(toolCall: deploy)` 한 줄만 남아 있습니다. 이미 출력된 6줄 로그와 확장 메모리 상태는 전부 증발했고, 재시작 후에는 “배포가 이미 프로덕션에 적용되었는가?”를 누구도 알 수 없습니다.

이 한계를 정면으로 해결하는 것이 두 번째 책 **Pi Durable**입니다.

- 다음 단계 → [Pi Durable · Lesson 0: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기](/ko/pi-durable/zero-to-hero)
- 이 책의 로드맵으로 → [Pi Agent 홈](/ko/pi-agent/)
- 전 8장 상세 레퍼런스 (중국어 간체 완역판) → [`/zh-CN/pi-agent/`](/zh-CN/pi-agent/)

> **Sources:** `packages/ai/src/api/stream.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/agent/src/agent-loop.ts`, `packages/coding-agent/src/core/agent-session.ts`, `packages/coding-agent/docs/containerization.md`, `packages/schema/src/compiler.ts`, `packages/codemode/src/discovery.ts`, `packages/mcp/src/`, `packages/tui/src/`
