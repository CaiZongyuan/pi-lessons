---
title: "토폴로지, 55 MiB Worker, 제로 쿠키 인증, Secrets 및 Radius"
---

<div class="section-kicker">PI ROAM / CH 02 · TOPOLOGY, SECURITY & RADIUS</div>

# 토폴로지, 55 MiB Worker, 제로 쿠키 인증, Secrets 및 Radius

---

Pi Roam은 개인용 에이전트 호스트를 **Supervisor**, **Server**, **세션별 55 MiB Worker**, 그리고 **Rust 기반 `pi-env` 데몬**이라는 4개의 협력 계층으로 나누고, 이를 제로 쿠키 브라우저 인증, 대역 외(out-of-band) AES-256-GCM Secrets, Fail-Closed 방식의 Device Policy, 그리고 결합도 제로(zero-coupling) Radius 공유로 하나로 묶습니다.

## 1. 4계층 프로세스 토폴로지와 `startCheck`

```text
[브라우저 / macOS & Windows 네이티브 Apps / Radius Shell]
   ├── WebSocket /chord (subprotocol: ["pi-roam", "pi.token.<token>"])  ──▶ Chord Link
   ├── WebSocket /x/pi.terminals/attach/:session/:terminal              ──▶ 전용 PTY WS
   ├── Sandboxed <iframe> /x/pi.html-widgets/frame (opaque origin)      ──▶ postMessage 브리지
   └── HTTP /_pi-roam/* (compat /_p4/*), /x/<plugin>/*
          │
          ▼
[Supervisor (supervisor.ts)] ──monitors──▶ [pi-roam Server (server.ts)]
   │  lock: <data>/supervisor.sock            │  lock: <data>/server.sock (Win: Named Pipe + HMAC)
   │  log:  <state>/logs/server.log           │  store: <data>/server/store.sqlite + search.sqlite
   │  fail: <state>/start.json                │  runs: Chord HTTP / ObservedPlugins / World
          │                                          │
          │                                          ▼  IPC Link + Session({ session }) admitRoute
          │                                 [Session Worker (worker.ts)] (활성 세션당 1개)
          │                                    ├── store: <data>/workers/<session>/store.sqlite
          │                                    ├── budget: <= 55 MiB USS (WORKER_V8_FLAGS)
          │                                    ├── runs: Durable Harness + SessionObjects
          │                                    └── thread: codemode-worker.ts (QuickJS WASI 64 MiB)
          │                                          │
          ▼                                          ▼
[pi-env Daemon (Rust)]  (로컬 / SSH / Radius: 영구 PTY 및 원격 파일/명령)
```

### Supervisor 백오프 및 재시작 사전 게이트 (`supervisor.ts`, `start-check.ts`)

`supervisor.ts`는 Server가 IPC `{ kind: "listening", port }`를 방출했는지 추적해 잘못된 기동 설정과 런타임 크래시를 구분합니다.
- 종료 코드 `0`: 정상 종료. Supervisor도 함께 종료합니다.
- 서비스 개시 후 종료 코드 `75`(`RESTART_EXIT`): 백오프 없이 **즉시 재시작**합니다.
- 서비스 개시 후 크래시: `1s → 2s → 4s → … → 30s` 지수 백오프(`FIRST_DELAY_MS = 1000`, `LONGEST_DELAY_MS = 30_000`)를 적용하며 `60s`(`SETTLED_MS`) 동안 안정적으로 동작하면 초기화합니다.
- 서비스를 한 번도 개시하지 못한 채 종료: 즉시 종료하고 구조화된 `<state>/start.json`(`config | policy | sources | plugins | port | other`)을 기록해 잘못된 설정으로 인한 무한 부트 루프를 원천 차단합니다.
- 이전에 정상 실행된 적이 있는 상태에서의 기동 실패: 최대 `TRIES = 5`회(1/2/4/8/16s) 재시도하고 다음 정상 인스턴스에 `FAILED_STARTS`를 보고합니다.

제어된 재시작을 수행하기 전, **`apps/roam/src/start-check.ts`**는 다음을 검증합니다. (1) Device Policy가 오류 없이 파싱되는지, (2) `package-lock.json`이 `node_modules/.package-lock.json`과 일치하는지, (3) 어느 워크스페이스의 `dist/`도 `src/`보다 오래되지 않았는지, (4) `bin.ts --version`, `worker.ts`, `supervisor.ts` 드라이런이 모두 종료 코드 `0`으로 끝나는지, (5) 검사 도중 파일이 변경되지 않았는지 확인합니다. 어느 한 단계라도 실패하면 **실행 중인 Server는 재시작을 거부**하고 정확한 복구 명령을 반환합니다.

### 모든 Session Worker를 `<= 55 MiB USS` 이내로 유지하기

