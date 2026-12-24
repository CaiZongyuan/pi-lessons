---
title: "Chord v2 커널, Delta, SQLite tx.check, Wire v5 및 핫 리로드"
---

<div class="section-kicker">PI ROAM / CH 01 · CHORD RUNTIME</div>

# Chord v2 커널, Delta, SQLite `tx.check`, Wire v5 및 핫 리로드

---

Pi Roam은 하나의 `Server` 프로세스, 세션별 여러 `Worker` 프로세스, 그리고 여러 `Browser` / 네이티브 데스크톱 창이라는 최소 세 개의 상주 환경에 걸쳐 동시에 동작합니다. **`@earendil-works/chord`**(`packages/chord/src/`)는 이들을 단일 **크로스 프로세스 라이브 객체 런타임** 아래로 통합하여, 44개 플러그인이 HTTP 라우트, WebSocket 재연결, 차분 계산, 접근 검사, 리로드 정리 로직을 일일이 직접 구현하지 않도록 합니다.

## 1. 계약(Contracts), 팩토리 원칙 및 객체 수명 주기

Chord의 모든 경계는 `@earendil-works/pi-schema`의 `eval` 없는 런타임 JSON Schema로 선언됩니다(`packages/chord/src/contracts/`).

- **`hostKind(name, params?)`**: 주소 지정이 가능한 호스트 유형입니다. Pi Roam은 원격 호스트 주소로 정확히 `Server()`와 `Session({ session })` 두 가지만 선언합니다.
- **`local(name, def)`**: 동일 호스트 내 객체 계약입니다. 매개변수가 없는 로컬 객체는 `host.load` 시 활성화되는 호스트 수명 싱글턴으로 동작하며(영속 문서/테이블을 소유하고 레지스트리에 기여), 매개변수가 있는 로컬 객체는 참조 카운트로 관리됩니다.
- **`remote(name, def)`**: `hostAddress`에 바인딩된 크로스 프로세스 / 네트워크 객체 계약으로, `(type, params, principalKey)` 조합으로 고유하게 주소 지정되고 참조 카운트로 관리됩니다.

계약은 `version`, 평탄한 스칼라 `params`, 상태 멤버(일반 상태, 수요 기반 `listOf`/`whileFollowed`, SQL `queries`, 인메모리 `ordered`, 읽기 전용 `cached`), `methods`, 파이어 앤 포겟 `events`, 구조적 스키마 `fingerprint`, 하위 호환 `evolve`/`accepts` 어댑터, 그리고 최대 60개의 비트마스크 컴파일 권한 `ticks`를 지원하는 선택적 `admission`을 선언합니다.

::: rule 팩토리 원칙 (packages/chord/docs/design.md §6)
Facet `setup`과 객체 팩토리는 **엄격하게 동기적이며 선언적이어야 합니다**. 팩토리는 `self.document`, `self.table`, `self.cache`, `self.get`, `self.registry`, `self.derive`, `self.open`, `self.onLive`, `self.job`, `self.events`, `self.contribute`만 등록할 수 있습니다. 모든 비동기 I/O는 `self.open` 또는 `self.job`에 두어야 합니다. 팩토리에 부수 효과가 전혀 없기 때문에 핫 리로드 시 영향을 받는 객체 그래프를 안전하게 드라이런할 수 있습니다.
:::

### Attempt 상태 머신, 두 가지 파킹(Parking) 및 실 펜스(Seal Fence)

```text
(get) ─▶ [admitting] ─▶ activating (parked on deps ─▶ open natives / follows / derives)
                               │
                               ▼
                             live ─▶ ending ─▶ ended
```

1. **Admission(`admitting`)**: `admission`이 정의된 `remote` 계약은 팩토리 *이전*에 `admit(params, principal, self)`를 실행해 반응형 `allow({ ...data, granted })` 또는 `deny(reason, message?)`를 반환합니다. 권한이 축소되면 Admission이 자동으로 재실행됩니다.
2. **Attempt 의존성 파킹 vs. 호출 파킹**:
   - **의존성 파킹(`packages/chord/src/host/dependencies.ts` + `attempt.ts`)**: 선언된 의존 대상이 `loading`, `failed { waiting }`, 또는 `failed { denied }` 상태일 때 Attempt는 파킹(대기)되며 **자신의 `readyTimeout`을 일시 정지합니다**(테이블 마이그레이션 도중에도 일시 정지). 덕분에 느린 상위 기동이 연쇄 타임아웃을 유발하지 않습니다. 미바인딩 의존성이 5초를 넘기면 `unbound_long`을 방출합니다.
   - **호출 파킹(`packages/chord/src/host/parked.ts`)**: `ParkedCalls`는 `loading` 상태 참조로 들어온 메서드 호출을 FIFO 순서로 큐에 대기시키며, 각 호출은 호출이 접수된 시점부터 갱신 불가한 자체 `readyTimeout` 기한을 유지합니다.
