---
title: 변경 이력
---

<div class="section-kicker">PI 기술 라이브러리 · 변경 이력</div>

# 변경 이력

모든 릴리스는 업스트림 **Pi Monorepo**의 정확한 버전 태그와 커밋 해시를 기준으로 챕터와 인터랙티브 랩을 대조 검증한 뒤 기록합니다.

## v0.4.0 — 2026-12-24 · Zero to Hero, 4개 언어 지원 및 Pi `v1.11.0` 소스 전면 동기화

- **4개 언어 사이트 및 README 구축**: 기본 언어를 **English (`/`)**로 전환하고 **중국어 간체 (`/zh-CN/`)**, **일본어 (`/ja/`)**, **한국어 (`/ko/`)**를 지원합니다. UI 크롬, 통합 검색, 핵심 용어 호버 카드, 4개 언어 README를 모두 현지화했습니다.
- **“Zero to Hero” 단계적 학습 축 도입**:
- **깔끔한 읽기 환경**: 구식 스캔 이미지 대조 및 라이트박스를 제거하고, 모든 출처·소스 인용을 기본 접힘 상태로 정리했습니다.
  - 홈 화면에 6단계 빌드-앤-브레이크 인터랙티브 랩 **`LAB Z.0`**을 추가하여 15줄 `stream()`에서 Pi Roam까지 아키텍처가 진화하는 필연성을 체험할 수 있게 했습니다.
  - **Pi Agent**, **Pi Durable**, **Pi Roam** 세 권 모두의 4개 언어 버전에 실습형 도입 장 **Lesson 0: Zero to Hero**를 신설했습니다.
- **`Pi 1.04` → `Pi Agent` 공식 개명**: 라우트(`/pi-agent/`, `/ko/pi-agent/` 등), 책 표지, 내비게이션, 검색 인덱스, E2E 테스트를 일괄 갱신했습니다.
- **Pi `v1.11.0`(커밋 `a6f957f279`) 소스 완전 정렬**:
  - **Pi Agent**: 12개 패키지 + `apps/` 구조, 11 채팅 / 3 이미지 / 5 분류기 API, 44개 프로바이더, 10개 OAuth 플로우(`+google-ai-ultra` DPoP), `transformMessages()`의 타 모델 `thinking` 블록 폐기(`v1.3+`), Bedrock 스로틀링 재시도 가능 처리, 10개 섹션 시스템 프롬프트(`+model`), `eval` 없는 `pi-schema`(`v1.5+`), Codemode `api()` 및 `inlineBudget = 0`, 무상태 MCP `2026-07-28`, TUI `readonly string[]` 및 OSC 7501/7577, Gondolin `0.14.0`, `pi-telemetry` 실제 프로듀서를 반영했습니다.
  - **Pi Durable**: 6번째 태스크 상태 `sleeping`과 타입 안전 시그널 `defineSignal`, `JoinPolicy: "any"`, `ToolPark` 및 `beforeTool` 슬립 게이트, 지연 커밋·그룹 커밋, `watchEvents()`/`documentState()`/`retryTask()` 제거, 윈도우 기반 `ConversationTranscript`, 10,000-op 병합(coalescing), SQLite 스키마 v3 평문 인덱스 열, `FileSystem.flushDir`, Chord `StoreStorage` / `registryReader`, Rust 기반 `pi-env` 데몬을 반영했습니다.
  - **Pi Roam**: Chord v2 4단계 핫 리로드 불변식, 55 MiB Worker 플래그, 제로 쿠키 WS 인증, Radius `host.v6`, Things/World의 `Rule (c)` 및 `here: true` 틱, 불투명 오리진 HTML Widgets, `pi-env` 영구 PTY를 소스 기준으로 검증했습니다.
- **오픈소스 협업 문서 정비**: `CHANGELOG.md`와 다국어 번역 가이드를 담은 `CONTRIBUTING.md`를 추가했습니다.

## v0.3.0 — 2026-12-24 · Pi Roam 신간, 와이드 접이식 레이아웃 및 저장소 정리

- 세 번째 책 **Pi Roam**(6개 챕터, 2개 레퍼런스, 4개 인터랙티브 랩 `R.1`–`R.4`)을 추가했습니다.
- 좌·우 사이드바 독립 접기(`목차 숨기기` / `개요 숨기기`)를 도입하고 표와 다이어그램의 불필요한 스크롤바를 제거했습니다.
- 구 `sources/` 내보내기 디렉터리와 레거시 Python 스크립트 20개를 정리하고 에셋 검증을 순수 Node.js 기반으로 전환했습니다.

## v0.2.0 — 2026-12-24 · `pnpm` + `@ui-sdk/vue` 및 23개 인터랙티브 랩

- `pnpm@11.22.0`, `@ui-sdk/vue`, `motion-v`, `gsap`, `vue-tsc`, Vitest, Playwright E2E CI 환경으로 전환했습니다.
- 23개 인터랙티브 랩, WebMCP `Agent 뷰` 드로어, `Ctrl/⌘ + K` 통합 검색, 도해 JSON 지연 로딩을 구축했습니다.

## v0.1.0 — 2026-12-20 · 초기 리딩 에디션

- 129장의 WebP 도해와 GitHub Pages 자동 배포를 포함한 Pi 및 Pi Durable VitePress 리딩 사이트를 처음 공개했습니다.

---

[라이브러리 홈으로 →](/ko/) · [번역 및 기여 가이드 →](/ko/contributing)
