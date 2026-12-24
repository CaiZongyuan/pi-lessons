---
title: "레퍼런스: CLI, 경로, 44개 내장 플러그인, SDK 및 성능 예산"
---

<div class="section-kicker">PI ROAM / REFERENCE · v1.11.0</div>

# 레퍼런스: CLI, 경로, 44개 내장 플러그인, SDK 및 성능 예산

---

`@earendil-works/pi-roam@1.11.0`(커밋 `a6f957f279`)의 전체 운영 레퍼런스입니다. 런타임에는 **Node.js `>= 26.15.1`**이 필요합니다.

## 1. `pi-roam` CLI 전체 명령 및 전역 플래그 (`apps/roam/src/bin.ts`)

| 명령 | 분류 | 동작 |
| --- | --- | --- |
| `pi-roam [start]` | 수명 주기 | Supervisor 아래에서 Pi Roam 시작(`--pi default`는 기본적으로 `8799` 포트를 수신하고, 이름 있는 Pi는 빈 포트 `0`을 할당해 `<data>/port.json`에 영구 저장) |
| `pi-roam server` | 수명 주기 | Supervisor 없이 포그라운드에서 Server 실행(디버깅 또는 외부 서비스 매니저 용도) |
| `pi-roam status` | 수명 주기 | 로컬 명령 채널(Unix 소켓 / Win 명명된 파이프 HMAC)을 통해 상태와 포트 조회 |
| `pi-roam stop [--wait <s>]` | 수명 주기 | Server와 활성 Worker를 정상 종료 |
| `pi-roam restart` | 수명 주기 | `startCheck` 게이트 실행; 통과 시 `75`(`RESTART_EXIT`)로 종료해 Supervisor가 즉시 재시작하도록 유도 |
| `pi-roam apply` | 수명 주기 | 대기 중인 플러그인/설정 변경 사항을 `PluginChanges`를 통해 Server → Workers → Clients 전반에 핫 리로드 |
| `pi-roam list [--json]` | 수명 주기 | 이 머신에 구성되었거나 실행 중인 Pi 인스턴스 목록 출력 |
| `pi-roam paths [--json]` | 수명 주기 | 해석된 Config / Data / State / Cache 디렉터리 출력 |
| `pi-roam login [--radius \| --link]` | 인증·운영 | Pi에 로그인(중지 상태면 먼저 시작). `--radius`: Pi를 Radius에 로그인; `--link`: 이 머신에서 열리는 **유효 시간 10분의 1회용 신규 Owner 링크** 발급(디바이스 링크 아님) |
| `pi-roam logout` | 인증·운영 | 실행 중인 Pi를 **Radius에서 로그아웃**(Radius 모델, 도구, 머신 및 원격 접근 중지); **Pi에 로그인된 로컬 브라우저는 로그인 상태 유지** |
| `pi-roam config [check] [--json]` | 인증·운영 | 병합된 Device Policy + Pi Config 출력 또는 설정 유효성 검사 |
| `pi-roam restore [--from <dir> \| --radius] [--device <id>]` | 인증·운영 | Server 및 세션 스토어 복원(Secrets 복원에는 Crockford Base32 복구 키 필요) |
| `pi-roam migrate [--dry-run]` | 인증·운영 | 정방향 전용(forward-only) 데이터 마이그레이션 실행(`--dry-run`으로 미리 보기) |
| `pi-roam plugin new <dir> --name ... --description ...` | 플러그인 개발 | 3-facet 플러그인 스캐폴드 생성(`plugin.json`, `package.json`, facet 진입점) |
| `pi-roam plugin check [<dir>] [--json]` | 플러그인 개발 | 매니페스트, 임포트 경계 및 esbuild 출력 검증 |
| `pi-roam plugin off\|on <names...> [--only]` | 플러그인 관리 | 플러그인 비활성화/활성화(`BASE_REQUIRED` 및 정책 잠금의 제약을 받음) |
| `pi-roam plugin list [--json]` | 플러그인 관리 | 탐지된 플러그인, 루트, 활성화 상태 및 진단 정보 목록 출력 |
| `pi-roam plugin install\|remove\|update\|retry\|check-updates\|sources` | 소스 | npm / Git / 폴더 기반 외부 플러그인 소스 관리 |

