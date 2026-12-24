---
title: "Ch 02.2 · 인증, 계단식 비용, 재시도 및 카탈로그"
---

<div class="section-kicker">PI AGENT · CH 02.2 · AUTH, COST & RETRIES</div>

# Ch 02.2: 인증, 계단식 비용, 재시도 및 카탈로그

## Watch It Break: 속도 제한이 압축을 유발하는 순간

에이전트가 Amazon Bedrock 위에서 실행되다가 일시적인 버스트 제한에 걸렸다고 가정해 봅시다. Bedrock은 다음과 같이 응답합니다.

```text
ThrottlingException: Too many tokens, please wait before trying again.
```

단순하게 구현한 에이전트에서 어떤 일이 벌어지는지 살펴보세요.
1. 오버플로 정규식이 `/too many tokens/i`를 검사합니다 — **일치해 버립니다!**
2. 2초 기다렸다가 재시도하는 대신, 에이전트는 컨텍스트 윈도가 가득 찼다고 오판해 비용이 크고 손실이 발생하는 **자동 압축**(auto-compaction)을 실행합니다. 고작 429 스로틀링 때문에 대화 이력의 절반을 날려 버리는 셈입니다!
3. 설상가상으로 사용자가 모델의 200K 토큰 롱 컨텍스트 가격 절벽(요청 *전체*에 대해 입력과 출력 단가가 2배로 뛰는 구간)을 넘기면, 단순 `tokens * rate` 추정기는 실제 지출을 소리 없이 절반으로 과소 보고합니다.

Pi `v1.11.0`은 엄격한 장애 분류(`OVERFLOW_PATTERNS`보다 앞서 평가하는 `NON_OVERFLOW_PATTERNS`), 통합된 `retryProviderRequest()`, 계단식 `calculateCost()`, 그리고 명시적인 41개 환경 변수 키 + 10개 OAuth 자격 증명 해석 체인으로 이 문제들을 해결합니다.

---

## 자격 증명 해석: 41개 환경 변수 API 키 + 10개 OAuth 플로우

`@earendil-works/pi-ai`는 모듈 로드 시점에 Node 전역 객체에 결합하지 않고 자격 증명을 해석합니다(`packages/ai/src/env-api-keys.ts`의 가드된 동적 임포트 덕분에 브라우저 / Vite 빌드도 깔끔하게 유지됩니다).

### 1. 환경 변수 API 키 탐색 (`findEnvKeys` / `getEnvApiKey`)
`packages/ai/src/env-api-keys.ts`는 내장 프로바이더를 **41개 환경 변수 API 키**에 매핑합니다(`QWEN_TOKEN_PLAN_TEAM_API_KEY` → `QWEN_TOKEN_PLAN_API_KEY` 같은 플랜별 폴백, `XIAOMI_TOKEN_PLAN_{CN,AMS,SGP}_API_KEY`, `ANTHROPIC_AUTH_TOKEN` / `ANTHROPIC_OAUTH_TOKEN` / `ANTHROPIC_API_KEY`는 물론 Vertex ADC와 Bedrock AWS 프로필 / IAM / 베어러 토큰 같은 주변 자격 증명 감지까지 포함합니다).

::: footgun
`ANTHROPIC_AUTH_TOKEN`은 환경 변수 탐색(`findEnvKeys("anthropic")`)에는 포함되지만, **`getEnvApiKey("anthropic")`는 이를 의도적으로 건너뜁니다**. Anthropic은 `ANTHROPIC_AUTH_TOKEN`을 `x-api-key`가 아니라 `Authorization: Bearer` 헤더로 전송할 것을 요구하기 때문입니다.
:::

### 2. 10개 내장 OAuth 플로우 (`google-ai-ultra` DPoP 포함)
모든 OAuth 프로바이더는 `packages/ai/src/providers/*.ts`의 `lazyOAuth()`를 통해 지연 로드됩니다.

