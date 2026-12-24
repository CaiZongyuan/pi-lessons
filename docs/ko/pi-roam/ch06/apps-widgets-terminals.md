---
title: "페이지 호스트, Apps, 네이티브 셸, 불투명 위젯 및 영구 터미널"
---

<div class="section-kicker">PI ROAM / CH 06 · APPS, WIDGETS & TERMINALS</div>

# 페이지 호스트, Apps, 네이티브 셸, 불투명 위젯 및 영구 터미널

---

하나의 Pi Roam 브라우저 탭 또는 네이티브 데스크톱 창은 **보안 특성과 처리량 특성이 근본적으로 다른 세 가지 독립 통신 채널**을 동시에 조율합니다. 바로 Chord 제어 WebSocket, `postMessage` 기반 불투명 오리진 HTML Widget iframe, 그리고 Rust `pi-env` 데몬에 연결된 전용 바이트 스트림 터미널 WebSocket입니다.

## 1. 페이지 호스트, `HeldStore`, `pickApp` 대 `pickHomeApp` 및 7개 `keepMounted` 뷰

브라우저 호스트는 React 19 + `@base-ui/react` + Elanor로 동작하며 **Navigation API**(`"navigation" in window`: Chrome 102+, Safari 26.2+, Firefox 147+; 구형 브라우저는 `<TooOld />`를 렌더링)를 필수로 요구합니다.

- **`HeldStore` (30초 유지)**: 뷰가 원격 Chord 참조를 언마운트하더라도 `HeldStore`가 하부 Hold를 **30초간** 살려 두어, 세션이나 문서를 빠르게 전환할 때 발생하는 깜빡임을 제거합니다.
- **`Locate` + App 라우팅 (`apps/roam/src/things/app-order.ts`)**: `/at/w/<workspace>?from=<app>` 같은 진입 URL은 1–2회 왕복으로 조상 계층과 기본값을 해석한 뒤 두 가지 라우팅 규칙을 명확히 분리합니다.
  - **`pickApp` (`app-order.ts:24`, 대상 워크스페이스/Thing 경로)**: `?view=`(독립 뷰인 경우 `NONE` 반환)를 먼저 확인하고, 이어서 `?app=`, 그다음 가장 깊은 조상 워크스페이스의 `"Opens with"` 설정을 확인하며 **일치하는 항목이 없으면 `NONE`을 반환**합니다.
  - **`pickHomeApp` (`app-order.ts:101`, Home 경로)**: 명시적 요청 / 설치 기본값을 확인한 뒤 **앱 등록 순서**대로 폴백합니다.
- **`PaneLayout` 및 7개 `keepMounted: true` 플러그인**: 다중 패널 분할(`plugins/layout/`, `useTitleRow` 안전 영역 계산으로 `extendIntoTitleBar: true` 지원)은 **`canvas`**, **`files`**, **`html-widgets`**, **`markdown-documents`**, **`terminals`**, **`transcript`**, **`vcs`** 등 **7개의 상태 유지 뷰**에 **`keepMounted: true`**를 설정해 탭 전환 시에도 DOM, WASM, iframe, 스크롤 상태를 그대로 보존합니다.

### 세 가지 UI 확장 메커니즘과 네이티브 데스크톱 Apps

UI 플러그인은 DOM 스크래핑이나 몽키 패칭 대신 핫 리로드가 가능한 세 가지 훅(`apps/roam/docs/ui-extension-points.md`)으로 워크스페이스를 확장합니다.
1. **컴포넌트 토큰 교체**: `componentOf(Token, Impl, { replaces: true })`(`TitleBarView`, `RailView`, `PaneTab`, `ComposerFooterView`, `AnswerFoot`).
2. **위치 레지스트리**: `CodingRailSections`, `SessionParts`, `ComposerParts`, `HomeParts`, `ToolCards`, `EntryRenderers`, `FileViewers`, `MentionTypes`에 카드나 렌더러를 `contribute`합니다(예: 12단계 *"Build your Pi"* 가이드 `plugins/onboarding/`은 기본 코드에 `if (onboarding)` 분기를 단 하나도 넣지 않고 Home에 자연스럽게 통합됩니다).
3. **선언적 제자리 주입**: `<TitleBarItem>`, `<TitleBarTitle>`, `useChrome`.

두 개의 얇은 네이티브 셸이 완전히 동일한 웹 화면을 감싸며 **`plugins/host-bridge/`**를 통해 안전 영역과 깜빡임 없는 최초 페인트 표시(zero-flash first-paint reveal)를 조율합니다.
- **`apps/roam-mac`**: SwiftUI + `WebView`(Navigation API 지원을 위한 macOS 26.2+ / WebKit 26.2+ Apple Silicon), 플로팅 네이티브 신호등 창 제어 버튼, 뒤로/앞으로, Home, 그리고 로컬 Pi와 Radius로 연결된 Pi를 넘나드는 멀티 Pi 전환기를 제공합니다.
- **`apps/roam-windows`**: C# + WinUI 3(Windows App SDK 2.7) + WebView2(Windows 11 x64/ARM64, Native AOT + MSIX 자동 업데이트). `Pi.Core/LocalPiChannel.cs`가 Windows의 **Named Pipe + HMAC 챌린지**(`apps/roam/src/local-pipe.ts`)로 로컬 Pi를 인증해, Pi 서비스 자체를 시작하거나 중지하지 않고도 오리진과 소유자 링크를 가져옵니다.

## 2. 불투명 오리진 샌드박스 HTML Widgets (`plugins/html-widgets/`)