개인용 노트북에서도 세션별 프로세스 격리를 감당할 수 있는 핵심 비결은 **`apps/roam/src/install.ts:85-92`**의 **`WORKER_V8_FLAGS`**입니다.
- **`--liftoff-only`**: JavaScript가 아니라 **WebAssembly(`undici`의 HTTP 파서)**에 대한 V8 2단계 최적화 컴파일만 선택적으로 비활성화해 워커당 수 메가바이트의 컴파일된 Wasm 코드를 절약합니다.
- `--optimize-for-size`, `--max-semi-space-size=4`, `--gc-memory-reducer-start-delay-ms=8000`, `--managed-zone-memory`
- `--expose-gc`: 4000×3000 PNG 처리 같은 급증 직후 `pi-images`가 즉시 GC를 호출할 수 있게 합니다(실측 기준 43–44 MiB 대신 약 35 MiB로 안정화).

Worker는 `<cache>/workers` 컴파일 캐시를 마운트한 직후 환경 변수에서 `NODE_COMPILE_CACHE`를 즉시 제거해 에이전트 셸 명령이 캐시를 오염시키지 못하게 하며, `esbuild` 오버헤드 없이 동작하고 `SERVER_SILENCE_MS = 300_000`, **`IDLE_MS = 300_000`**(**`apps/roam/src/server.ts:316`**), `FORCED_EXIT_MS = 3000`의 세 가지 타이머에 따라 스스로 종료합니다.

### 로컬 명령 채널 (`local-socket.ts`, `local-pipe.ts`)

CLI 명령은 HTTP를 거치지 않고 비공개 로컬 채널을 통해 전달됩니다.
- **POSIX (macOS / Linux)**: `0700` 권한의 데이터 디렉터리에서 임시 소켓 생성 후 `server.sock`으로 원자적 `rename`을 수행합니다(경로 길이가 `MAX_SOCKET_PATH_BYTES`—macOS 103 B / Linux 108 B—를 초과하면 `DARWIN_USER_TEMP_DIR` 또는 `$XDG_RUNTIME_DIR` 내 짧은 심볼릭 링크로 폴백).
- **Windows**: 네임드 파이프 `\\.\pipe\pi-roam-<hash>`를 `<data>` 안의 무작위 `server.key`와 짝지어 사용합니다. CLI는 무작위 난스를 전송하고 명령을 보내기 전에 **Server로부터 유효한 HMAC 증명을 반드시 요구**하며(미증명 시 `unproven`), 이를 통해 로컬 파이프 선점(pipe-squatting) 공격을 차단합니다.

## 2. 제로 쿠키 토큰 인증, Secrets Vault 및 2계층 정책

브라우저 쿠키는 호스트 단위로만 격리될 뿐 **포트 단위로는 절대 격리되지 않으므로** 로컬의 아무 `localhost:3000` 개발 서버라도 `localhost:8799`에 대한 CSRF/유출 경로가 될 수 있습니다. 이 때문에 Pi Roam은 쿠키를 전면 금지합니다.

1. **탭별 토큰 고정**: 불투명(opaque) 토큰은 `localStorage`(`pi.sign-in`)에 저장되고 각 탭의 `sessionStorage`(`pi-roam.page-sign-in`)에 고정(pinning)됩니다.
2. **WebSocket 서브프로토콜 인증**: `/chord`는 `["pi-roam", "pi.token.<token>"]`으로 인증하며 Server는 `"pi-roam"`만 응답 에코합니다. 재연결 시에는 `Authorization: Bearer <token>` 헤더로 `GET /_pi-roam/signed-in`을 검증하고, `POST /_pi-roam/sign-out`은 `SignInLinks`를 통해 해당 로그인에 속한 연결만 닫습니다.
3. **10분 유효 해시 전용 링크 2종 vs. 협업자 초대 링크**:
   - **일회용 · 10분 유효 · 해시 전용 링크 2종**(해싱 직후 시크릿 폐기):
     - **Owner 링크**: `/_pi-roam/sign-in/owner/`(이 머신에서의 일회성 소유자 로그인).
     - **Device 링크**: `/_pi-roam/sign-in/link/`(`plugins/sign-in/device-link.ts:36`, `DEVICE_LINK_MS = 10 * 60_000`, 동일인의 다른 기기 연결).
   - **협업자 초대 링크(Collaborator Invite link)**(`/_pi-roam/invite/#<id>.<secret>`, `src/things/invites.ts:48`): 기본 유효 기간은 **7일**(설정 범위 **1분–90일**, **1회–무제한 사용**). 시크릿은 URL 프래그먼트 `#` 뒤에 놓여 HTTP 로그나 프록시에 절대 노출되지 않으며, Owner/Device 링크와 달리 Share 권한 보유자가 나중에 초대 링크를 다시 복사할 수 있도록 Server가 **해시와 함께 시크릿도 저장**합니다.

### 대역 외(Out-of-Band) AES-256-GCM Secrets (`plugins/secrets/`)

