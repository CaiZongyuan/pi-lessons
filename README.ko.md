<div align="center">

# Pi 기술 라이브러리

**15줄 LLM 스트리밍 호출부터 “1인 1 Pi” 개인용 에이전트 OS까지 — 실제 소스 코드로 바닥부터 이해합니다.**

[![Deploy to GitHub Pages](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/CaiZongyuan/pi-lessons/actions/workflows/deploy-pages.yml)
[![Pi Monorepo](https://img.shields.io/badge/Pi%20Monorepo-v1.11.0%20(a6f957f)-24405e?style=flat-square)](https://github.com/earendil-works/pi)
[![Interactive Labs](https://img.shields.io/badge/Interactive%20Labs-28%20%40ui--sdk%2Fvue-2b6e6c?style=flat-square)](https://caizongyuan.github.io/pi-lessons/ko/)
[![License: MIT](https://img.shields.io/badge/License-MIT-8c6428?style=flat-square)](LICENSE)

[English](README.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **한국어**

[**온라인으로 읽기 (한국어판) ↗**](https://caizongyuan.github.io/pi-lessons/ko/) · [**변경 이력**](CHANGELOG.md) · [**번역 및 기여 가이드**](CONTRIBUTING.md)

</div>

---

## Zero to Hero로 배우는 3권의 아키텍처 시리즈 (Pi `v1.11.0` / `a6f957f` 기준)

> **가장 단순한 프로토타입 구현 → 실제 운영 장애 주입 → 깨지는 이유 체감 → Pi 소스 코드의 최소 해법 확인 → 인터랙티브 랩으로 불변식 직접 실험.**

| # | 도서 | 핵심 메커니즘 | 인터랙티브 랩 | 바로가기 |
| :-: | --- | --- | :-: | --- |
| **01** | **Pi Agent** | `pi-ai` 멀티 프로바이더 스트리밍, `runLoop` 스티어링/후속 큐, JSONL 브랜치 트리 및 압축, `pi-schema`(무 `eval` 컴파일러), MCP `2026-07-28`, Codemode `api()`, Gondolin Micro-VM 격리. | **11개** + `LAB Z.0` | [`/ko/pi-agent/`](https://caizongyuan.github.io/pi-lessons/ko/pi-agent/) |
| **02** | **Pi Durable** | 원자 커밋 단일 게이트, 6상태 태스크(`sleeping` + 타입 시그널), 부수효과 샌드위치 및 이중 `replay: "safe"`, 그룹/지연 커밋, Chord `StoreStorage`, Rust `pi-env` 원격 데몬. | **12개** | [`/ko/pi-durable/`](https://caizongyuan.github.io/pi-lessons/ko/pi-durable/) |
| **03** | **Pi Roam** | 1인 1 Pi: Chord v2 4단계 핫 리로드, Wire v5 `K=2` 흐름 제어, 55 MiB 격리 Worker, 제로 쿠키 인증 및 Radius `host.v6`, Things/World `Rule (c)`, 불투명 출처 HTML 위젯, 영구 PTY. | **4개** | [`/ko/pi-roam/`](https://caizongyuan.github.io/pi-lessons/ko/pi-roam/) |

## 주요 특징

- **28개 메커니즘 인터랙티브 랩** (`pnpm` + VitePress + `@ui-sdk/vue` + `motion-v` / `gsap`)
- **4개 언어 지원** (기본 영어 `/`, 중국어 간체 `/zh-CN/`, 일본어 `/ja/`, 한국어 `/ko/`)
- **와이드 화면 최적화 & 좌우 독립 접기 사이드바**, 자동 맞춤 테이블, 기본 접힘 출처 패널, WebMCP `Agent 뷰` 지원

## 로컬 실행 및 검증

**Node.js >= 20.19** 및 **pnpm 11+** 환경이 필요합니다.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

```sh
pnpm prepare:figures && pnpm check:assets && pnpm typecheck && pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build && PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## 변경 이력 및 기여 안내

- 릴리스별 변경 사항은 **[CHANGELOG.md](CHANGELOG.md)**에서 확인할 수 있습니다.
- 한국어 심화 챕터 확장이나 새로운 언어 추가 방법은 **[CONTRIBUTING.md](CONTRIBUTING.md)**를 참고해 주세요.

## 프로젝트 유래, 크레딧 및 라이선스

이 프로젝트는 공개된 Pi 생태계 PDF 기술 매뉴얼 두 권의 웹 읽기판으로 시작하여, 현재 최신 `v1.11.0` 소스 코드에 맞춘 **Pi Agent / Pi Durable / Pi Roam** 다국어 인터랙티브 기술 라이브러리로 발전했습니다.

이 라이브러리의 토대를 마련해 준 원저자들과 프로젝트에 감사드립니다:

- **[Pi Monorepo](https://github.com/earendil-works/pi)** — **Earendil**(Mario Zechner 및 팀)이 오픈소스로 구축한 전체 업스트림 코드베이스.
- **Pi Technical Manual** — **Caleb Fahlgren**이 집필·공개한 매뉴얼([원문 게시물 ↗](https://x.com/calebfahlgren/status/2107199330926899652)), 제1권(**Pi Agent**)의 출발점.
- **Pi Durable Technical Manual** — **Lucataco**가 집필·공개한 매뉴얼([원문 게시물 ↗](https://x.com/lucataco/status/2107230736403013653)), 제2권(**Pi Durable**)의 출발점.

사이트 코드, 인터랙티브 랩, 빌드 스크립트는 **[MIT License](LICENSE)**를 따릅니다. 원문 매뉴얼의 저작권은 각 원저자에게 있습니다.
