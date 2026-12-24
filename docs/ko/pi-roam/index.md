---
title: "Pi Roam · 한국어 완역판"
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">1인 1 Pi: Chord v2 라이브 객체 런타임에서 핫 리로드 가능한 다중 프로세스 개인용 에이전트 OS까지.</div>

Pi Monorepo `v1.11.0`(커밋 `a6f957f279`) 실제 소스에 맞춰 작성된 세 번째 책입니다. 단일 프로세스 서버가 무너지는 네 가지 운영 장벽에서 출발해 6개 아키텍처 챕터, 전체 레퍼런스, 4개 인터랙티브 랩(`R.1`–`R.4`)으로 Pi Roam의 내부를 완전히 해부합니다.

[Lesson 0: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로 →](/ko/pi-roam/zero-to-hero)

::: takeaway 버전 및 의존 경계
이 책은 `@earendil-works/pi-roam@1.11.0`과 `@earendil-works/chord@1.11.0`(Node.js `>= 26.15.1` 및 Navigation API 지원 브라우저)에 정확히 대응합니다. Pi Roam은 폐기된 `apps/p2`를 대체하며 **`pi-coding-agent`에 의존하지 않고** `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, `pi-schema` 위에 44개 핫 리로드 내장 플러그인으로 구축되어 있습니다.
:::

<div class="chapter-title"><span>00</span><h2>Zero to Hero</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/zero-to-hero"><span>0.1</span><strong>단일 프로세스에서 “1인 1 Pi” 플랫폼으로 (4가지 장애와 랩 R.1–R.4)</strong><small>LAB R.1–R.4</small><b>→</b></a>
</div>

<div class="chapter-title"><span>01</span><h2>Chord 런타임 기반</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch01/chord-runtime"><span>1.1</span><strong>Chord v2 커널, 7-Op Delta, SQLite tx.check, Wire v5 K=2 및 4단계 핫 리로드</strong><small>LAB R.1</small><b>→</b></a>
</div>

<div class="chapter-title"><span>02</span><h2>토폴로지, 보안 및 Radius</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch02/topology-security-radius"><span>2.1</span><strong>Supervisor, 55 MiB 워커, 제로 쿠키 인증, Secrets, Device Policy 및 Radius v6</strong><small>apps/roam/src</small><b>→</b></a>
</div>

<div class="chapter-title"><span>03</span><h2>Things 계층과 World 엔진</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch03/things-and-world"><span>3.1</span><strong>워크스페이스 트리, 상속/덮어쓰기, Rule (c) 대 here: true 및 제로 SQL World</strong><small>LAB R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>04</span><h2>세션, 하네스 및 Code Mode</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch04/sessions-harness-codemode"><span>4.1</span><strong>Desired/Observed 세션, Acting/Shaping, 64 MiB QuickJS 휴면, 서브에이전트 및 검색</strong><small>LAB R.4</small><b>→</b></a>
</div>

<div class="chapter-title"><span>05</span><h2>플러그인과 Apply 루프</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch05/plugins-and-apply"><span>5.1</span><strong>3 Facet, 복사 경계 계약, RootSet 탈취 방지, PluginChanges 및 무새로고침 Remount</strong><small>v1 SDK · apply</small><b>→</b></a>
</div>

<div class="chapter-title"><span>06</span><h2>Apps, Widgets 및 영구 터미널</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/ch06/apps-widgets-terminals"><span>6.1</span><strong>페이지 호스트, HeldStore, 7 keepMounted 뷰, 네이티브 Apps, 불투명 위젯 및 pi-env PTY</strong><small>LAB R.3</small><b>→</b></a>
</div>

<div class="chapter-title"><span>R</span><h2>레퍼런스</h2></div>

<div class="chapter-contents">
<a href="/ko/pi-roam/reference/cli-plugins-budgets"><span>R.1</span><strong>CLI 명령, macOS/Linux/Windows 경로, 44개 내장 플러그인, SDK 및 성능 예산</strong><small>reference</small><b>→</b></a>
</div>

---

[라이브러리 홈으로 →](/ko/)
