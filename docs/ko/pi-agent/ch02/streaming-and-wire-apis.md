---
title: "Ch 02.1 · 프로바이더, O(n) 스트리밍 및 크로스 프로바이더 핸드오프"
---

<div class="section-kicker">PI AGENT · CH 02.1 · PI-AI WIRE LAYER</div>

# Ch 02.1: 프로바이더, `O(n)` 스트리밍 및 크로스 프로바이더 핸드오프

## 직접 깨지는 모습 보기: 코딩 에이전트를 무너뜨리는 3가지 와이어 계층 버그

[Lesson 0](/ko/pi-agent/zero-to-hero)의 Mini-Pi를 여러 프로바이더에 걸친 실제 저장소에서 돌려 보세요. 한 시간도 지나지 않아 세 가지 고약한 버그에 부딪히게 됩니다.

1. **`O(n²)` 부분 JSON 파싱 절벽**: 모델이 150 KB 파일에 대해 `write`를 호출합니다. 100바이트 SSE `toolcall_delta`가 도착할 때마다 인자를 실시간으로 표시하려고 바이트 0부터 전체 문자열에 `JSON.parse()`를 다시 돌립니다. 평균 75 KB 문자열을 1,500개 청크마다 재파싱하면 110 MB가 넘는 파서 작업이 발생해 CPU 코어 하나를 몇 초 동안 점유해 버립니다.
2. **모델 간 `thinking` 오염**: Turn 1을 Claude Opus(서명된 `thinking` 블록 출력)로 실행한 뒤, Turn 2에서 GPT-5나 Gemini로 전환합니다. Claude의 `thinkingSignature`를 그대로 전달하면 새 프로바이더가 요청을 거부하고, 반대로 사고 텍스트를 일반 어시스턴트 문장으로 강등하면(예전 Pi `v1.0.4`가 그랬듯이) 새 모델은 내부 메모용 추론을 사용자에게 보이는 공식 답변의 일부로 오인합니다.
3. **고아 `toolCall`과 과도하게 긴 ID**: OpenAI Responses는 `|`가 포함된 450자 길이의 도구 호출 ID를 내보냅니다. 반면 Anthropic은 `^[a-zA-Z0-9_-]+$`(최대 64자)를 요구합니다. 설상가상으로 도구 배치가 중단되거나 `toolCall`과 `toolResult` 사이에 대화 도중의 `SystemMessage`가 끼어들면, 엄격한 프로바이더는 요청 전체를 거부합니다.

`@earendil-works/pi-ai`(`28,609` LOC)는 이 세 가지 문제를 모두 하나의 정규화된 스트리밍 프로토콜 뒤에서 해결합니다.

---

## 11개 채팅 Wire API (및 3개 이미지, 5개 분류기 API)

Pi는 **Wire API**(HTTP/WebSocket 위에서 바이트가 오가는 방식)와 **Provider**(기본 URL, 인증, 모델 카탈로그, 호환성 특이 사항)를 분리합니다. 44개 내장 프로바이더(`KnownProvider`)는 단 **11개의 채팅 Wire API**(`packages/ai/src/types.ts`의 `KnownApi`)로 다중화됩니다.

| Wire API (`KnownApi`) | 전송 방식 및 `v1.11.0` 주요 기능 |
| --- | --- |
| `anthropic-messages` | 공용 SSE 파서. `sessionId`가 설정되면 **Anthropic Message Threads**(`message-threads-2026-08-12` Beta)가 자동 활성화되어 증분 메시지만 전송하며, 스레드 리소스는 `@earendil-works/pi-ai/session-resources`로 해제 |
| `openai-responses` | 상태 유지/비상태 Responses API. 암호화된 추론 리플레이 지원. 프롬프트 캐시를 깨지 않고 GPT-6 `configuration_update`로 추론 강도(reasoning effort) 조정 가능 |
| `openai-codex-responses` | SSE + 영구 WebSocket(`Transport: "sse" \| "websocket" \| "websocket-cached" \| "auto"`). 세션 소켓 최대 수명은 **`SESSION_WEBSOCKET_MAX_AGE_MS = 45 * 60 * 1000` (45분)** |
| `azure-openai-responses` | Responses 와이어 형식을 통한 Azure 배포 라우팅 |
| `openai-completions` | 가장 넓은 호환성 계층(DeepSeek, Groq, xAI, OpenRouter, vLLM, Ollama, Qwen, Xiaomi 등을 위한 `OpenAICompletionsCompat` 플래그) |
| `google-generative-ai` | Gemini Developer API(동일 모델에서의 `thoughtSignature` 리플레이 지원) |
| `google-vertex` | Vertex AI(API 키 또는 `GOOGLE_APPLICATION_CREDENTIALS` / `gcloud` 기본 경로를 통한 ADC) |
| `google-interactions` | **신규 (`v1.9.0`–`v1.11.0`)** — Google Interactions API. `google-ai-ultra`(OAuth DPoP 증명을 포함하는 명시적 옵트인 임포트 `@earendil-works/pi-ai/providers/google-ai-ultra`)와 함께 동작 |
| `bedrock-converse-stream` | AWS Bedrock 바이너리 이벤트 스트림. `ThrottlingException`을 `"Throttling error: ..."`로 포맷하며, `^throttling error:`(`packages/ai/src/utils/retry.ts`)를 통해 **이제 재시도 가능**하고 오버플로 감지에서도 제외됨 |
| `mistral-conversations` | Mistral Conversations용 공용 SSE 파서 |
| `pi-messages` | 네이티브 서버 측 비용 귀속을 지원하는 Radius / Pi 게이트웨이 와이어 프로토콜 |

