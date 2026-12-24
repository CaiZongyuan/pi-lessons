---
title: "Things 계층, Rule (c) 대 here: true 및 World 엔진"
---

<div class="section-kicker">PI ROAM / CH 03 · THINGS & WORLD ENGINE</div>

# Things 계층, Rule (c) 대 `here: true` 및 World 엔진

---

44개 플러그인이 서로 호환되지 않는 44가지 상속 계층과 ACL 테이블을 제각각 만들게 두는 대신, Pi Roam은 통합된 **Things 계층**(`apps/roam/src/things/`, 코어 패싯 `pi.things` 제공)을 구축하고 이를 Chord 커밋에 직접 연결된 **`World`** 인메모리·제로 SQL 인가 엔진과 짝지어 운영합니다.

## 1. 워크스페이스 트리, 상속/덮어쓰기 및 협업 텍스트

- **워크스페이스(Workspace)**: `PI_WORKSPACE`(저장명 `"Root"`, `src/things/names.ts`를 통해 **`Global`** 이름으로 표시)를 루트로 하는 트리 구조로, 보통 `Global → Project (pi.coding.project) → Session (pi.sessions.session)` 형태를 이룹니다. 워크스페이스 종류는 `leaf: true`(자식 없음), `agent: true`(자율 에이전트 호스팅), 그리고 `making`(워크스페이스와 같은 커밋 안에서 `fixed` 또는 `starter` Thing을 원자적으로 생성)을 선언할 수 있습니다.
- **Thing, Kind 및 Interface**: 모든 엔티티는 하나의 워크스페이스와 하나의 `Kind`(`<plugin>Plugin.thing`)에 속합니다. 여러 Kind가 공통 `Interface`(`Machine`, `ModelProvider`, `AgentTools`, `Vault`)를 구현할 수 있어 자동 플러그인 탐색이 가능합니다.

조상 워크스페이스에서 아래로 흐르는 상속은 **`accessHere`**(**`apps/roam/src/things/rules.ts:88-105`**)가 평가합니다.

| 모드 / 속성 | 해석 규칙 | 예시 |
| --- | --- | --- |
| **Additive** (기본값) | 워크스페이스당 여러 인스턴스 허용. `hideThing`으로 명시적으로 숨기지 않는 한 모든 조상 Thing이 아래로 흘러 내려옴 | Markdown 문서, 프롬프트 지침, 로그인 정보 |
| **Override (`override: true`)** | 워크스페이스당 최대 1개 인스턴스 허용. 가장 가까운 숨겨지지 않은 인스턴스가 우선함. **핵심 규칙**: 조상의 Override Thing을 명시적으로 숨기면 이 워크스페이스와 그 하위에서 **해당 Kind 전체가 차단**되며, 더 상위의 조상으로 폴백**하지 않음** | `pi.tools.coding`, `AGENTS.md`, 스킬, 세션 기본값 |
| **Quiet Place (`showsThings: false`)** | 조상으로부터 일반 상속되는 Thing을 차단함 | 격리된 프로젝트, 게스트 샌드박스 |
| **Locked Seed (`policy.value` + `lock: true`)** | 관리자 Device Policy 시드로, **모든 `hideThing` 스위치와 Quiet Place를 관통함** | 엔터프라이즈 감사 도구, 잠긴 모델 정책 |

재사용 가능한 수명 주기 패턴으로 상용구 테이블을 없앱니다. **`seed`**(`Global`의 싱글턴), **`keyed`**(`thingIdFor`를 통한 결정론적 UUIDv5로 엔티티를 재생성해도 참조가 다시 연결됨), **`kept`**(`kept.ts` / `keep-from-file.ts`가 설정 세대 펜스로 `pi.json`/`mcp.json` 같은 디스크 파일과 동기화), 그리고 **`thingValue`**(별도 SQLite 테이블 없이 다루는 버전 관리 JSON 문서)가 여기에 해당합니다.

사람과 에이전트가 문서를 동시에 편집하는 환경(`plugins/markdown-documents`)을 위해 Things 계층은 CRDT 계보의 **`TextServer`** 공유 텍스트 엔진을 제공합니다. 툼스톤 오버헤드가 **`25% + 16 KiB`** 초과 시 자동으로 **접기**(fold)를 수행하며(`KEEP_MEMBERS = 1024` 유지), 편집을 따라 이동하는 **`TextAnchor`** 마커를 유지해 인라인 댓글이 편집을 거쳐도 제자리에 고정되도록 합니다.

## 2. Party, 역할 사다리, Rule (c) 대 `here: true` 및 임시 권한 상승

Party는 `{ kind: "person" }`, `{ kind: "group" }`, 그리고 **`{ kind: "agent", session }`** 세 가지 형태를 가지며, 이로써 각 세션의 에이전트가 5단계 역할 사다리(`src/things/role-at.ts`, `rung-table.ts`, `thing-rung.ts`) 위의 일급 주체가 됩니다.

```text
none  <  viewer  <  participant  <  editor  <  admin
```

역할은 아래로 상속되지만, 워크스페이스가 **`Private`** 상태로 표시되면 **`admin`을 제외한 모든 상속 역할이 차단**됩니다.

### Rule (c) (`thing-rung.ts:41-50`) 대 `here: true` (`rules.ts:147-156`)

어떤 Party가 **자손** 워크스페이스를 *거쳐* **조상** 워크스페이스의 Thing에 접근할 때(예: `Session` 안에서 `Project`나 `Global`의 Thing에 접근할 때), 정확한 유효 권한은 다음 두 함수가 결정합니다.

