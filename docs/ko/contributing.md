---
title: 번역 및 기여 가이드
---

<div class="section-kicker">PI 기술 라이브러리 · 기여 가이드</div>

# 번역 및 기여 가이드

Pi 기술 라이브러리는 [MIT 라이선스](https://github.com/CaiZongyuan/pi-lessons/blob/main/LICENSE)로 공개된 오픈소스 프로젝트입니다. **한국어 심화 챕터 확장**, **새 언어 추가**, **업스트림 Pi 소스 동기화**, **`@ui-sdk/vue` 인터랙티브 랩 제작** 등 모든 기여를 환영합니다.

## 한국어 챕터 확장하기

현재 한국어 에디션(`/ko/`)은 세 권의 **Zero-to-Hero 입문 장(Lesson 0)**과 학습 로드맵을 제공합니다. 1장 이후 상세 챕터를 한국어로 확장하는 절차는 다음과 같습니다.

1. **원본 소스 검증**: 영어판(`/`) 및 중국어 간체 완역판(`/zh-CN/`)의 해당 절을 참고하되, 반드시 `.references/pi`(기준 태그 `v1.11.0`, 커밋 `a6f957f279` 또는 최신 태그) 실제 소스에서 파일 경로, 상수, 동작을 직접 대조합니다.
2. **`docs/ko/` 아래에 챕터 추가**: 동일한 경로 체계(예: `docs/ko/pi-agent/ch03/agent-loop.md`, `docs/ko/pi-durable/ch05/section-03.md`, `docs/ko/pi-roam/ch01/chord-wire-reload.md`)로 작성하고, 사이트 내부 링크에는 `/ko/...` 접두사를 사용합니다.
3. **사이드바 등록**: `docs/.vitepress/config.mts`의 `locales.ko.themeConfig.sidebar`에 새 챕터를 연결합니다.

## 새 언어 추가하기 (4단계)

1. **UI 문자열 번역**: `docs/.vitepress/theme/lib/i18n.ts`의 `SiteLocale`, `normalizeLocale()`, `MESSAGES`에 새 로케일을 추가하고 필요하면 `glossary.ts`와 `ZeroToHeroEvolutionLab.vue`도 확장합니다.
2. **VitePress 로케일 등록**: `docs/.vitepress/config.mts`의 `locales`에 현지화된 `nav`, `sidebar`, `outline`, `docFooter`를 등록합니다.
3. **Markdown 페이지 생성**: `docs/<locale>/` 아래에 `index.md`(`<BookLibrary />`), `changelog.md`, `contributing.md`와 세 권(`pi-agent`, `pi-durable`, `pi-roam`) 각각의 `index.md`, `zero-to-hero.md`를 생성합니다.
4. **루트 README 동기화**: 저장소 루트에 `README.<locale>.md`를 추가하고 모든 `README*.md` 상단 언어 전환 바에 링크를 추가합니다.

> **번역 및 집필 원칙**
> - 코드 식별자, 파일 경로, CLI 플래그, 프로토콜 상수는 **영문 원형을 유지**합니다(예: `runLoop`, `SIGKILL`, `tx.check`, `Rule (c)`, `pi-env hold`, `v1.11.0`).
> - 실제 업스트림 소스 경로(`packages/...`, `apps/roam/...`)를 유지하고, **“최소 구현 → 실제 장애 주입 → Pi의 정확한 해법 → 인터랙티브 랩”** 흐름을 지킵니다.
> - 어색한 직역을 피하고 한국어 기술 서적으로 자연스럽게 읽히도록 다듬습니다.

## `@ui-sdk/vue` 인터랙티브 랩 제작 규칙

인터랙티브 랩은 `docs/.vitepress/theme/labs/`에 구현하고 `docs/.vitepress/theme/labs/registry.ts`에 등록합니다.

- 모든 UI 컨트롤은 `@ui-sdk/vue`(`Button`, `Switch`, `Stepper`, `SegmentedControl` 등)를 사용해 키보드 접근성과 ARIA 속성을 보장합니다.
- Markdown에서는 `<LiveLab id="..." />`로 삽입하며, 한 페이지 안에 동일한 랩 ID나 중복 HTML ID를 두지 않도록 주의합니다.

## PR 전 로컬 검증 체크리스트

PR을 열기 전에 아래 `pnpm` 검증 명령을 모두 통과시켜 주세요.

```sh
pnpm install --frozen-lockfile
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## 커밋 규칙 (영문 Conventional Commits)

모든 커밋 메시지와 PR 제목은 **영문 Conventional Commits** 형식을 따릅니다.

- `docs(ko): translate Pi Agent Ch 03 agent loop`
- `feat(i18n): add Spanish Zero-to-Hero edition`
- `docs(pi-durable): align sleeping signals with Pi v1.12.0`
- `feat(lab): add Wire v5 flow-control simulator`

사용자 대상 변경 사항은 `CHANGELOG.md`와 사이트 변경 이력([`/ko/changelog`](/ko/changelog))에도 함께 기록합니다. 전체 영문 가이드는 [`CONTRIBUTING.md`](https://github.com/CaiZongyuan/pi-lessons/blob/main/CONTRIBUTING.md)를 참고하세요.

---

[라이브러리 홈으로 →](/ko/) · [변경 이력 →](/ko/changelog)