**전역 플래그**: `--pi <name>`(기본값 `default`), `--dir <path>`(4개 디렉터리를 하나의 폴더로 통합), `--port <n>`(`8799`는 **`default` Pi 전용**; 이름 있는 Pi의 기본값은 `0`, 우선순위: `--port` > `pi.json` > `<data>/port.json` > 기본값), `--host <addr>`(`127.0.0.1`), `--public-host <name>`, `--json`, `--version`, `--help`.

## 2. 크로스 플랫폼 디렉터리 구조 (`src/files.ts`, `packages/env/docs/paths.md`)

| 분류 | macOS | Linux (XDG) | Windows | 권한 및 에이전트 가시성 |
| --- | --- | --- | --- | --- |
| **Config** | `~/.config/pi/server/<name>`<br>공유 플러그인: `~/.config/pi/plugins/` | `$XDG_CONFIG_HOME/pi/server/<name>`<br>공유 플러그인: `~/.config/pi/plugins/` | `%USERPROFILE%\.config\pi\server\<name>`<br>공유 플러그인: `%USERPROFILE%\.config\pi\plugins\` | 사용자 소유; **절대 `chmod`하지 않음**(Nix/`home-manager` 안전); 실시간 플러그인 편집을 위해 **에이전트에게 표시됨** |
| **Data** | `~/Library/Application Support/Pi/pis/<name>` | `$XDG_DATA_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\pis\<name>` | `0700` 비공개; `MachineHost.hidden`에 포함(**에이전트에게 숨김**) |
| **State** | `~/Library/Logs/Pi/pis/<name>` | `$XDG_STATE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\logs\pis\<name>` | `0700` 비공개; `MachineHost.hidden`에 포함 |
| **Cache** | `~/Library/Caches/Pi/pis/<name>` | `$XDG_CACHE_HOME/pi/pis/<name>` | `%LOCALAPPDATA%\Pi\cache\pis\<name>` | `0700` 비공개; 안전하게 비울 수 있음 |

::: rule 대역 외 Secrets 키 (Out-of-Band Secrets Key)
파일 볼트 마스터 키는 `<data>` 외부이자 백업 범위 바깥인 **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`**(선행 점 1개, `plugins/secrets/file-vault.ts:208`) 또는 macOS Keychain에 저장됩니다. `<data>/server/search.sqlite`는 파생 데이터이며 백업에서 제외됩니다.
:::

## 3. SDK 익스포트 (`@earendil-works/pi-roam/v1*`) 및 44개 내장 플러그인

| 익스포트 경로 | Facet | 번들링 | 용도 |
| --- | --- | --- | --- |
| `@earendil-works/pi-roam/v1` | 공유 | 외부 싱글톤 | 공통 스키마, Things ID, `pi-schema` 빌더 |
| `@earendil-works/pi-roam/v1/server` | `server` | 외부 싱글톤 | Things 등록(`workspace`/`thing`/`interface`/`seed`/`keyed`/`kept`/`thingValue`), World 어드미션 |
| `@earendil-works/pi-roam/v1/worker` | `worker` | 외부 싱글톤 | `admitBySessionAccess`, Worker 컨텍스트, Harness 훅 |
| `@earendil-works/pi-roam/v1/web` · `/v1/web/kit` | `web` | 외부 싱글톤 | `namedContext`, `componentOf`, Chrome 훅, `PageSlot`, `HeldStore`, Elanor UI 키트 |
| `@earendil-works/pi-roam/v1/testing`<br>`/v1/testing/component` · `/v1/testing/register` | 테스트 하네스 전용 | **절대 복사하지 않음; 런타임 facet 접근 거부** | `testServer`, 컴포넌트 테스트 유틸리티 및 전역 테스트 훅 등록(`PLUGIN_API_FILES`, `install.ts:144-148`) |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | 일치하는 facet | **추적 복사본(핫 리로드 지원)** | 내장 플러그인 공개 계약 및 UI 토큰 |

