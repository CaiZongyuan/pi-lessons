---
title: "Ch 11 · Chord v2 통합과 Rust @earendil-works/pi-env 데몬"
---

<div class="section-kicker">PI DURABLE · CH 11 · CHORD v2 & PI-ENV DAEMON</div>

# Ch 11: Chord v2 통합과 Rust `@earendil-works/pi-env` 데몬

## Watch It Break: Durable 엔진을 단일 로컬 프로세스 바깥으로 확장하기

이제 Durable 엔진은 SQLite 위에서 임의의 `SIGKILL`을 견뎌 냅니다. 그렇다면 이 엔진을 실제 멀티 머신 개인용 플랫폼([Pi Roam](/ko/pi-roam/))의 중추로 사용해 봅시다.

1. **상태 중복과 트랜잭션 분단**: 플랫폼에는 Chord v2 위의 라이브 UI/워크스페이스 객체가 있는 *동시에* Pi Durable 쪽에는 대화 상태가 존재합니다. 이 둘이 서로 다른 SQLite 데이터베이스와 별개의 동기화 로그에 쓰기를 수행하면, 플러그인 리로드가 실행 중인 태스크와 경합하고 백업도 일관성이 깨진 두 개의 스냅샷으로 갈라져 버립니다.
2. **취약한 원격 실행**: 임시방편적인 `ssh host "bash -c ..."` 방식으로 도구를 실행하면 Wi-Fi가 잠깐만 끊겨도 즉시 죽어 버리고, 재시작할 때마다 원격 개발 서버와 `vim` PTY가 날아가며, Windows에서는 고아 손자 프로세스가 누수되고, 인바운드 포트를 열지 않는 한 사내 NAT 뒤에 있는 비공개 내부 HTTP/stdio MCP 서버에는 아예 닿을 수 없습니다!

Pi `v1.11.0`은 **3개의 명확한 Chord v2 통합 접점(seam)**과 **18,480줄짜리 Rust `@earendil-works/pi-env` 데몬**으로 이 두 가지 문제를 깔끔하게 해결합니다.

---

## 1. Chord v2와의 3가지 통합 접점

`v1.11.0`에서 `@earendil-works/chord`는 10배 이상 커지며(**85,749 LOC**) 완전한 라이브 객체, 델타 스토어, 4단계 핫 리로드 런타임으로 성장했습니다. 내부 구현을 뒤엉키게 두는 대신, `pi-durable`은 **3개의 명시적 접점**(그리고 공용 유틸리티 하위 경로 `@earendil-works/chord/{context,delta,output,sqlite,telemetry-sqlite}`)을 통해 Chord v2와 맞물립니다.

| 통합 접점 | 소스 파일 | 정확한 메커니즘 |
| --- | --- | --- |
| **1. `StoreStorage`** | `packages/durable/src/storage/store/storage.ts` | `ChordStore` 내부에 배타적인 `owner` 네임스페이스를 확보해 모든 Durable 테이블(`Conversations`, `Entries`, `EntryHeads`, `RecordIds`, `Submissions`, `Tasks`, 문서)을 저장합니다. Durable 그룹 커밋을 **`ChordStore.commitSeries(...)`**에 곧바로 매핑하고(단일 통합 SQLite 트랜잭션 + Outbox 로그!), `Storage.publishing()`을 Chord의 `batch.within(...)`에 연결해 관측 중인 모든 Chord 객체가 하나의 원자적 발행 배치 안에서 갱신되도록 합니다. |
| **2. `registryReader()`** | `packages/durable/src/harness/registry-reader.ts` | Chord의 반응형 `RegistryValue<RegistrySnapshot>`을 Durable의 `RegistryReader`(`snapshot()` + 동기 `subscribe()`)로 어댑팅합니다. Chord가 4단계 플러그인 핫 리로드를 마치는 바로 그 순간, Durable Harness는 정확히 같은 호스트 배치 안에서 새 도구, 훅, 프롬프트 섹션을 받아들입니다. |
| **3. `Observer<T>` 브리지** | `packages/durable/src/harness/` + `@earendil-works/chord/watch` | 동기식 `observeDoc` / `observeConversation` / `observeTaskGraph` / `observeCommits`가 **이중 버퍼링 없이** Chord의 `self.follow` / `whileFollowed`에 직접 데이터를 공급하며, 10,000-op `PendingOps` 병합기를 그대로 공유하고 기반 Session이 닫히면 즉시 `failed` 종료를 방출합니다. |

---