채팅 API와 함께 `v1.11.0`은 **3개 이미지 API**(`openrouter-chat-images`, `openrouter-images`, `pi-image`)와 **5개 분류기/판단 API**(`typesafe-system-one`, `cloudflare-workers-ai-system-one`, `llama-cpp-classify`, `openai-decisions`, `pi-decision`)를 표준화했으며, 프로바이더의 정확한 사용량이 도착하기 전 빠른 토큰 추정에 쓰이는 공용 상수 **`CHARS_PER_TOKEN = 3.5`**(`packages/ai/src/utils/estimate.ts`)를 제공합니다.

---

## `O(n)` 점진적 스트리밍과 공유 `partial` 참조

`v1.5.0`–`v1.6.1`에서 `pi-ai`는 전체 버퍼를 반복 파싱하는 JSON 처리를 **`StreamingJsonParser`**와 **`ToolCallArgumentsStream`**으로 교체하고, Anthropic, OpenAI Codex, Mistral, `pi-messages`를 단일 SSE 파서로 통합했습니다.

- 도착하는 각 청크는 스트림 전체에 걸쳐 **엄격하게 `O(n)` 총 시간**으로 점진적 상태 머신을 전진시키며, 이전 바이트를 다시 훑지 않고 부분 문자열과 객체를 제자리에서 복구합니다.
- 모든 `AssistantMessageEvent`(`start`, `text_start/delta/end`, `thinking_start/delta/end`, `toolcall_start/delta/end`, `done`, `error`)는 `partial: AssistantMessage`를 담고 있으며, 이는 스트림 전체에서 **계속 변경되는 단일 참조**입니다. 이전 프레임의 스냅샷을 보관하려는 소비자는 포인터를 저장하지 말고 반드시 `partial`을 복제해야 합니다.
- **비동기 인증과 재시도 시 `onResponse` 호출**: 인증은 스트림 초기화 내부에서 비동기로 해결되므로 `stream()` 생성을 차단하지 않고 OAuth 갱신과 DPoP 서명을 수행할 수 있습니다. 또한 **`onResponse` 훅이 재시도 요청에서도 발동**하도록 바뀌어, 텔레메트리와 헤더 검사기가 마지막 응답만이 아니라 실제 발생한 모든 HTTP 응답을 확인할 수 있습니다.

### 인터랙티브 랩: 스트리밍 이벤트 문법, 비동기 인증 및 공유 `partial` (`LAB 2.3`)

통합 이벤트 문법을 단계별로 따라가며 비동기 인증 해결 과정을 관찰하고, 공유 `partial` 객체의 변경이 단순 구독자와 복제 구독자에 어떤 차이를 만드는지 직접 확인해 보세요.

<LiveLab id="2.3" />

---

## 크로스 프로바이더 핸드오프: 2패스 `transformMessages()`

대화 도중 모델이나 프로바이더를 전환하거나 중단된 도구 배치 이후 다시 재생할 때마다, 모든 프로바이더 어댑터는 **`transformMessages(messages, model, normalizeToolCallId)`**(`packages/ai/src/api/transform-messages.ts`)를 실행합니다.

### 1패스: 콘텐츠 정규화 및 외부 `thinking` 폐기 (`v1.3+`)

먼저 `model.input`에 `"image"`가 없으면 `downgradeUnsupportedImages()`가 이미지 블록을 명시적인 텍스트 자리 표시자(`(image omitted: model does not support images)` / `(tool image omitted: model does not support images)`)로 치환합니다. (Anthropic 및 Bedrock 위의 Claude에서는 `splitErrorToolResultImages()`가 `isError: true`인 도구 결과 안의 이미지를 캡션이 붙은 후속 블록으로 분리해 API 거부를 방지합니다.)

이어서 1패스는 `isSameModel = (msg.provider === model.provider && msg.api === model.api && msg.model === model.id)`를 검사합니다.

