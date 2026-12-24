---
title: "Pi Agent · 한국어 완역판"
outline: false
---

<div class="section-kicker">PI TECHNICAL SERIES · BOOK 01 · v1.11.0</div>

# Pi Agent: Zero to Hero

<div class="book-lede">15줄 스트리밍 호출에서 60줄 도구 루프, 그리고 분기·압축·eval 없는 스키마 검증·마이크로 VM 격리까지 — 단일 프로세스 코딩 에이전트를 제1원리부터 구축합니다.</div>

**Pi Monorepo `v1.11.0`**(커밋 `a6f957f279`) 실제 소스에 100% 맞춰져 있습니다. 모든 챕터는 **Zero-to-Hero 흐름**을 따릅니다:

1. **Watch It Break** — 실제 코딩 프롬프트(`"Add tests to src/utils.ts and deploy"`)에서 단순 구현이 무너지는 지점을 확인합니다.
2. **The Minimal Fix from Source** — 문제를 해결하는 `packages/*`의 정확한 자료구조, 상수, 소스 경로를 추적합니다.
3. **Interactive Lab** — 브라우저의 `<LiveLab>`과 `<ManualFigure>`로 핵심 불변식을 직접 조작합니다.
4. **Try Breaking This** — 다음 계층으로 넘어가기 전에 경계 조건을 실험합니다.

::: takeaway 핵심 불변식
Pi Agent의 모든 계층은 앞선 단순 구현이 운영 환경에서 깨졌기 때문에 등장한 최소 해법입니다. `toolUse`에는 루프가, 실행 중 개입에는 Steering/Follow-up 큐가, 80턴 대화에는 안전한 압축 분할 지점이, 프로바이더 전환에는 2패스 `transformMessages()`가, 엄격한 CSP 환경에는 `eval` 없는 `pi-schema`가 필요합니다.
:::

## Zero-to-Hero 학습 로드맵 (전 8장 + 11개 인터랙티브 랩)

| 레슨 | 주제 | 해결하는 운영 장애 | 인터랙티브 랩 |
| --- | --- | --- | --- |
| [Lesson 0: Zero to Hero](/ko/pi-agent/zero-to-hero) | 60줄 Mini-Pi 바닥부터 만들기 | 단발 `stream()`의 `toolUse` 정지, 단순 `while` 루프의 개입·초과·모델 전환 붕괴 | `LAB 3.1`, `2.5`, `6.4` |
| [Ch 01 · 아키텍처와 모노레포](/ko/pi-agent/ch01/monorepo) | 12개 패키지 모노레포 `v1.11.0`과 수명 주기 | 265,427줄 코드를 4개 의존 계층으로 정리하고 입력부터 `agent_settled`까지 추적 | — |
| [Ch 02.1 · 스트리밍과 Wire API](/ko/pi-agent/ch02/streaming-and-wire-apis) | 11 채팅 API, `O(n)` JSON 파싱 및 핸드오프 | `O(n²)` 부분 JSON 정체, 타 모델 `thinking` 블록, 고아 `toolCall` ID | `LAB 2.3`, `LAB 2.5` |
| [Ch 02.2 · 인증, 비용, 재시도 및 카탈로그](/ko/pi-agent/ch02/auth-cost-retries) | 계단식 과금, 10개 OAuth 플로우 및 오버플로 판정 | Bedrock 스로틀링을 오버플로로 오인한 압축 사고, 200K 가격 절벽, 무음 절단 | `PiOverflowCostLab` |
| [Ch 03 · `runLoop`, 큐 및 병렬 도구](/ko/pi-agent/ch03/agent-loop) | 중첩 루프, 병렬 배치 및 `agent_settled` | 배치 중간 중단으로 인한 고아 `toolCall`, 재시도 완료 전 조기 완료 신호 | `LAB 3.1`, `3.2`, `3.7`, `3.8` |
| [Ch 04 · 코딩 에이전트 코어](/ko/pi-agent/ch04/coding-agent-core) | 10절 프롬프트, 8개 도구, JSONL 트리 및 압축 | 캐시를 깨뜨리는 프롬프트 수정, 퍼지 중복 덮어쓰기, `toolResult` 위 압축 분할 | `FIG 4.1`, `4.3`, `4.6`, `4.8` |
| [Ch 05 · 설정, 신뢰, 확장 및 실행 모드](/ko/pi-agent/ch05/config-trust-extensions) | 5 스키마, 6단계 신뢰, 35 확장 API, 33 RPC | 비신뢰 저장소의 `.pi/` 탈취, fail-open 보안 훅, 비대화형 UI 멈춤 | `LAB 5.6`, `LAB 5.9` |
| [Ch 06 · MCP `2026-07-28`, Codemode 및 TUI](/ko/pi-agent/ch06/mcp-codemode-tui) | 무상태 MCP, QuickJS `api()` 및 `pi-tui` | 50개 MCP 스키마의 컨텍스트 점유, 느린 터미널 재렌더, SSH 경유 MCP 배관 | `LAB 6.4`, `LAB 6.6` |
| [Ch 07 · 보안, 텔레메트리 및 평가](/ko/pi-agent/ch07/security-telemetry) | 로컬 신뢰 경계, `pi-telemetry` 및 9개 평가 | 불투명한 지연 원인, 문서와 코드의 괴리, 설치 텔레메트리 제거 | — |
| [Ch 08 · `pi-schema`와 Gondolin 격리](/ko/pi-agent/ch08/v111-pi-schema-gondolin) | 무 `eval` 컴파일러와 4가지 격리 패턴 | CSP / `--disallow-code-generation` 크래시, 프롬프트 주입의 호스트 키 탈취 | — |

## 여기서 시작하기

- **처음이라면**: [Lesson 0: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0](/ko/pi-agent/zero-to-hero)부터 시작하세요.
- **크래시 내구성(`SIGKILL`)으로 넘어가기**: 2권 [Pi Durable](/ko/pi-durable/)로 이동하세요.
- **다중 프로세스 개인용 OS로 넘어가기**: 3권 [Pi Roam](/ko/pi-roam/)으로 이동하세요.

> **출처**: `packages/ai/`, `packages/agent/`, `packages/coding-agent/`, `packages/schema/`, `packages/mcp/`, `packages/codemode/`, `packages/tui/`, `packages/telemetry/`, `packages/evals/` (`v1.11.0` / `a6f957f279`). [변경 이력](/ko/changelog) · [기여 가이드](/ko/contributing)
