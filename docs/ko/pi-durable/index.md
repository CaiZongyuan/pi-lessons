---
title: Pi Durable · Zero to Hero
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 02 · v1.11.0</div>

# Pi Durable

<div class="book-lede">임의의 SIGKILL, 절전, 네트워크 단절을 “결정론적 일시 정지”로 바꾸는 크래시 안전 영구 에이전트 엔진.</div>

Pi Monorepo `v1.11.0`(커밋 `a6f957f279`) 소스에 맞춘 두 번째 책입니다. `Mini-Pi`가 `deploy()` 6/10 단계에서 갑자기 죽는 순간부터 출발해 원자 커밋, 부수효과 샌드위치, 이중 `replay: "safe"` 계약, 6상태 `sleeping`/시그널, 그룹·지연 커밋, Chord `StoreStorage`, Rust 기반 `pi-env` 데몬까지 차례로 완성합니다.

[Lesson 0: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기 →](./zero-to-hero)

> **이 책이 다루는 Pi Durable `v1.11.0` 핵심 범위**
> 단일 직렬 변경 큐와 원자 `commit(tx)`, 불변식 #4(트랜잭션 외부에서의 부수효과 실행), 6번째 태스크 상태 `sleeping`과 타입 안전 시그널 `defineSignal`, `JoinPolicy: "any"`, `ToolPark` / `beforeTool` 승인 게이트, 지연 커밋(`persistWithinMs = 1000`)과 그룹 커밋, `watchEvents()` 제거 이후의 윈도우 기반 `ConversationTranscript`, Chord `StoreStorage` / `registryReader`, 그리고 18.5K줄 Rust 기반 `pi-env` 원격 실행 데몬을 다룹니다.

<div class="chapter-title"><span>00</span><h2>한국어 Zero to Hero 로드맵</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-durable/zero-to-hero"><span>L0</span><strong>SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기 (랩 D.1.4 / D.5.3 / D.6.5 포함)</strong><small>한국어 · 완결판</small><b>→</b></a>
<a href="/ko/pi-agent/zero-to-hero"><span>Prev</span><strong>1권 복습하기: 60줄 Mini-Pi로 바닥부터 배우는 Pi Agent v1.11.0</strong><small>Pi Agent · L0</small><b>→</b></a>
<a href="/ko/pi-roam/zero-to-hero"><span>Next</span><strong>3권으로 이어가기: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로</strong><small>Pi Roam · L0</small><b>→</b></a>
</div>

<div class="chapter-title"><span>∞</span><h2>심화 읽기 (영어판 · 중국어 간체 완역판)</h2></div>

Lesson 0에서 크래시 복구의 핵심 원리를 익힌 뒤, 영어판 개요나 11개 챕터 + 레퍼런스 전체를 담은 중국어 간체 완역판에서 세부 사양을 확인할 수 있습니다.

<div class="chapter-contents">
<a href="/pi-durable/"><span>EN</span><strong>Pi Durable — English Edition Overview &amp; Zero to Hero</strong><small>English</small><b>→</b></a>
<a href="/zh-CN/pi-durable/"><span>ZH</span><strong>Pi Durable — 简体中文完整手册 (전 11장 + 레퍼런스)</strong><small>Full Manual</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch01/section-04"><span>1.4</span><strong>一次输入得到回答的全过程 (17-Commit 전체 흐름)</strong><small>ZH · LAB D.1.4</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch05/section-03"><span>5.3</span><strong>副作用三明治 (크래시 윈도우와 멱등 키)</strong><small>ZH · LAB D.5.3</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch06/section-04"><span>6.4</span><strong>工具调用与重放 (이중 replay: "safe" 계약)</strong><small>ZH · LAB D.6.5</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-01"><span>11.1</span><strong>从 1.0.3 到 v1.11.0：Durable 内核演进</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-02"><span>11.2</span><strong>Chord v2 深度集成：StoreStorage 与 registryReader</strong><small>ZH · v1.11.0</small><b>→</b></a>
<a href="/zh-CN/pi-durable/ch11/section-03"><span>11.3</span><strong>pi-env：远程执行守护进程与中继架构</strong><small>ZH · v1.11.0</small><b>→</b></a>
</div>

> **한국어판 번역에 함께해 주세요**
> 1장~11장 심화 챕터의 한국어 번역 PR을 환영합니다. 자세한 절차는 [번역 및 기여 가이드](/ko/contributing)를 참고하세요.

---

[라이브러리 홈으로 →](/ko/)
