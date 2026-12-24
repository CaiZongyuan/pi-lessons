---
title: Pi Roam
outline: false
---

<div class="section-kicker">PI / TECHNICAL SERIES · 03 · v1.11.0</div>

# Pi Roam

<div class="book-lede">One Pi per person: from the Chord live-object runtime to a hot-reloading, multi-process personal agent OS.</div>

Built directly from the Pi Monorepo `v1.11.0` (commit `a6f957f279`). This Zero-to-Hero edition starts with an 80-line naive server and walks through the four real-world production breaks that necessitate every subsystem of Pi Roam, followed by six condensed architecture chapters, a full CLI/SDK/budgets reference, and four interactive mechanism labs.

[Lesson 0: Zero to Hero — From an 80-Line Server to One Pi per Person →](/pi-roam/zero-to-hero) · [中文完整版 →](/zh-CN/pi-roam/)

> **Version & Dependency Boundary**
> Everything in this book maps directly to `@earendil-works/pi-roam@1.11.0` and `@earendil-works/chord@1.11.0` (requires Node.js `>= 26.15.1` and a modern browser supporting the Navigation API). Pi Roam replaces the deprecated `apps/p2` prototype and **does not depend on `pi-coding-agent`**—its coding workspace, tools, transcript, and sessions are built as hot-reloading plugins directly atop `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, and `pi-schema`.

<div class="chapter-title"><span>00</span><h2>Zero to Hero</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/zero-to-hero"><span>0.1</span><strong>From an 80-Line Server to One Pi per Person (4 Real-World Breaks)</strong><small>LAB R.1 · R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>01</span><h2>Chord Runtime Foundation</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch01/chord-runtime"><span>1.1</span><strong>Chord v2 Kernel, 7-Op Delta, SQLite tx.check, Wire v5 K=2 & 4-Phase Hot Reload</strong><small>LAB R.1</small><b>→</b></a>
</div>

<div class="chapter-title"><span>02</span><h2>Topology, Security & Radius</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch02/topology-security-radius"><span>2.1</span><strong>Supervisor, 55 MiB Workers, Zero-Cookie Auth, Secrets, Device Policy & Radius v6</strong><small>apps/roam/src</small><b>→</b></a>
</div>

<div class="chapter-title"><span>03</span><h2>Things & The World Engine</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch03/things-and-world"><span>3.1</span><strong>Workspace Tree, Inheritance/Override, Rule (c) vs here: true & Zero-SQL World</strong><small>LAB R.2</small><b>→</b></a>
</div>

<div class="chapter-title"><span>04</span><h2>Sessions, Harness & Code Mode</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch04/sessions-harness-codemode"><span>4.1</span><strong>Desired/Observed Sessions, Acting/Shaping, 64 MiB QuickJS Parking, Subagents & Search</strong><small>LAB R.4</small><b>→</b></a>
</div>

<div class="chapter-title"><span>05</span><h2>Plugins & The Apply Loop</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch05/plugins-and-apply"><span>5.1</span><strong>3 Facets, Copy-Boundary Contracts, RootSet Anti-Hijack, PluginChanges & Remount</strong><small>v1 SDK · apply</small><b>→</b></a>
</div>

<div class="chapter-title"><span>06</span><h2>Apps, Widgets & Persistent Terminals</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/ch06/apps-widgets-terminals"><span>6.1</span><strong>Page Host, HeldStore, 7 keepMounted Views, Native Apps, Opaque Widgets & pi-env PTYs</strong><small>LAB R.3</small><b>→</b></a>
</div>

<div class="chapter-title"><span>R</span><h2>Reference</h2></div>

<div class="chapter-contents">
<a href="/pi-roam/reference/cli-plugins-budgets"><span>R.1</span><strong>CLI Commands, macOS/Linux/Windows Paths, 44 Built-in Plugins, SDK & Budgets</strong><small>reference</small><b>→</b></a>
</div>

---

[Back to Technical Library →](/)
