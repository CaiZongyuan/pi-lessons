---
title: Pi Agent · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 01 · v1.11.0</div>

# Pi Agent

<div class="book-lede">15줄 스트리밍 호출에서 60줄 도구 루프, 그리고 분기·압축·스키마 검증·마이크로 VM 격리까지 — 단일 프로세스 코딩 에이전트의 내부를 바닥부터 이해합니다.</div>

Pi Monorepo `v1.11.0`(커밋 `a6f957f279`) 실제 소스에 맞춘 첫 번째 책입니다. 먼저 실습형 도입 장 **Lesson 0: Zero to Hero**에서 최소 구현 `Mini-Pi`를 직접 작성하고 운영 장애를 주입해 보면서, Pi Agent의 모든 계층이 왜 존재하는지 체감해 보세요.

[Lesson 0: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0 →](./zero-to-hero)

> **이 책이 다루는 Pi `v1.11.0` 핵심 범위**
> 12개 패키지 + `apps/` 모노레포 구조, 11 채팅 / 3 이미지 / 5 분류기 API와 44개 프로바이더, 10개 OAuth 플로우(`+google-ai-ultra` DPoP), `runLoop` 이중 큐, `transformMessages()`의 타 모델 `thinking` 블록 폐기(`v1.3+`), `eval` 없는 `pi-schema`(`v1.5+`), 무상태 MCP `2026-07-28`, Codemode `api()` 및 `inlineBudget = 0`, `pi-tui`, Gondolin `0.14.0` 마이크로 VM 격리를 다룹니다.

<div class="chapter-title"><span>00</span><h2>한국어 Zero to Hero 로드맵</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-agent/zero-to-hero"><span>L0</span><strong>60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0 (인터랙티브 랩 3.1 / 2.5 / 6.4 포함)</strong><small>한국어 · 완결판</small><b>→</b></a>
<a href="/ko/pi-durable/zero-to-hero"><span>Next</span><strong>2권으로 이어가기: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기</strong><small>Pi Durable · L0</small><b>→</b></a>
<a href="/ko/pi-roam/zero-to-hero"><span>OS</span><strong>3권으로 이어가기: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로</strong><small>Pi Roam · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>심화 읽기 (영어판 · 중국어 간체 완역판)</h2></div>

Lesson 0으로 전체 아키텍처의 뼈대를 잡았다면, 영어판 개요나 8개 챕터 + 레퍼런스 전체를 수록한 중국어 간체 완역판에서 코드 한 줄 단위로 깊이 파고들 수 있습니다.

<div class="chapter-contents">
<a href="/pi-agent/"><span>EN</span><strong>Pi Agent — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-agent/"><span>ZH</span><strong>Pi Agent — 简体中文完整手册 (전 8장 + 레퍼런스)</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch02/wire-apis"><span>2.3</span><strong>传输 API 与跨提供商交接 (transformMessages 상세)</strong><small>ZH · LAB 2.5</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch03/agent-loop"><span>3.1</span><strong>智能体循环 (runLoop 상태 전이와 이중 큐)</strong><small>ZH · LAB 3.1</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch06/codemode"><span>6.2</span><strong>Codemode：调用工具的脚本 (QuickJS 샌드박스 경계)</strong><small>ZH · LAB 6.4</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/evolution-104-to-111"><span>8.1</span><strong>从 1.0.4 到 v1.11.0 架构全景演进</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/pi-schema"><span>8.2</span><strong>pi-schema：无 eval 的 JSON Schema 编译器</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-agent/ch08/containerization-gondolin"><span>8.3</span><strong>容器化与 Gondolin 微型虚拟机隔离</strong><small>ZH · v1.11.0</small><b>→</b></a>
</div>

> **한국어판 번역에 함께해 주세요**
> 1장~8장 심화 챕터의 한국어 번역 PR을 환영합니다. 참여 방법과 용어 규칙은 [번역 및 기여 가이드](/ko/contributing)에서 확인하실 수 있습니다.

---

[라이브러리 홈으로 →](/ko/)