## 2. Rust `@earendil-works/pi-env` 데몬 (`18,480` Rust LOC + `3,591` TS LOC)

`@earendil-works/pi-env`(`packages/env/daemon/src/`, Rust 파일 53개)는 취약한 SSH 기반 셸 배관을 3종의 `ExecutionEnv` 클라이언트를 지원하는 단일 자가 배포형 크로스 플랫폼 Rust 바이너리로 대체합니다.
- **`RemoteExecutionEnv`**: SSH(SHA-256 자동 배포, 엄격한 `knownHostsFile`, `controlPath`를 갖춘 `connectSsh`) 또는 Radius 릴레이 전송 계층을 통해 원격 `pi-env serve`와 통신합니다.
- **`LocalExecutionEnv`**: 로컬 `NodeExecutionEnv`와 로컬 `pi-env`를 결합해 Rust 속도의 `.gitignore` 인식 `listFiles()`(`ignore` 크레이트)와 밀리초 단위 퍼지 검색 `openFileSearch()`(`nucleo-matcher`)를 제공합니다.
- **`DaemonCommandsExecutionEnv`**(`v1.11.0`): 로컬 파일 작업은 Node를 거치게 하면서 모든 자식 명령 실행은 로컬 `pi-env` 내부에서 처리합니다 — Windows Job Objects가 고아 손자 프로세스 누수를 원천 차단하므로 **Windows에서 강력히 권장**됩니다.

### 바이너리 프레이밍 v1 (`packages/env/docs/protocol.md`)
1. **동기화 핸드셰이크**: 데몬이 먼저 `PI-ENV <token>\n`을 출력하므로, 클라이언트는 바이너리 프레이밍이 시작되기 전의 임의 `.bashrc` / MOTD 배너 잡음을 깨끗이 버릴 수 있습니다.
2. **13바이트 빅엔디언 프레임 헤더** (최대 프레임 크기 16 MiB):
   ```text
   | u32 length | u8 type (1=req, 2=res, 3=err, 4=evt, 5=cancel, 6=ping) | u32 id | u32 jsonLen | UTF-8 JSON | raw payload |
   ```
3. **우선순위 스케줄링 및 생존 감시 워치독**: 제어 응답, 오류, ping, `watch` 이벤트가 대량 stdout을 **선점(preempt)**하며, 64 KiB를 넘는 페이로드는 출력 뒤로 양보하고, 스트림당 4 MiB 백프레셔가 적용됩니다. 또한 **5초 ping / 30초 무응답 시 자동 종료(셀프 킬)**로 네트워크 단절 후 원격 좀비 데몬이 남는 문제를 막습니다.
4. **기능 협상 (`hello.features`)**: `listFiles`, `process`, `fsyncdir`, `search`, `pty`, `keptPty`, `forwards`, `http`와 함께 `hello.exe` 및 `hello.dataHome`을 동적으로 광고합니다.

### `serve` / `agent` / `http` 기능 분리와 핵심 역량

| 하위 명령 / 모드 | 실행 대상 | 핵심 엔지니어링 세부 사항 |
| --- | --- | --- |
| **`pi-env serve --token <hex>`** | 주 다중화 RPC 데몬 (FS, `fsyncdir`, `nucleo-matcher` 검색, `exec`, `openProcess`, PTY) | Linux에서는 `pidfd`로 전체 프로세스 그룹을 종료합니다. **Windows**에서는 **`PI_BASH_COMMAND`** 환경 변수 전송(8 KB `argv` 한계 회피), **Windows Job Objects**(고아 손자 프로세스 0), 그리고 내장 **Microsoft ConPTY**(최초 실행 시 Tools 디렉터리의 `conpty-<hash>`에 `conpty.dll` + `OpenConsole.exe` 압축 해제)를 사용합니다. `openProcess()`는 `pi-mcp`의 `PipeTransport`에 곧바로 연결되어 원격 stdio MCP를 구동합니다! |
| **`pi-env hold`** | 영구 대화형 PTY(`keep: true`)를 위한 분리된 키퍼 프로세스 | 연결 끊김, 서버 재시작, 워커 강제 종료를 견뎌 내는 **4 MiB 순환 출력 링 버퍼**를 유지합니다(`ptyAttach` / `ptyList` / `ptyClose`). |
| **`pi-env http --token <hex>`** | 로컬/원격 HTTP 캐리어 (`openHttp()` / `connectionFetch()`) | 1 MiB `httpCredit` 흐름 제어, 64슬롯 keep-alive 풀, OS 루트 CA 저장소를 제공하여, 수동 SSH 터널 없이도 로컬 에이전트와 MCP OAuth가 원격 머신의 비공개 내부 API를 투명하게 호출할 수 있게 합니다. |
| **`pi-env agent`** (`install \| enroll \| status \| uninstall \| paths`) | 아웃바운드 **Radius 리버스 릴레이** (`pi-server.host.v5`) | **열린 인바운드 포트 0개, SSH 불필요!** `rustls` + `aws-lc-rs` 위에서 하이브리드 양자 내성 키 교환 **`X25519MLKEM768`**을 사용하는 영구 아웃바운드 WebSocket을 유지하며, 환경 채널과 공개/비공개 HTTP+WS 포트 포워딩을 다중화합니다. `systemd-user` / `launchd` / `schtasks` / `termux`로 네이티브 관리됩니다. |

