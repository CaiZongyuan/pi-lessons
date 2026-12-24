---
title: "Lesson 0: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로"
---

<div class="section-kicker">PI ROAM · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로

`Pi Agent`가 단일 프로세스 코딩 루프를 완성했고, `Pi Durable` + `pi-env`가 `SIGKILL`과 네트워크 단절을 극복했습니다. 그렇다면 Durable 엔진을 그대로 하나의 Node.js 서버에 올려 내 모든 프로젝트, 수십 개 세션, 커스텀 플러그인, 모바일 원격 접속을 전부 맡기면 어떻게 될까요?

이 레슨에서는 **단일 Durable 서버가 현장에서 무너지는 4가지 지점**을 짚고, Pi Roam `v1.11.0`(커밋 `a6f957f279`)이 Chord v2, 55 MiB 격리 Worker, Things/World 권한 엔진, 그리고 3개의 독립 브라우저 경계로 “1인 1 Pi” 플랫폼을 어떻게 완성하는지 4개의 인터랙티브 랩(`R.1`–`R.4`)과 함께 검증합니다.

> **먼저 짚고 가는 아키텍처 사실**
> `@earendil-works/pi-roam@1.11.0`은 **`pi-coding-agent`에 의존하지 않습니다**. `chord`, `pi-durable`, `pi-ai`, `pi-env`, `pi-codemode`, `pi-mcp`, `pi-schema` 위에 `server` / `worker` / `web` 3면(Facet)을 가진 **44개 내장 플러그인**으로 완전히 새로 조립되어 있습니다.

---

## Step 1 · 단일 Durable 서버가 무너지는 4가지 벽

하나의 Node.js 프로세스에 30개 세션과 브라우저 UI를 함께 올리면 네 가지 장애가 연쇄적으로 터집니다.

1. **30개 세션 동거의 메모리 폭발과 연쇄 OOM**: 한 세션에서 실험 중인 플러그인이 메모리를 새면, 나머지 29개 세션의 스트림과 작업까지 한꺼번에 죽습니다.
2. **`localhost` 쿠키 유출과 권한 침범**: 브라우저 쿠키는 호스트 단위로 공유되며 **포트를 구분하지 않으므로**, 같은 PC의 다른 로컬 개발 서버가 `localhost` 쿠키를 훔칠 수 있습니다. 게다가 모든 세션이 같은 권한 공간에 놓이면 한 세션의 에이전트가 전역 API 키나 상위 프로젝트 문서를 덮어쓸 위험이 생깁니다.
3. **플러그인 한 줄 수정에 전체 재시작**: 도구나 UI 플러그인을 한 줄 고칠 때마다 서버를 재시작해야 한다면 진행 중인 LLM 스트림, 파일 쓰기 RPC, 브라우저 입력 초안이 모두 날아갑니다.
4. **단일 WebSocket과 단일 오리진의 충돌**: 터미널의 메가바이트급 바이트 스트림, 느린 모바일 탭, 에이전트가 즉석에서 만든 비신뢰 HTML UI를 한 소켓·한 오리진에 섞으면 지연·화면 찢어짐·토큰 탈취가 한꺼번에 발생합니다.

이제 네 개의 계층으로 이 벽을 하나씩 돌파해 봅시다.

---

## Step 2 · 벽 #1 돌파: Chord v2 4단계 핫 리로드 (`old: true` 배출과 클로저 롤백)

플러그인 코드를 수정하고 `Apply`를 눌렀을 때 “깨진 플러그인만 격리하고, 실행 중인 RPC는 끝까지 보호하며, 정상 플러그인만 무중단 전환”하는 최소 골격이 Chord v2의 **`host.reload()`**(`packages/chord/src/host/reload-cycle.ts`, `staging.ts`, `old-work.ts`)입니다.

```ts
// Chord v2 4단계 핫 리로드의 핵심 골격 (의사 코드)
async function reloadCycle(host: ChordHost, nextBundles: PluginBundle[]) {
  // Phase 1: Load — Server 측 ObservedPlugins(esbuild)가 빌드한 번들을 평가
  const loaded = loadFacetsIsolatingErrors(nextBundles);

  // Phase 2: Synchronous Staging — 부수효과 없는 녹화용 self로 팩토리를 동기 드라이런
  // Closure Rule: A가 실패하면 동시 갱신 중 A에 의존 충돌하는 B도 함께 롤백 (무관한 C는 승격)
  const staged = stageWithClosureRollback(host, loaded);

  // Phase 3: Atomic Commit — 계약 테이블, 레지스트리, Facet 기여분을 단일 배치로 원자 전환
  host.commitRegistryAndContractsAtomically(staged);

  // Phase 4: Per-Object Fates — live 객체는 restarted로 전이
  // 구 Attempt는 old: true 작업(진행 중 RPC + CallNode 하위 호출)을 최대 5초 배출 후 종료
  await drainOldWorkThenActivateSuccessor(host, staged, { reloadDrainTimeoutMs: 5_000 });
}
```