**44개 내장 플러그인 전체 목록 (`apps/roam/plugins/`)**:
- **기본 필수 (6)**: `sign-in`, `chrome`, `things`, `host-bridge`, `control`, `runner`
- **세션 및 에이전트 (9)**: `sessions`, `harness`, `tools`, `model-tools`, `subagents`, `agent-to-agent`, `prompt`, `context`, `commands`
- **모델, 자격 증명 및 연결 (8)**: `providers`, `auth`, `secrets`, `mcp`, `environments`, `ssh`, `shell-env`, `ports`
- **코딩 및 리치 서피스 (11)**: `coding`, `home`, `layout`, `transcript`, `files`, `git`, `vcs`, `terminals`, `markdown-documents`, `html-widgets`, `canvas`
- **검색, 공유 및 완성도 (10)**: `search`, `mentions`, `docs`, `radius`, `public-address`, `backup`, `preferences`, `translations`, `onboarding`, `debug`

## 4. 엄격한 엔지니어링 임계치 및 성능 예산

| 서브시스템 | 상수 / 지표 | 값 | 목적 |
| --- | --- | --- | --- |
| Session Worker | `WORKER_V8_FLAGS` (`install.ts:85-92`) | **`<= 55 MiB USS`** (undici WASM용 `--liftoff-only`, `--expose-gc`) | 개인용 하드웨어에서 세션당 1프로세스 구조를 실용화 |
| Session Worker | `IDLE_MS` (`server.ts:316`) / `SERVER_SILENCE_MS` / `FORCED_EXIT_MS` | `5 min` / `5 min` / `3 s` | 유휴 슬립, 고아 프로세스 자가 종료, 강제 종료 |
| Code Mode | `CODEMODE_HEAP_BYTES` (`worker.ts:193-204`) | **`64 MiB`** QuickJS WASI 스레드 | 스크립트 메모리 상한 제한; 사람 승인 대기 슬립 동안 스레드 종료 |
| Wire v5 | 스트리밍 토큰 / 2,000토큰 응답 | **23 B** (`binaryCodec`) 대 34 B (`textCodec`) 대 ~98 B (JSON 프레이밍); **~196 KiB → ~45–46 KiB** | 셀룰러 링크 환경에서의 컴팩트한 Delta `"a"` 스트리밍 |
| Wire v5 | 압축 및 비신뢰 링크 한도 (`part.ts:61`, `provider.ts:657,740`) | `> 16 KiB` raw deflate; 비신뢰 `child` 링크는 압축된 `call` 인자 거부(`hold.params`는 모든 곳에서 거부); **와이어 `16 MiB` / 디코딩 `64 MiB`** | 브라우저/TUI발 압축 해제 폭탄 차단(신뢰된 IPC는 무제한) |
| Wire v5 | 흐름 제어 윈도우 (`state` / 비신뢰 `call` / `event`) | **`K = 2`** / **`N = 10,000`** / **`32`** | 오래된 상태 누적 제로; `result`/`error` 전송 전 `state` 선행 플러시 |
| Chord Delta / Store | `PendingOps` 병합 / `rows` 청크 / `PROBES_PER_READ` (`skip.ts:34`) | **`10,000` ops** / **`100` rows/chunk** / **`8` probes** | 느린 옵저버 보호, 장기 락 및 프로브 폭주 방지 |
| Chord Hot Reload | `reloadDrainTimeout` / `unbound_long` (`host.ts:843-1185`) | **`5 s`** / **`5 s`** | 상한이 있는 `old: true` 배출 + `reload-cycle.ts` 즉시 순환 차단 |
| HTML Widgets | `pi.state` / `pi.send` / `pi.presence` (`frame.ts:142-156`) | `1 MiB` / `64 KiB` / `10 Hz` | 불투명 오리진(`origin === "null"`) 메시징 용량·빈도 제한 |
| Terminals | `MAX_AGENT_TERMINALS` (`tools-object.ts:47`) / 링 버퍼 / 종료 코드 | **에이전트 생성 최대 `8`개** / **`4 MiB`** / `CLOSE_ACCESS = 4409`, `CLOSE_FORBIDDEN = 4403` | 에이전트 터미널 생성 수 제한, 재시작 이후 생존 보장, 권한 강등과 철회 구분 |
| Transcript / Page Host | `KEEP_ROWS` / `STEP_ROWS` / `TRIM_PAST` / `BLOCK_LINES` / `HeldStore` | `30` / `10` / `100` / **`64`** (`code-colors.ts:50`) / **`30 s`** | 긴 스레드의 부드러운 스크롤과 깜빡임 없는 탭 전환 |

---

[Pi Roam 홈으로 돌아가기 →](/ko/pi-roam/) · [중국어 완역판 →](/zh-CN/pi-roam/)