---

## 3. Linux의 하드코딩된 비-XDG 경로 (`packages/env/docs/paths.md`)

::: rule 핵심 불변식 (pi-env가 Linux에서 $XDG_*를 의도적으로 무시하는 이유)
**Pi Roam**은 Linux에서 `$XDG_CONFIG_HOME`, `$XDG_DATA_HOME`, `$XDG_STATE_HOME`, `$XDG_CACHE_HOME`을 존중하지만, **`pi-env`는 Linux에서 어떤 `XDG_*` 변수도 명시적으로 읽지 않습니다**!
Linux 경로는 **항상** `$HOME` 기준으로 하드코딩됩니다.
- 데이터(등록 정보, 자격 증명, 설치된 바이너리): **`~/.local/share/pi/env`**
- 상태(`agent.log`, `status.json`): **`~/.local/state/pi/env`**
- 배포된 SSH 바이너리(`pi-env-<hash>`): **`~/.local/share/pi/tools`**
- 업로드(`uploads/<session>`): **`~/.local/share/pi/uploads/<session>`**

**왜 그럴까요?** `pi-env` 명령은 대화형 로그인 셸, 비대화형 `ssh host command` 세션, `cron`, `systemd-user` 서비스 관리자 등 여러 환경에서 호출되는데, 이들은 흔히 서로 다른 `XDG_*` 변수를 설정하거나 아예 설정하지 않기 때문입니다! `$HOME` 기준으로 하드코딩해 두면 어떤 경로로 호출하든 **정확히 동일한 머신 등록 정보**를 찾게 됩니다(한 셸에서 실수로 중복 등록해 놓고 다른 셸에서 제거에 실패하는 사고를 막습니다). *(Windows에서는 `%LOCALAPPDATA%\Pi\{env,logs\env,tools,uploads}`가 한 사용자의 모든 프로세스에서 일관되므로 `LOCALAPPDATA`를 존중하며, macOS에서는 항상 `~/Library/Application Support/Pi/{env,tools,uploads}`와 `~/Library/Logs/Pi/env`를 사용합니다.)*
:::

---

## Try Breaking This

1. **왜 `pi-env serve`에는 30초 자동 종료(셀프 킬)가 있고 `pi-env hold`에는 없을까요?**: SSH 세션 도중 노트북의 Wi-Fi가 2분 동안 끊기면, 임시 `pi-env serve` 프로세스와 실행 중인 `pnpm dev` 서버를 붙잡고 있는 분리된 `pi-env hold` PTY에는 각각 어떤 일이 벌어질까요?
2. **Linux 비-XDG 규칙 검증하기**: Linux 장비에서 `XDG_DATA_HOME=/tmp/alt pi-env enroll`을 실행했다고 가정해 봅시다. `pi-env`는 등록 파일을 어디에 기록하며, `pi-env paths`를 실행하면 어떤 결과가 나올까요?
3. **3부작 여정 완성하기**: 이제 단일 에이전트 루프([Book 01 · Pi Agent](/ko/pi-agent/)), 크래시 안전 영구 상태 + 원격 Rust 실행(Book 02 · Pi Durable), 그리고 Chord v2 통합까지 모두 갖추었습니다. 이제 **[Book 03 · Pi Roam](/ko/pi-roam/)**으로 넘어가 이 모든 조각이 어떻게 44개 플러그인, 55 MiB 워커 기반의 개인용 에이전트 OS로 조립되는지 확인해 보세요!

> **출처**: `packages/durable/src/storage/store/storage.ts`, `packages/durable/src/harness/registry-reader.ts`, `packages/env/docs/{protocol,http,agent,paths}.md`, `packages/env/src/index.ts`, `packages/env/daemon/src/`.