3. **크로스 링크 순환 탐지 및 스냅샷 보관 참조**: 활성화 체인은 신뢰 구간 최대 32홉에 걸쳐 UUIDv7 계보를 전달하며 순환이 감지되면 즉시 `invalid/cycle`로 실패합니다. 참조(`src/host/reference.ts`)는 객체가 `denied`, `failed`, 또는 `ended` 상태로 전이하더라도 항상 마지막 스냅샷을 유지해 프레임 도중 UI 크래시를 방지합니다.
4. **실 펜스(`src/host/call-chain.ts`)**: 권한 철회나 리로드로 Attempt가 봉인되면 미커밋 호출은 즉시 실패(`unavailable` / `forbidden/revoked`)하지만, **이미 `CallNode.commit`을 통과한 호출은 중단되지 않고 보호되어** 결과를 정상 전달합니다. 이를 통해 자기 권한 강등 이후 중복 쓰기 재시도가 발생하는 문제를 막습니다.

## 2. 7가지 Delta 연산, SQLite 스토어 및 `tx.check` 원자적 판정

이름이 지정된 문서(`self.document`, `design.md §9`)는 `self.tx(...)` 내부에서 변경되며 **7가지 Delta 연산**(`packages/chord/src/delta/`)으로 압축된 구조화 연산을 방출합니다.

| 연산 | 의미 | Pi Roam에서의 역할 |
| --- | --- | --- |
| `"s"` | 키 / 중첩 경로 설정 | 스칼라 필드, 상태 갱신 |
| `"d"` | 키 삭제 | 프로퍼티 제거 |
| `"a"` | **문자열 이어붙이기** | 이전 텍스트를 재전송하지 않고 **23 B LLM 토큰 스트리밍 구현** |
| `"t"` | **문자열 잘라내기** | 제자리 문자열 절단 / 스트리밍 롤백 |
| `"p"` | 배열 splice | `self.ordered` 목록의 증분 삽입/삭제 |
| `"m"` | **제자리 배열 재배치 / 순열 이동** | 파괴적 splice 및 재구축 없이 행 순서 변경 |
| `"r"` | 루트 교체 | 전체 초기화 또는 병합된 스냅샷 |

Chord는 **신뢰 기반 불변 소유권(Trusted Immutable Ownership)**(`apply-immutable-trusted.ts`: 구조적 공유 사용, 깊은 복사 없음, `Object.freeze` 없음) 방식으로 Delta를 적용합니다. 비동기 옵저버(`pi-durable`과 공유하는 `Watch<T>`)는 한 번에 한 배치씩 실행하면서 그사이 유입되는 편집을 `PendingOps`에 병합합니다. **대기 연산이 10,000건을 초과**하면 단일 `[["r", newest]]`로 축약해 느린 소비자로부터 메모리를 보호합니다.

### SQLite 테이블(`design.md §10`), 캐시 테이블 및 `tx.check`

내장 `node:sqlite`(및 Cloudflare Durable Objects 어댑터)를 기반으로 `defineTable` + `evolveTable`이 **단방향 전진(forward-only) 스키마 진화**(의도적으로 다운 마이그레이션 없음)를 강제합니다. `chord_tables`가 `(version, state, fingerprint)`를 고정하며, 즉시(eager) `rows` 마이그레이션은 `readyTimeout`을 일시 정지한 상태에서 **청크당 100행**씩 처리합니다. 모든 커밋은 실시간 증분 백업/동기화(`uploadSession`/`pullSession`/`foldSession`)를 지원하는 Outbox 항목을 함께 기록합니다.

읽기 속도를 희생하지 않으면서 TOCTOU 경합을 제거하기 위해 Chord는 네 가지 스토어 기본 요소를 결합합니다(`src/store/cache.ts`, `cache-commit.ts`, `live-query.ts`, `skip.ts`).