에이전트가 생성한 인터랙티브 HTML/JS/CSS 대시보드는 브라우저에서 가장 엄격한 샌드박스 내부에서 실행됩니다(`apps/roam/plugins/html-widgets/frame.ts:142-156`).

1. **불투명 오리진 (`origin === "null"`)**: 서명된 일회성 `/x/pi.html-widgets/frame` 엔드포인트를 통해 `FRAME_CSP`와 함께 제공됩니다.
   ```http
   Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https:; ...
   sandbox allow-scripts allow-modals
   ```
   **`allow-same-origin`을 의도적으로 생략**해 모든 위젯에 불투명 오리진을 부여함으로써, Pi 페이지의 `localStorage`(`pi.token`), IndexedDB, 동일 오리진 API에 대한 접근을 브라우저 엔진 경계에서 원천 차단합니다. 원본 HTML `source` 접근은 **에이전트 전용** 틱입니다(`plugins/html-widgets/README.md:97-105`).
2. **2단계 `postMessage` 브리지와 Flight Ordering**: 불투명 오리진은 Pi의 정적 에셋을 가져올 수 없으므로 Server가 아주 작은 `BRIDGE_SCRIPT`를 인라인으로 삽입합니다. 준비가 완료되면 부모(`widget-frame.tsx`)가 약 40 KB 크기의 Chord Delta `state-bridge.ts`를 iframe으로 `postMessage` 전송하여 다음 인터페이스를 노출합니다.
   - **`pi.state`**(1 MiB 동기화 JSON, **flight ordering**으로 보호되어 낙관적 쓰기와 서버 ACK가 이중 적용되지 않음),
   - **`pi.presence`**(10 Hz 휘발성 다중 사용자 커서/포커스),
   - **`pi.send`**(`SessionControl.send`를 통해 라우팅되는 64 KiB 구조화 사용자 의도),
   - 상위 20개 런타임 오류 피드백과 에이전트 검사 도구(`frames()` 및 실시간 `run(code)`).

## 3. 영구 터미널: `pi-env hold`, 분할 `ghostty-vt` WASM 및 `CLOSE_ACCESS`

인터랙티브 터미널은 수 메가바이트 규모의 바이트 버스트를 발생시키므로 저지연 Chord JSON 상태와 WebSocket을 절대 공유해서는 안 됩니다(`plugins/terminals/`).

- **크래시와 재시작을 견디는 PTY**: PTY는 대상 머신의 Rust **`pi-env` 데몬** 내부에 `pi-env hold`를 통해 상주합니다(**4 MiB** 출력 링 버퍼 포함). 브라우저를 닫거나, 플러그인을 핫 리로드하거나, Worker가 크래시하거나, Server 전체가 재시작되어도 실행 중인 `vim` 세션과 빌드는 온전히 유지됩니다.
- **분할된 `libghostty-vt` WASM 로딩**:
  - **브라우저**: 정적 Vite `?url` 에셋 임포트(**`plugins/terminals/ghostty-module.ts:5`**)로 `ghostty-vt.wasm`을 불러오며, 첫 터미널 표시 시 창당 한 번만 인스턴스화하고 페이지 CSP에 `'wasm-unsafe-eval'`을 기여합니다.
  - **Server**: Chord **`pluginFile`**(**`plugins/terminals/ghostty-wasm.ts`**)을 오직 **Server 측 헤드리스 터미널 에뮬레이션**(에이전트의 `read`/`capture`) 용도로만 사용합니다.
- **전용 WS 및 실시간 권한 강등 (`attach.ts`, `socket-protocol.ts`)**: 브라우저는 `/x/pi.terminals/attach/:session/:terminal`에 직접 연결해 바이트 단위 `ACK_BATCH` 흐름 제어와 3-ping 무음 재연결을 수행하면서 `Machines` 접근 권한 변화를 감시합니다.
  - **`Use` (`here: true`)**: 읽기/쓰기 접근이며, **가장 최근에 입력한 사용자가 Resize Ownership을 가져갑니다**.
  - **`Use`와 `Read` 간 강등/변경**: Server가 즉시 **`CLOSE_ACCESS = 4409`**로 연결을 닫아 클라이언트가 읽기 전용 모드로 깔끔하게 재연결하도록 유도합니다.
  - **접근 권한 완전 상실**: Server가 **`CLOSE_FORBIDDEN = 4403`**으로 영구 종료합니다(`FINAL_CLOSES` — 클라이언트는 재연결하지 않음).
- **에이전트 터미널 상한**: `pi__terminals__tools`(`open`, `send`, `read`, `capture`, `list`, `close`, 호출 키 기준 멱등)는 세션당 **에이전트가 연** 터미널에 한해 **`MAX_AGENT_TERMINALS = 8`**(**`tools-object.ts:47`**)을 강제합니다(사람이 연 터미널에는 상한이 없음).

<LiveLab id="R.3" />

> **다음:** [레퍼런스: CLI 명령, 크로스 플랫폼 경로, 44개 내장 플러그인, SDK 및 성능 예산 →](/ko/pi-roam/reference/cli-plugins-budgets)

> **출처**: `apps/roam/docs/ui-extension-points.md`, `src/things/app-order.ts`, `plugins/layout/`, `plugins/html-widgets/frame.ts`, `widget-frame.tsx`, `plugins/terminals/ghostty-module.ts`, `ghostty-wasm.ts`, `attach.ts`, `socket-protocol.ts`, `tools-object.ts`, `apps/roam-mac/README.md`, `apps/roam-windows/README.md`