| # | 프로바이더 | OAuth 모드 / 특이사항 (`v1.11.0`) |
| --- | --- | --- |
| 1 | `anthropic` | OAuth 로그인 + 리프레시 토큰 플로우 |
| 2 | `openai` | OpenAI 계정 OAuth |
| 3 | `openai-codex` | ChatGPT / Codex 구독 OAuth |
| 4 | `github-copilot` | 디바이스 코드 기반 구독 OAuth (`isSubscription: true`) |
| 5 | `google-ai-ultra` | **신규 (`v1.9.0`–`v1.11.0`)** — **DPoP (Demonstrating Proof-of-Possession)** 암호화 키 바인딩을 사용하는 OAuth; `@earendil-works/pi-ai/providers/google-ai-ultra`를 통해 옵트인 |
| 6 | `openrouter` | PKCE OAuth 키 교환 |
| 7 | `radius` | Radius 게이트웨이 OAuth (`loadRadiusOAuth`) |
| 8 | `xai` | xAI OAuth 플로우 |
| 9 | `kimi-coding` | Kimi For Coding OAuth 플로우 |
| 10 | `meta` | Meta OAuth 플로우 |

---

## 계단식 비용 산정: `calculateCost()`, `imageOutput` 및 `totalFromProvider`

`calculateCost(model, usage)`(`packages/ai/src/models.ts`)는 다섯 개 토큰 버킷에 걸쳐 턴별 USD 비용을 계산합니다.

<<< @/snippets/pi-agent/calculate-cost.ts

정확한 과금 집계를 위해 `v1.11.0`의 두 가지 세부 동작이 결정적으로 중요합니다.
1. **롱 컨텍스트 가격 구간 (`ModelCostTier`)**: `totalInput = usage.input + usage.cacheRead + usage.cacheWrite`가 모델의 구간 임계값(예: `> 200,000` 토큰)을 넘으면, `calculateCost`는 기본 단가 대신 해당 구간의 단가로 전환합니다.
2. **프로바이더 보고 청구액 우선 (`totalFromProvider: true`)**: OpenRouter나 `pi-messages` 같은 게이트웨이는 동적 라우팅 할인이나 `Usage.imageOutput` 기반 이미지 토큰 추가 요금이 반영된 정확한 달러 청구액을 반환합니다. 이 값이 있으면 Pi는 `usage.cost.totalFromProvider = true`로 표시하고 카탈로그 추정치로 덮어쓰지 않은 채 게이트웨이의 정확한 `total`을 그대로 보존합니다.

---

## 재시도와 28개 패턴 기반 컨텍스트 오버플로 분류

### 1. 요청 단위 재시도 (`retryProviderRequest`)
`packages/ai/src/utils/provider-retry.ts`와 `packages/ai/src/utils/retry.ts`는 모든 프로바이더 호출을 감쌉니다.
- HTTP `Retry-After` / `retry-after-ms` 헤더와 지터가 포함된 지수 백오프를 준수합니다.
- 일시적 HTTP 상태 코드(`408`, `429`, `500`, `502`, `503`, `504`, `529`)와 네트워크 끊김을 재시도하며, `v1.11.0`에서는 **`^throttling error:`**(`packages/ai/src/utils/retry.ts:57`)를 명시적으로 일치시켜 AWS Bedrock의 사람이 읽기 쉬운 형식 `ThrottlingException`(`"Throttling error: ..."`)에서도 턴을 중단하지 않고 깔끔하게 재시도합니다.
- 재시도를 포함한 *모든* 시도마다 `onResponse`를 호출하므로 관측성 훅이 실제 재시도 워터폴 전체를 확인할 수 있습니다.

### 2. 세 가지 유형의 컨텍스트 오버플로 감지 (`isContextOverflow`)
`packages/ai/src/utils/overflow.ts`는 어시스턴트 응답 실패 시 일반 오류나 재시도 대신 **자동 압축**(auto-compaction)을 실행해야 하는지 판별합니다.