| 콘텐츠 블록 | 동일 모델 (`isSameModel === true`) | 다른 모델 (`isSameModel === false`) |
| --- | --- | --- |
| `thinking` | `redacted \|\| thinkingSignature`가 있거나(OpenAI 암호화 추론처럼 텍스트가 비어 있어도 유지), 텍스트가 비어 있지 않으면 유지 | **`v1.3.0`부터 폐기 (`return []`)** — 외부 서명은 무효이며, 내부 사고 메모를 보이는 텍스트로 강등하면 대상 모델을 오도하기 때문 |
| `text` | 그대로 유지(프로바이더 전용 서명 필드 보존) | 깔끔한 `{ type: "text", text }` 형태로 정리 |
| `toolCall` | 그대로 유지(`thoughtSignature` 보존) | `thoughtSignature` 삭제 후 `normalizeToolCallId`를 실행하고 `originalId → normalizedId`를 `toolCallIdMap`에 기록해 후속 `toolResult`가 정확히 재매핑되도록 처리 |

### 2패스: 고아 복구, 오류 제거 및 보류된 시스템 메시지

2패스는 변환된 배열을 순차적으로 훑으며 다음을 처리합니다.
1. **오류/중단된 어시스턴트 턴 건너뛰기**: `stopReason === "error" || stopReason === "aborted"`인 어시스턴트 메시지는 제거되어, 불완전한 추론이나 깨진 도구 호출이 다음 프로바이더 요청을 오염시키지 않게 합니다.
2. **배치 중간의 `system` 메시지는 고아로 보지 않고 보류**: 어시스턴트의 `toolCall`과 그에 대응하는 `toolResult`들 사이에 `SystemMessage`(예: 섹션 패치)가 끼어들면, 2패스는 이를 `heldSystemMessages`에 임시 저장했다가 도구 결과 *뒤에* 방출해 잘못된 고아 결과 생성을 막습니다.
3. **고아 `toolCall`에 합성 오류 결과 보충**: `pendingToolCalls`에 짝 맞는 `toolResult`가 아직 다 채워지지 않은 상태에서 다른 `assistant`나 `user` 메시지가 도착하거나 대화 기록이 끝나면, 2패스는 `{ role: "toolResult", isError: true, content: [{ type: "text", text: "No result provided" }] }`를 삽입합니다.

::: rule 핵심 불변식
`v1.3.0+`에서는 서로 다른 모델 간 `thinking` 블록을 **항상 폐기**하며 일반 텍스트로 변환하지 않습니다. 반면 동일 모델의 `thinking` 블록 중 `redacted: true`이거나 `thinkingSignature`가 있는 블록은 *`thinking` 텍스트가 비어 있더라도* 그대로 보존되므로, OpenAI의 암호화된 추론과 Anthropic의 검열된 사고(redacted thinking)가 안전하게 왕복할 수 있습니다.
:::

### 인터랙티브 랩: 2패스 크로스 프로바이더 `transformMessages()` (`LAB 2.5`)

대화 중간에 대상 모델을 바꾸고, 중단된 어시스턴트 턴이나 고아 `toolCall`을 주입해 1패스와 2패스의 결과를 나란히 비교해 보세요.

<LiveLab id="2.5" />

---

## 직접 깨뜨려 보기

1. **공유 `partial` 버그**: 스트림 도중 `ev.partial`을 그대로 `historyLog.push(ev.partial)` 배열에 넣고 스트림이 끝난 뒤 `historyLog[0]`을 살펴보세요. 왜 `historyLog[0]`에 첫 번째 토큰이 아니라 *완성된* 응답이 들어 있을까요?
2. **같은 프로바이더, 다른 모델**: Turn 1은 `anthropic/claude-opus-4-6`으로 실행하고 Turn 2에서 `anthropic/claude-sonnet-4-5`(프로바이더와 Wire API는 같지만 `model.id`가 다름)로 전환했다고 가정해 봅시다. `isSameModel`은 `true`와 `false` 중 무엇으로 평가되며, Turn 1의 `thinking` 블록은 어떻게 되나요?
3. **Anthropic Thread 누수**: 고유한 `sessionId`를 가진 단명 세션 50개를 생성하고 세션 리소스를 한 번도 해제하지 않으면 `@earendil-works/pi-ai/session-resources`에는 무엇이 쌓일까요? (그리고 Codex WebSocket의 수명을 45분으로 제한하는 장치는 무엇인가요?)

**다음 장**: [Ch 02.2 · 인증, 구간별 비용, 재시도 및 모델 카탈로그 →](/ko/pi-agent/ch02/auth-cost-retries)

> **출처**: `packages/ai/src/types.ts`, `packages/ai/src/api/transform-messages.ts`, `packages/ai/src/api/anthropic-messages.ts`, `packages/ai/src/api/openai-codex-responses.ts`, `packages/ai/src/utils/estimate.ts`, `packages/ai/src/utils/retry.ts`.
