---
title: "플러그인 아키텍처, RootSet 탈취 방지 및 Apply 루프"
---

<div class="section-kicker">PI ROAM / CH 05 · PLUGINS & APPLY LOOP</div>

# 플러그인 아키텍처, `RootSet` 탈취 방지 및 Apply 루프

---

Pi Roam은 베이스 커널(`apps/roam/src/`)을 부트스트랩, Chord 호스트 연결, Things/World, 플러그인 관리만으로 엄격히 최소화하는 한편, 모든 제품 기능을 사용자 작성 플러그인 및 서드파티 플러그인과 나란히 **44개의 핫 리로드 가능한 내장 플러그인**(`apps/roam/plugins/`)으로 제공합니다.

## 1. 3개 Facet, 복사 경계 계약 및 6개 `BASE_REQUIRED` 플러그인

`p2`와 달리 Pi Roam의 `KINDS`(**`apps/roam/src/app.ts:36-61`**)는 정확히 **세 가지 Facet**, 즉 **`server`**, **`worker`**, **`web`**만 정의합니다. 이러한 SDK 패키징 분리 덕분에 Server를 재시작하지 않고도 플러그인 계약을 가로지르는 핫 리로드가 가능합니다.

| 임포트 진입점 | 번들링 전략 | 설계 근거 |
| --- | --- | --- |
| `@earendil-works/pi-roam/v1`<br>`/v1/server` · `/v1/worker` · `/v1/web` · `/v1/web/kit`<br>`react` / `react-dom` / `@earendil-works/elanor-*` / `@base-ui/react` / `marked` (`web` 전용) | **프로세스 싱글턴 (External)** | 단일 React 컨텍스트 트리, Chord 호스트 API 및 베이스 타입 정체성을 공유함. 베이스 코드를 수정하면 Server 재시작이 필요함 |
| `@earendil-works/pi-roam/v1/<plugin>`<br>`/v1/<facet>/<plugin>` | **임포터에 추적 복사본을 번들링 (`PLUGIN_API_FILES`, `src/install.ts:144-148`)** | **핫 리로드의 핵심**: 내장 플러그인의 공개 계약을 편집하면 esbuild가 모든 임포터를 다시 빌드하고 핫 리로드함(**Server 재시작 불필요**) |
| `@earendil-works/pi-roam/v1/testing*` | **복사 금지, 런타임 Facet에서 거부** | 테스트 유틸리티(`testing`, `testing/component`, `testing/register`)는 프로세스 전역 훅을 설치하므로 테스트 러너로만 제한함 |
| 서드파티 npm 의존성 | 가장 가까운 `package.json`에서 번들링 | 의존성 버전을 격리함(`chord.external` 네이티브 모듈 제외) |

복사된 계약은 번들 간에 JS 모듈 정체성을 공유하지 않으므로, 브라우저 플러그인은 **`namedContext`**(문자열 키 기반 React Context), **`Components`** 토큰, 그리고 **Chord 계약 이름 + 버전**을 통해 정체성을 공유합니다.

### 6개 `BASE_REQUIRED` 플러그인과 부팅 전 `readSelectionStore`

사용자는 거의 모든 내장 플러그인을 비활성화할 수 있지만, **6개의 베이스 필수 플러그인**(`apps/roam/src/required-plugins.ts:27-34`), 이들의 전이적 `requires` 클로저, 그리고 Device Policy 잠금 항목은 제외됩니다.
- `pi.sign-in`(`server`), `pi.chrome`(`web`), `pi.things`(`web`), `pi.host-bridge`(`server`, `web`), `pi.control`(`server`), `pi.runner`(`server`, `worker`).

부팅 시의 닭과 달걀 순환 문제—활성화된 플러그인 및 소스 테이블(`pi.plugin-state.store`)은 `server/store.sqlite` 안에 있지만, Chord는 호스트를 시작하기 *전*에 플러그인 목록을 알아야 함—를 풀기 위해, **`readSelectionStore`**(`apps/roam/src/selection-store.ts`)는 호스트 부팅 전에 `server/store.sqlite`에 직접 원시 SQL을 실행해 `chord_tables`의 스키마 `fingerprint`를 검증하고, 초기 `RootSet`을 구성한 다음 소유권을 다시 Chord에 넘깁니다.

## 2. `RootSet`: 탐색 순서와 탈취 방지 규칙 (덮어쓰기 사다리가 아님!)

**`apps/roam/src/root-set.ts`**의 핵심 보안 특성은 Pi Roam의 5개 플러그인 루트가 **탐색 순서만 정의할 뿐, 전역적인 "마지막 루트가 이기는" 덮어쓰기 사다리가 아니라는 점**입니다.