1. **제외 게이트 최우선 평가 (`NON_OVERFLOW_PATTERNS`)**: `/^(Throttling error|Service unavailable):/i`, `/rate limit/i`, `/too many requests/i`를 검사합니다. 하나라도 일치하면 **즉시 `false`를 반환**해 Bedrock의 `"Throttling error: Too many tokens..."`가 압축을 오작동시키는 일을 원천 차단합니다!
2. **28개 `OVERFLOW_PATTERNS` + Cerebras 본문 없는 400/413**: Anthropic(`prompt is too long`, `request_too_large`), OpenAI(`exceeds the context window`), Bedrock(`input is too long for requested model`), Google, xAI, Groq, OpenRouter, Together, GitHub Copilot, llama.cpp, LM Studio, MiniMax, Kimi, DS4, Mistral, z.ai, Ollama, DashScope/Qwen, OpenCode Go(`decoded body exceeds N bytes`) 및 원시 HTTP `413` 전반의 토큰 윈도·바이트 크기 제한을 포괄합니다.
3. **무음(Silent) 및 길이 종료(Length-Stop) 오버플로**:
   - **무음 오버플로 (z.ai 스타일)**: `stopReason === "stop"`인데도 `usage.input + usage.cacheRead > contextWindow`인 경우.
   - **길이 종료 오버플로 (Xiaomi MiMo 스타일)**: `stopReason === "length"`, `usage.output === 0`, 그리고 `usage.input + usage.cacheRead >= contextWindow * 0.99`인 경우.
   - 여기에 더해 응답이 호출자가 의도한 출력 예산에 못 미친 채 `length`로 끝났을 때 제한된 압축 후 재시도를 판단하는 `isRecoverableLength(message, desiredMaxOutput)`도 제공합니다.

---

## 모델 카탈로그 (`packages/ai/catalog/`)

정적 프로바이더 메타데이터는 **`packages/ai/catalog/`** 아래에 보관되며, 프로바이더별 타입 안전 `*.models.ts` 모듈로 컴파일됩니다(`model-data-generated-at.ts`로 생성 시각 기록). 각 항목은 `id`, `api`, `provider`, `contextWindow`, `maxTokens`, `input` 모달리티(`"text" | "image"`), `reasoning` / `thinkingLevels`, 계단식 `cost`, `promptCache` 지원, 프로바이더 `compat` 재정의를 선언하여, 부팅 시 원격 탐색 엔드포인트에 요청하지 않고도 빠른 런타임 시작 속도를 유지합니다.

::: takeaway 핵심 불변식
장애 분류는 항상 엄격한 순서로 실행됩니다. **인증 / 4xx 치명적 오류** vs. **비오버플로 스로틀링(`NON_OVERFLOW_PATTERNS` → 재시도)** vs. **컨텍스트 오버플로(`OVERFLOW_PATTERNS` / 무음 / 출력 길이 0 → 압축 후 재시도)**. 2단계와 3단계를 뒤바꾸면 일시적인 429 오류만으로 대화 이력이 파괴됩니다.
:::

---

## 인터랙티브 랩: 장애 분류와 계단식 가격 절벽

바로 아래로 스크롤해 **`PiOverflowCostLab`**(이 챕터에 자동 마운트됨)을 직접 조작해 보세요. Bedrock의 `"Throttling error: Too many tokens"`를 `NON_OVERFLOW_PATTERNS`에 통과시켜 검증하고, Xiaomi MiMo의 출력 길이 0 오버플로를 유발하며, 입력 토큰 수를 200K 계단식 가격 절벽 너머로 드래그해 볼 수 있습니다!

## Try Breaking This: 직접 깨뜨려 보기

1. **Bedrock 함정 테스트**: 아래 랩에 `"Throttling error: Too many tokens, please wait"`를 입력하고 `NON_OVERFLOW_PATTERNS`가 *있을 때*와 *없을 때* 어떤 차이가 생기는지 비교해 보세요.
2. **무음 오버플로 검증**: `stopReason: "stop"`, `input: 180_000`, `cacheRead: 30_000`, `contextWindow: 200_000`인 응답을 전달해 보세요. `isContextOverflow`는 왜 `input`만이 아니라 `input + cacheRead`를 검사할까요?
3. **OpenRouter 이미지 과금**: `usage.cost.totalFromProvider === true`일 때, 하위 대시보드가 그 위에 `calculateCost()`를 다시 실행하면 *절대 안 되는* 이유는 무엇일까요?

**다음 장**: [Ch 03 · `runLoop`, 큐, 병렬 도구 및 `agent_settled` →](/ko/pi-agent/ch03/agent-loop)

> **출처**: `packages/ai/src/env-api-keys.ts`, `packages/ai/src/models.ts`, `packages/ai/src/utils/overflow.ts`, `packages/ai/src/utils/provider-retry.ts`, `packages/ai/src/utils/retry.ts`, `packages/ai/catalog/`.