또한 코어 소스(`src/`) 변경으로 실제 서버 재시작이 필요한 경우 **`apps/roam/src/start-check.ts`**가 사전 안전 게이트 역할을 합니다. Device Policy 유효성, lockfile 일치, `dist/` 최신성, `bin.ts --version` / `worker.ts` / `supervisor.ts` 시범 기동을 모두 통과하지 못하면 **기존 서버를 내리지 않고 온라인 상태를 유지**합니다. Supervisor(`supervisor.ts`) 역시 정상 재시작 코드 `RESTART_EXIT = 75`는 즉시 재기동하고, 비정상 크래시는 `1s → 30s` 지수 백오프(`SETTLED_MS = 60s` 안정 후 초기화)로 구분합니다.

브라우저 측 React 훅(`packages/chord/src/react/hooks.ts`)도 새 번들 적용 뒤 의도적으로 두 번 더 커밋을 플러시해 alternate fiber가 잡고 있던 구 플러그인 클로저 참조를 해제합니다.

아래 랩에서 2단계 스테이징 예외나 5초 초과 지연 호출을 주입해 클로저 롤백과 `old: true` 배출을 직접 실험해 보세요.

<LiveLab id="R.1" />

---

## Step 3 · 벽 #2 돌파: Things / World 권한 엔진과 `Rule (c)` 및 `here: true`

다중 사용자·다중 프로젝트 환경에서 “세션 에이전트는 자기 세션 문서는 자유롭게 편집하되, 상위 프로젝트 문서나 전역 설정은 절대 수정할 수 없으며, 대신 전역에 등록된 실행 머신은 사용할 수 있어야 한다”는 규칙을 플러그인마다 `if` 문으로 흩뿌리지 않고 어떻게 모델링할까요?

Pi Roam은 모든 자산을 `Global → Project → Session` 워크스페이스 트리 위의 **Thing**으로 표현하고 5단계 역할 사다리를 둡니다(`apps/roam/src/things/role-at.ts`, `rules.ts`).

```text
none  <  viewer  <  participant  <  editor  <  admin
```

이 모델의 핵심은 **`Rule (c)`**(`apps/roam/src/things/rules.ts:138-149`)와 **`here: true`**입니다.

| 규칙 | 발동 조건과 동작 | 보안상 이점 |
| --- | --- | --- |
| **`Rule (c)` 상한** | 하위 워크스페이스(`Session`)에서 조상 워크스페이스(`Project` / `Global`)의 Thing에 상속 접근하면 유효 역할을 자동으로 **`Participant`로 제한** (호출자가 해당 조상의 `Admin`이거나 명시적 Elevation이 있는 경우 제외) | 자기 세션에서 `Editor`인 세션 에이전트가 상위 공유 문서나 전역 설정을 원천적으로 변조할 수 없음 |
| **`here: true` 틱** | 호출자가 **현재 위치한 워크스페이스**의 제한 없는 역할 기준으로 평가되는 예외 틱 (예: `Global`에 등록된 `Machine`의 `Use` 틱) | 상위에 정의된 실행 머신을 세션 에이전트가 별도 예외 코드 없이 안전하게 사용 가능 |
| **임시 권한 상승 (Elevation)** | 에이전트가 `__ask_elevation`으로 사람에게 요청해 기간 한정 `Admin` 획득. 범위가 현재 세션보다 넓으면 **세션을 자동으로 `Private` 전환** | 다른 협업자가 승격된 에이전트에 무임승차하는 경로 차단 |
| **World 인메모리 엔진** | `ThingsStore`의 `tx.check`가 권한 검사와 SQLite 쓰기를 원자 결합하고, `World`가 제로 SQL `Gives` 인덱스를 유지. 미존재·숨김·권한 부족 모두 동일한 `denied` 반환(**Zero Existence Oracle**). 삭제 도중 병렬 호출은 `RunningCalls` 배출 후 정리 훅 재실행 | 존재 여부 열거 공격 차단 및 삭제 경합으로 인한 레코드 부활 방지 |