1. **기본 제공 내장 플러그인**: `@earendil-works/pi-roam`과 함께 배포되는 44개 플러그인(`origin: "earendil"`).
2. **Device Policy 관리자 저장소**: 관리자 정책으로 강제되는 조직 플러그인 디렉터리(`required: true`).
3. **관리형 플러그인 소스(`<data>/plugin-sources`)**: `pi-roam plugin install`로 설치되는 서드파티 npm / Git / 폴더 소스. 먼저 `<data>/plugin-copies/`(`.pi-roam-copy` 마커 포함)에 스테이징하고 검증한 뒤 `<data>/plugin-sources/`로 심볼릭 링크됨.
4. **테스트 루트**: `testServer({ plugins })` 전용.
5. **소유자 플러그인 스택(`stack: "owner"`)**: Pi별 `<config>/plugins/`와 공유 `~/.config/pi/plugins/`.

이 루트 전반의 탐색에는 네 가지 엄격한 탈취 방지 불변식이 적용됩니다.
- **섀도잉은 소유자 스택 내부에서만 발생**: `stack: "owner"` 내부에 한해, 동일한 플러그인 이름에 대해 Pi별 `<config>/plugins/`가 공유 `~/.config/pi/plugins/`를 가립니다(shadow).
- **예약 네임스페이스 거부**: 기본 제공 플러그인이 아닌 플러그인이 `pi.*` 또는 `earendil.*` 이름을 주장하면 즉시 거부됩니다. 서드파티나 소유자 폴더가 코어 플러그인을 사칭할 수 없습니다.
- **루트 간 중복 거부(양쪽 모두 거부)**: 서로 다른 두 루트가 같은 플러그인 이름을 정의하면 관리자 플러그인이나 기본 제공 플러그인을 조용히 덮어쓰는 대신 **중복된 양쪽을 모두 거부합니다**.
- **Device Policy 및 심볼릭 링크 보호**: `policy.ownFolder.on = false`를 설정하면 소유자 플러그인 폴더가 완전히 비활성화됩니다(`ownRootsOf`가 `[]` 반환). 또한 `RootSet.resolve`/`judging`은 매 스캔마다 realpath를 해석하여, 소유자 루트가 다른 루트 클래스로 심볼릭 링크되어 있으면 `UntrustedFolder`를, 탐색 도중 루트가 이동하면 `RootMoved`를 발생시킵니다.

## 3. `PluginChanges`, `BaseRecords` 및 `RemountAtApplies`

실행 중인 코드를 변경하는 모든 작업(토글 전환, 소스 설치/업데이트, `pi.json` 편집, `apply`)은 단일 배타적 큐인 **`PluginChanges`**(`apps/roam/src/plugin-changes.ts`)를 통해 직렬화되며, **`OwedState`**(미적용 변경 사항)를 유지하고 대상을 지정한 **`applyOnly`** 롤아웃을 지원합니다. **`acceptInstalls`**(`src/accepted-installs.ts`)는 lockfile을 비교해 새로운 `npm install` 실행을 감지하고, `chord.external` 네이티브 `.node` 패키지를 자동으로 재시작 필요 상태로 표시합니다.

한편 **`BaseRecords`**(`apps/roam/src/base-code.ts`)는 Server, Worker, Web 전반에 걸쳐 로드된 모든 베이스 소스 파일을 추적합니다.

| 편집 범위 | 조치 | 런타임 보호 |
| --- | --- | --- |
| 임의 플러그인의 `server` / `worker` / `web` 코드 또는 `/v1/<plugin>` 계약 | **`pi-roam apply`** | Chord 4단계 핫 리로드(`Server → Workers → Browser`), 페이지 새로고침 없음 |
| `apps/roam/src/` 하위 베이스 파일 | **`pi-roam restart`** | `apply`가 **`restartNeeded`**를 설정하고 새 클라이언트가 구형 베이스와 통신하지 않도록 **Web 번들 배포를 보류**함. `startCheck`가 재시작 게이트 역할을 수행 |
| 네이티브 `chord.external` 패키지 설치/업그레이드 | **`pi-roam restart`** | `acceptInstalls`가 재시작 필요로 표시하고, 동일 프로세스 내 중복 네이티브 바이너리 로드를 거부 |

새 Web 번들이 브라우저에 적용되면 **`RemountAtApplies`**(`apps/roam/src/api/v1/web/remount.ts`, `src/web/page.tsx`)가 **`location.reload()` 없이** React 루트를 깔끔하게 다시 마운트하여, 현재 URL과 히스토리, `HeldStore`에 유지된 웜(warm) Chord 참조, 스크롤 위치, 그리고 버전 관리되는 `PageSlot` 브라우저 스토리지(`evict: "last"` LRU)에 저장된 미전송 초안을 그대로 보존합니다.

> **다음:** [6장: 페이지 호스트, Apps, 네이티브 셸, 불투명 위젯 및 영구 터미널 →](/ko/pi-roam/ch06/apps-widgets-terminals)

> **출처**: `apps/roam/src/app.ts`, `install.ts`, `required-plugins.ts`, `selection-store.ts`, `root-set.ts`, `plugin-changes.ts`, `accepted-installs.ts`, `base-code.ts`, `src/api/v1/web/remount.ts`