1. **Rule (c) — `thingRole` (`apps/roam/src/things/thing-rung.ts:41-50`)**:

<<< @/snippets/pi-roam/rule-c.ts

   Rule (c)는 조상 Thing에 접근하는 **자손 `Editor`**(사람 또는 세션 에이전트)의 권한을 **`Participant`** 수준으로 상한 제한합니다(단, 해당 Party가 조상 자체에 이미 보유한 더 높은 `home.role`이나 명시적 Elevation은 그대로 유지됩니다). 세션 에이전트는 자기 세션의 `Editor`이므로 세션 산출물은 자유롭게 편집할 수 있지만, `Project`/`Global` 문서와 설정에서는 자동으로 `Participant`로 낮춰집니다. 하위 프로젝트에만 `Editor` 권한을 받은 협업자 역시 똑같은 안전장치의 적용을 받습니다.
2. **`here: true` 틱 — `ticksThrough` (`apps/roam/src/things/rules.ts:147-156`)**:
   일부 기능은 상한이 걸린 조상 역할이 아니라 호출자가 **자손 워크스페이스에서 가진 제한 없는 역할**을 반영해야 합니다. 대표적인 한 쌍이 `Machine`(`plugins/environments/contract.ts:41-48`)에 자리합니다.
   - **`Machine.use`**: `{ for: "people", atLeast: editor, here: true }` — `Project`나 `Session`에서 `Editor`인 사람이 Rule (c)에 의해 머신 Thing 자체에서는 `Participant`로 제한되더라도, `Global`에 등록된 머신을 여전히 **사용**(터미널/명령 실행)할 수 있게 합니다.
   - **`Machine.work`**: `{ for: "agents", atLeast: viewer }` — 에이전트는 상속된 머신에서 작업하는 데 `Viewer`만 있으면 되므로 `here: true`가 필요하지 않습니다.
   (대상 Thing에 대한 Party의 해석된 역할이 `none`이면 `here: true` 틱도 아무 권한을 부여하지 않습니다.)
3. **임시 권한 상승 (Temporary Elevations, `src/things/elevations.ts:53-57`)**:
   에이전트가 정당하게 조상 설정을 수정하거나 플러그인을 설치해야 할 때는 **`pi__things__workspace__ask_elevation`** 도구를 호출합니다. 사람이 승인하면 임시 `Admin` 권한이 부여됩니다(기간 제한 또는 Take back으로 철회 가능). **자동 격리**: `elevations.ts:53-57`이 **에이전트**(`party.kind === "agent"`)에게 자기 세션 바깥/상위로의 권한 상승을 허용하면, `closeOutside(...)`가 같은 트랜잭션 안에서 해당 세션을 원자적으로 **`Private`** 상태로 표시해 다른 협업자가 승격된 에이전트에 무임승차할 수 없도록 막습니다.

## 3. `World` 엔진: 제로 SQL 허용 판정과 제로 존재 오라클

`ThingsStore`(`src/things/store.ts`)는 모든 Things 테이블의 **유일한 쓰기 주체**로, 모든 변경을 Chord의 동기 **`tx.check`** 내부의 `guarded(...)`로 감싸 인가, Device Policy 잠금(`checkLocks`), SQLite 쓰기가 단 하나의 원자적 결정으로 실행되게 합니다.

**`World`**(`src/things/world.ts`, `caches.ts`, `world-views.ts`)는 `self.subscribeCommit`에 훅을 걸어 읽기 지연 0으로 파생 인메모리 인덱스를 유지합니다.
- **활성 행 전용 캐시**: `where: { archivedAt: 0 }` 행만 메모리에 상주합니다.
- **선택적 메모이제이션**: 비-리프 컨테이너와 현재 관측 중인 워크스페이스의 `WorkspaceAccess`만 캐시하며, 메모리 사용량을 제한하기 위해 유휴 리프 세션은 의도적으로 건너뜁니다.
- **제로 SQL 허용 판정 (`Gives`)**: `{ workspace, callerKey }` 부여 정보를 **SQL 쿼리 0회**로 각 Kind의 `admitThing`에 곧바로 전달합니다.
- **제로 존재 오라클 (Zero Existence Oracle)**: 존재하지 않는 Thing, 숨겨진 Thing, 권한이 없는 Thing 모두 **완전히 동일한 `denied` 결과**를 반환해 ID 열거를 차단합니다.
- **크래시 안전 삭제 및 `RunningCalls` 재실행 (`removal.ts`, `calls.ts`)**: 영구 삭제는 행을 원자적으로 분리하고 내구성 있는 정리 작업(`pi.things.retire`, `remove`, `gone`, `sign-out`)을 예약합니다. 삭제 시점에 동시 실행 중인 RPC가 아직 처리 중일 수 있으므로, `RunningCalls`가 활성 호출을 추적하고 **이들이 모두 빠져나간 뒤 `deleted`/`workspaceGone` 정리 훅을 다시 실행**해 느린 쓰기가 삭제된 데이터를 되살리지 못하게 합니다.

<LiveLab id="R.2" />

> **다음 장:** [4장: 세션, 하네스, Code Mode, 서브에이전트 및 검색 →](/ko/pi-roam/ch04/sessions-harness-codemode)

> **출처**: `apps/roam/src/things/rules.ts`, `thing-rung.ts`, `role-at.ts`, `elevations.ts`, `world.ts`, `store.ts`, `calls.ts`, `kept.ts`, `plugins/environments/contract.ts`