아래 랩에서 상속, `Private`, Quiet Place, `Rule (c)`, `here: true`, Device Policy 잠금을 조합해 권한 판정을 탐색해 보세요.

<LiveLab id="R.2" />

---

## Step 4 · 벽 #3 돌파: `<= 55 MiB` 격리 Worker, 제로 쿠키 인증, Code Mode 승인 슬립

세션마다 프로세스를 분리하더라도 프로세스당 250 MiB를 쓰면 개인 장비에서 버틸 수 없습니다. Pi Roam은 “열지 않은 세션은 깨우지 않는다”와 “깨어난 Worker는 55 MiB 안에 가둔다”는 이중 전략을 씁니다.

### 1. 제로 웨이크 사이드바와 `<= 55 MiB USS` Worker (`apps/roam/src/worker.ts`)

- 사이드바 목록 조회와 검색은 Server 측 미러만 읽으므로 **Worker를 단 하나도 깨우지 않습니다**.
- 실제로 열린 세션만 독립 Worker 프로세스로 포크되며, `WORKER_V8_FLAGS`(`--liftoff-only`, `--optimize-for-size`, `--max-semi-space-size=4`, `--gc-memory-reducer-start-delay-ms=8000`, `--managed-zone-memory`, `--expose-gc`), 전용 `NODE_COMPILE_CACHE`(기동 직후 환경 변수에서 즉시 제거), `esbuild` 무의존(`createPluginRuntime`), 그리고 **`IDLE_MS = 300_000`**(5분 유휴 시 자동 슬립) · `SERVER_SILENCE_MS = 300_000` · `FORCED_EXIT_MS = 3000` 제약으로 상주 메모리를 **`<= 55 MiB USS`** 이하로 묶어 둡니다.

### 2. 제로 쿠키 인증, Secrets Vault, Fail-Closed Device Policy

- **제로 쿠키**: 로그인 토큰은 `localStorage`(탭별로 `sessionStorage`에 고정)에 저장하고, `/chord` 접속 시 WebSocket 서브프로토콜 **`["pi-roam", "pi.token.<token>"]`**로 전달합니다. 로그아웃 시 `SignInLinks`가 해당 로그인 세션의 연결만 정밀 차단합니다.
- **Secrets Vault**: API 키와 OAuth 토큰은 **AES-256-GCM**으로 암호화하며, 마스터 키는 데이터 디렉터리 외부의 `0700`/`0600` 경로(macOS는 Keychain)에 분리 보관합니다. **Session Worker와 에이전트는 평문 Secrets에 절대 접근할 수 없습니다**.
- **Device Policy**: `/etc/pi/`, macOS 관리 선호 설정, Windows 레지스트리의 관리자 정책은 파싱 실패 시 **Fail-Closed**로 기동을 거부하고, `lock: true` 항목은 `tx.check`를 통해 SQLite 커밋 직전에 원자 거부됩니다.

### 3. Acting / Shaping과 64 MiB QuickJS Code Mode 승인 슬립

Worker 내부 Durable Harness(`plugins/harness/`)는 대상 Thing을 다루는 상시 도구 **Acting(`thingTools`)**과 워크스페이스 권한 변화에 따라 도구·프롬프트·`beforeTool` 게이트를 동적으로 재조립하는 **Shaping(`thingHarness`)**을 구분합니다.

Code Mode(`src/codemode-worker.ts`)는 **`CODEMODE_HEAP_BYTES = 64 MiB`** 힙 상한의 QuickJS WASI 스레드를 지연 기동합니다. 스크립트 실행 중 `beforeTool` 승인 대기(`RequestSettled`)로 모든 중첩 도구가 `sleeping`에 들어가면 **QuickJS 스레드와 Session Worker가 아예 종료되어 메모리를 반환**하고, 몇 시간 뒤 사람이 승인하면 완료된 단계는 Durable 로그에서 결정론적으로 리플레이한 뒤 승인된 지점부터 이어서 완료합니다.

아래 랩에서 55 MiB Worker 기동/슬립, Acting/Shaping, Code Mode 승인 휴면과 결정론적 리플레이를 조작해 보세요.

<LiveLab id="R.4" />

---

## Step 5 · 벽 #4 돌파: Wire v5 `K=2` 우회, 불투명 HTML Widgets, `pi-env` 영구 PTY