프로바이더 API 키와 OAuth 토큰은 Server SQLite 내부에 **AES-256-GCM**으로 암호화되어 저장되며, `ThingRecords`/`ThingCleanups`를 통해 Thing 생명주기에 결합됩니다. 마스터 키는 **`<data>` 외부 및 백업 범위 외부**에 보관됩니다.
- POSIX / 파일 볼트(`plugins/secrets/file-vault.ts:208`): **`<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`**(선행 점 1개, 디렉터리 `0700`, 파일 `0600`).
- macOS: `security` CLI를 통한 선택적 시스템 Keychain 연동(필요 시 온디맨드 읽기, 상주 평문 사본 없음)과 Crockford Base32 복구 키 내보내기 지원.
- **강력한 격리**: Session Worker와 에이전트 도구는 평문 Secrets를 **절대 읽을 수 없으며**, 특권 Server 기능이 대신 자격 증명을 주입합니다.

### Device Policy (Fail-Closed) > Pi Config (`src/config/`)

| 계층 | 플랫폼별 경로 | 신뢰 모델 및 실패 시 동작 |
| --- | --- | --- |
| **Device Policy** | Linux `/etc/pi/<file>` + `<stem>.d/*.json`<br>macOS `/Library/Application Support/Pi/...` 및 관리 선호 설정 `com.earendil.pi`<br>Windows `HKLM\SOFTWARE\Policies\Pi\Policy` | Root/관리자 소유; **Fail-Closed**(파싱 오류가 하나라도 있으면 기동 거부) |
| **Pi Config** | `<config>/pi.json`, `mcp.json`, `models.json`, `keybindings.json` | 사용자 소유; Nix / `home-manager` 읽기 전용 환경 호환(`chmod`를 절대 수행하지 않음) |

Device Policy는 Kind/Interface별 `policy.restrict`(`make`/`allow`/`deny`)와 `Global` 시드에 대한 `policy.value` + `lock: true`를 제공합니다. 이 설정은 모든 숨김 스위치와 Quiet Place를 관통하며 `checkLocks`를 통해 SQLite `tx.check` 내부에서 원자적으로 강제됩니다.

## 3. Radius를 통한 크로스 네트워크 공유 (`pi-server.host.v6`)

선택형 플러그인 `plugins/radius/`는 호스트 프로토콜 **`pi-server.host.v6`**(기존 `p2`의 v5 대체)을 사용해 로컬 Pi를 Radius에 연결하며, 다음 두 가지 불변식을 따릅니다(`apps/roam/docs/radius-sharing.md`).

1. **Pi가 결정하고 Radius는 미러링한다(Pi Decides, Radius Mirrors)**: Pi가 권한 부여의 유일한 진실 공급원(source of truth)으로 남으며, 변경이 발생할 때마다 `PUT /v1/servers/:id/access`(`{ users, admissions }`)로 전체 접근 테이블을 푸시합니다.
2. **채널 바인딩 로그인(Channel-Bound Sign-In)**: 중계되는 모든 연결은 클라우드에서 검증된 채널 신원(`owner`, `user`, `admission`, `joining` / `joiningUser`)을 동반합니다. Pi는 `pi.token`의 주체(principal)가 채널 신원과 엄격히 일치하는지 검증하므로 탈취된 토큰을 다른 Radius 채널에서 재전송(replay)할 수 없습니다. 익명 초대 수락 시에는 단일 수락 응답에 `x-radius-admit: <id>` 헤더를 첨부해 Radius 엣지와 Pi가 자격 증명을 원자적으로 발급합니다.

### 결합도 제로 경계: 3개 Chord 레지스트리 + 1개 Things 로컬 객체

기본 런타임과 `plugins/sign-in`은 Radius의 존재를 전혀 알지 못합니다(CI에서 `apps/roam/test/radius-boundary.test.ts`로 강제). 디커플링은 정확히 네 가지 계약을 통해서만 이루어집니다.
- **3개 Chord 레지스트리**: `PublicAddresses`, `PiRelays`, `RelayedIdentities`
- **1개 Things 계층 `local` 객체**: **`RolePersons`**(`apps/roam/src/things/contract.server.ts:1224`) — 워크스페이스 아래에서 역할을 보유한 사람들을 보고하는 World 기반 라이브 객체로, `plugins/radius`가 미러링할 접근 목록을 계산하는 데 사용합니다.

> **다음 장:** [3장: Things 계층과 World 엔진 →](/ko/pi-roam/ch03/things-and-world)

> **출처**: `apps/roam/src/install.ts`, `supervisor.ts`, `start-check.ts`, `server.ts`, `worker.ts`, `local-socket.ts`, `local-pipe.ts`, `src/config/`, `src/things/invites.ts`, `src/things/contract.server.ts`, `plugins/sign-in/device-link.ts`, `plugins/secrets/file-vault.ts`, `plugins/radius/`, `apps/roam/test/radius-boundary.test.ts`