1. **선언적 메모리 캐시(`self.cache(table, opts)`)**: 활성 부분 집합(예: `where: { archivedAt: 0 }`)을 프로젝션, 문자열 인터닝, `byEq`/`byPrefix` 인덱스, `ordered` 뷰와 함께 메모리에 유지합니다.
2. **2단계 `tx.check((read) => ...)`**: 커밋의 1단계에서 동기적으로 실행됩니다. `read`는 **커밋된 캐시 테이블과 동일 커밋 그룹 내 앞선 단계의 미커밋 오버레이**를 함께 볼 수 있습니다. 도메인 거부 예외를 던지면 **호스트 객체를 `broken`으로 표시하지 않고** 커밋을 깔끔하게 중단합니다.
3. **커밋 내 발행(`self.subscribeCommit`)**: 쓰기 Promise가 resolve되기 *전*에 다중 테이블 파생 뷰(예: Pi Roam의 `World`)를 동기적으로 갱신하여 다음 마이크로태스크에서 쓰기 후 즉시 읽기(read-your-writes) 일관성을 보장합니다.
4. **`PROBES_PER_READ = 8`을 갖춘 라이브 SQL 쿼리(`packages/chord/src/store/skip.ts:34`)**: `tx.update`가 변경된 컬럼을 추적하므로 영향을 받지 않는 라이브 쿼리는 비용 0으로 건너뜁니다. 영향을 받는 쿼리도 전체 재쿼리로 폴백하기 전에 커밋당 최대 **8회 키 기반 SQL 프로브**만 수행합니다.

## 3. Wire v5 (`K = 2`) 흐름 제어, 압축 및 제로 파싱 릴레이

Chord는 `memoryLinkPair`, Node `ipcLink`(`serialization: "advanced"`), `webSocketLink` 위에서 `PROTOCOL_VERSION = 5`를 실행합니다(`packages/chord/src/link/binary.ts`, `part.ts`, `remote/provider.ts`, `remote/relay.ts`).

- **23 B 스트리밍 토큰**: 정렬된 계약 멤버 인덱스와 Delta `"a"`의 조합으로 스트리밍 토큰 하나를 `binaryCodec` 기준 **23 B**로 인코딩합니다(`textCodec`은 **34 B**, 전체 JSON 봉투 프레이밍은 **~98 B**). 이를 통해 **2,000토큰 응답 크기를 ~196 KiB에서 ~45–46 KiB로 줄입니다**. 원시 바이너리 블롭(`{"$bytes": i}`)은 Base64 팽창 없이 후속 프레임 세그먼트로 실려 전송됩니다.
- **압축 및 압축 해제 폭탄 방어(`part.ts:61`, `provider.ts:657,740-741`)**: 발신지(origin)는 `> 16 KiB` 크기의 JSON 파트를 동기적으로 원시 deflate 압축해 `DeflatedPart`로 만듭니다. 압축 해제 폭탄(decompression bomb)을 차단하기 위해 **비신뢰 `child` 링크(`role === "child"`, 브라우저 탭 및 TUI)는 인바운드 압축 `call` 인자를 거부**하며(압축된 `hold.params`는 **모든** 링크에서 거부), 신뢰된 IPC 링크에는 이 제한이 없습니다. 비신뢰 링크에는 또한 **`16 MiB` 와이어(`part`) / `64 MiB` 디코딩(`decoded`)** 상한이 강제됩니다.
- **제로 파싱 릴레이(`relay.ts`)**: 브라우저가 Server를 거쳐 Session Worker의 객체를 보유할 때, Server는 단조 증가 정수 `origin`을 부여하고 내부 `Part` 페이로드를 JSON 파싱이나 압축 해제 없이 그대로 중계합니다.
- **절전 인지 하트비트(`channel.ts`)**: 15초 ping / 30초 연결 해제 타이머는 OS 절전이나 GC 일시 정지로 인한 월클록(wall-clock) 점프를 차감합니다(*"프로세스의 멈춤은 침묵이 아니다(a pause of the process is no silence)"*).
- **`(link, origin)`별 ACK 기반 윈도우**:

| 트래픽 유형 | 윈도우 | 초과 시 동작 | 보장 |
| --- | --- | --- | --- |
| 상태 / 재바인딩(`state`) | **`K = 2`** | 피어 ACK까지 발신지 `PendingOps`에서 병합 | TCP / 프록시 버퍼에 낡은 백로그 0 |
| 메서드 호출(`call`) | 비신뢰: **`N = 10,000`**, 신뢰 IPC: 무제한 | FIFO 백프레셔 큐 | 클라이언트 호출 폭주 방지 |
| 파이어 앤 포겟(`event`) | **`32`** | 인코딩 전 폐기(`chord.events.dropped`) | 이벤트가 상태 전달을 지연시키지 않음 |

::: rule State-Before-Result 불변식 (결과 전 상태 선행 전송)
최초 `bound` 프레임과 메서드의 `result`/`error` 응답은 가득 찬 `K = 2` 상태 윈도우를 우회하지만, **`result`/`error`를 전송하기 직전에 프로바이더는 해당 `origin`에 대기 중인 모든 `state`를 먼저 플러시합니다**. 클라이언트는 불완전하게 찢어진 커밋이나 낙관적 UI 깜빡임을 결코 보지 않습니다.
:::

## 4. 4단계 `host.reload`, 클로저 롤백 및 기존 작업 배출(Drain)

`ObservedPlugins`(esbuild + V8 `CodeCache`, 유휴 시 자동 중지)가 갱신된 플러그인을 빌드하면, 호스트는 **`staging.ts`**, **`old-work.ts`**, 그리고 **`packages/chord/src/host/host.ts:843-1185`** 모듈을 조율해 4단계를 실행합니다.

1. **1단계 — 로드(Load)**: 갱신된 Facet을 독립적으로 평가합니다(Worker는 esbuild를 전혀 기동하지 않고 `createPluginRuntime`을 통해 사전 빌드된 번들을 실행합니다). 빌드/평가 실패는 기존 코드와 격리된 채 유지됩니다.
2. **2단계 — 동기 스테이징(Synchronous Staging)**: 기록용 `self`로 `setup`을 실행하고 영향을 받는 모든 객체의 팩토리를 드라이런합니다. **클로저 규칙(Closure Rule)**: 플러그인 A가 스테이징에 실패해 이전 버전으로 되돌아가면, 함께 갱신된 플러그인 B의 기록된 의존성이 구버전 A와 충돌할 때 B 역시 자동으로 롤백되며, 무관한 플러그인 C는 정상 적용됩니다.
3. **3단계 — 원자적 커밋(Atomic Commit)**: 제공 중인 계약 테이블, 레지스트리, Facet 기여분을 원자적으로 교체하고 대기 중인 미바인딩 hold를 깨웁니다.
4. **4단계 — 객체별 운명 결정 및 배출(Per-Object Fates & Drain)**:
   - 제거된 타입 → `ended`(보유자는 `not_served`에서 대기).
   - 실패 / 파킹 / 활성화 중인 객체 → `retried`.
   - 라이브 객체 → **`restarted`**: 기존 Attempt는 **`old: true` 작업**(커밋 시점에 진행 중인 호출 + `CallNode`를 통해 전파된 신뢰 하위 호출)이 모두 배출되고 후속 객체의 기록된 의존 대상이 준비될 때까지 계속 서비스합니다(상한 `reloadDrainTimeout = 5s`). **`packages/chord/src/host/reload-cycle.ts`** 모듈은 기존 작업이 새 객체를 기다리고 그 새 객체가 다시 해당 기존 Attempt를 기다리는 순환 대기를 상시 감시하여, 교착 상태가 발생하면 즉시 `unavailable/reload_cycle`로 끊어 냅니다.

브라우저 측에서는 React 훅(`packages/chord/src/react/hooks.ts`)이 번들 적용 뒤 의도적으로 두 번의 추가 플러시 커밋을 수행하여, React의 alternate fiber 트리가 퇴역한 플러그인 클로저에 대한 참조를 내려놓도록 합니다.

<LiveLab id="R.1" />

> **다음 장:** [제2장: 프로세스 토폴로지, 제로 쿠키 보안 및 Radius 공유 →](/ko/pi-roam/ch02/topology-security-radius)

> **출처**: `packages/chord/docs/design.md` §6/§9/§10, `packages/chord/src/host/host.ts`, `dependencies.ts`, `attempt.ts`, `parked.ts`, `staging.ts`, `old-work.ts`, `reload-cycle.ts`, `packages/chord/src/delta/`, `packages/chord/src/store/skip.ts`, `packages/chord/src/link/binary.ts`, `part.ts`, `packages/chord/src/remote/provider.ts`, `relay.ts`