마지막으로 브라우저 탭과 Pi Roam 사이에 놓인 **3개의 독립 통신·보안 경계**를 정리합니다.

| 채널 | 엔드포인트 / 구현 | 핵심 불변식 |
| --- | --- | --- |
| **1. Chord Wire v5 제어·상태 링크** | `WS /chord`<br>(`packages/chord/src/remote/provider.ts`, `relay.ts`) | 멤버명 인덱스 인코딩(LLM 토큰 1개 ~23 B vs JSON ~196 B), 네이티브 `{"$bytes": i}`, Server의 제로 파싱 `origin` 중계. `(link, origin)`별 `state` 윈도우 **`K = 2`**(초과 갱신은 `PendingOps`로 병합), `call` `N = 10,000`, `event` `32`. **우회 불변식**: 최초 `bound`와 RPC `result`/`error`는 `K = 2` 창을 우회하지만, **전송 직전에 대기 중인 `state`를 반드시 먼저 강제 플러시**하므로 UI가 과거 상태로 깜빡이는 찢어짐이 없음 |
| **2. 샌드박스 HTML Widgets** | `<iframe> /x/pi.html-widgets/frame`<br>(`apps/roam/plugins/html-widgets/`) | 엄격한 CSP + `sandbox allow-scripts allow-modals`(`allow-same-origin`을 의도적으로 제외해 **`origin === "null"` 불투명 오리진** 강제). `localStorage`의 `pi.token`에 원천 접근 불가. 2단계 `postMessage`로 Chord Delta 엔진을 주입하며 `pi.state`(1 MiB, Flight Ordering으로 낙관적 갱신 이중 적용 차단), `pi.presence`(10 Hz), `pi.send`(64 KiB)만 노출 |
| **3. 영구 PTY 터미널 채널** | `WS /x/pi.terminals/attach/:session/:terminal`<br>(`apps/roam/plugins/terminals/`) | 실제 PTY는 대상 머신의 Rust **`pi-env hold`**(4 MiB 링 버퍼)가 보유해 브라우저 종료, 플러그인 핫 리로드, Worker 크래시, Server 재시작 이후에도 그대로 생존. 브라우저는 **`libghostty-vt` WASM**과 바이트 단위 `ACK_BATCH`로 렌더링하며, `Machines` 권한이 `Use` → `Read`로 강등되면 즉시 `CLOSE_ACCESS`로 쓰기 연결을 닫고 읽기 전용 모드로 재연결. 원격 공유는 Radius **`pi-server.host.v6`** 채널 바인딩 인증 사용 |

아래 랩에서는 Wire v5 `K=2` 우회 플러시, 불투명 오리진 HTML Widget의 `postMessage` 플라이트, 크래시를 견디는 `pi-env` PTY 세 경계를 한눈에 실험할 수 있습니다.

<LiveLab id="R.3" />

---

## 세 권을 관통하는 하나의 결론

15줄 `stream()`에서 출발해 60줄 `Mini-Pi`, 40줄 원자 `commit(tx)` + 부수효과 샌드위치, Rust `pi-env` 데몬, 그리고 Chord v2 + 55 MiB Worker + Things/World 기반 Pi Roam까지 돌아보았습니다. **어느 계층에도 불필요한 장식은 없습니다.** 모든 추상화는 바로 앞 단계가 실제 운영에서 부딪힌 정확한 실패 조건을 해결하기 위해 존재합니다.

- 이 책의 로드맵으로 → [Pi Roam 홈](/ko/pi-roam/)
- 전 6장 상세 레퍼런스 (중국어 간체 완역판) → [`/zh-CN/pi-roam/`](/zh-CN/pi-roam/)
- 라이브러리 홈 (6단계 `LAB Z.0` 체험) → [Pi 기술 라이브러리](/ko/)
- 한국어 심화 챕터 번역에 참여하기 → [번역 및 기여 가이드](/ko/contributing)

> **Sources:** `packages/chord/src/host/reload-cycle.ts`, `packages/chord/src/host/staging.ts`, `packages/chord/src/remote/provider.ts`, `packages/chord/src/remote/relay.ts`, `apps/roam/src/supervisor.ts`, `apps/roam/src/start-check.ts`, `apps/roam/src/worker.ts`, `apps/roam/src/things/rules.ts`, `apps/roam/src/things/world.ts`, `apps/roam/plugins/harness/codemode.ts`, `apps/roam/plugins/html-widgets/frame.ts`, `apps/roam/plugins/terminals/attach.ts`
