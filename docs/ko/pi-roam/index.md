---
title: Pi Roam · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">1인 1 Pi: Chord v2 크로스 프로세스 라이브 객체 런타임 위에 55 MiB 격리 Worker, 계층 권한, 핫 리로드 플러그인으로 조립한 개인용 에이전트 OS.</div>

Pi Monorepo `v1.11.0`(커밋 `a6f957f279`) 소스에 맞춘 세 번째 책입니다. 단일 프로세스 Durable 서버가 동시 세션 30개, `localhost` 쿠키 유출, 실시간 플러그인 수정, 다중 사용자 워크스페이스 앞에서 무너지는 지점부터 시작해 Pi Roam의 전체 구조를 4개의 인터랙티브 랩(`R.1`–`R.4`)으로 검증합니다.

[Lesson 0: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로 →](./zero-to-hero)

> **버전 및 의존 경계 안내**
> `@earendil-works/pi-roam@1.11.0`과 `@earendil-works/chord@1.11.0`(Node `>= 26.15.1` 및 Navigation API 지원 브라우저)에 완전히 대응합니다. Pi Roam은 초기 프로토타입 `apps/p2`를 대체하며 **`pi-coding-agent`에 의존하지 않습니다** — `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, `pi-schema` 위에 44개 내장 플러그인으로 직접 구축되어 있습니다.

<div class="chapter-title"><span>00</span><h2>한국어 Zero to Hero 로드맵</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/zero-to-hero"><span>L0</span><strong>단일 프로세스에서 “1인 1 Pi” 플랫폼으로 (인터랙티브 랩 R.1 / R.2 / R.3 / R.4 전부 포함)</strong><small>한국어 · 완결판</small><b>→</b></a>
<a href="/ko/pi-durable/zero-to-hero"><span>Prev</span><strong>2권 복습하기: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기</strong><small>Pi Durable · L0</small><b>→</b></a>
<a href="/ko/pi-agent/zero-to-hero"><span>Start</span><strong>1권부터 통독하기: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0</strong><small>Pi Agent · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>심화 읽기 (영어판 · 중국어 간체 완역판)</h2></div>

Lesson 0에서 4개의 인터랙티브 랩(`R.1`–`R.4`)을 마친 뒤, 영어판 개요나 6개 챕터 + 2개 레퍼런스를 담은 중국어 간체 완역판에서 세부 구현을 확인할 수 있습니다.

<div class="chapter-contents">
<a href="/pi-roam/"><span>EN</span><strong>Pi Roam — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-roam/"><span>ZH</span><strong>Pi Roam — 简体中文完整手册 (전 6장 + 레퍼런스)</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch01/chord-wire-reload"><span>1.3</span><strong>Wire v5 流控中继与四阶段热重载</strong><small>ZH · LAB R.1</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch02/process-topology"><span>2.1</span><strong>CLI、Supervisor、Server 与 55 MiB 会话 Worker</strong><small>ZH · apps/roam</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch03/roles-world-engine"><span>3.2</span><strong>角色阶梯、Rule (c) 封顶与 World 内存权限引擎</strong><small>ZH · LAB R.2</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch04/harness-codemode"><span>4.2</span><strong>Acting/Shaping 扩展与 QuickJS 持久化重放</strong><small>ZH · LAB R.4</small><b>→</b></a>
<a href="/zh-CN/pi-roam/ch06/widgets-terminals"><span>6.2</span><strong>沙箱 HTML Widgets 与 pi-env 持久化终端</strong><small>ZH · LAB R.3</small><b>→</b></a>
</div>

> **한국어판 번역에 함께해 주세요**
> 1장~6장 심화 챕터의 한국어 번역 PR을 환영합니다. 참여 안내는 [번역 및 기여 가이드](/ko/contributing)를 참고하세요.

---

[라이브러리 홈으로 →](/ko/)
