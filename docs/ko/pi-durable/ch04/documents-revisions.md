---
title: "Ch 04 · 타입 안전 문서, 필수 checkpointWhen 및 내장 문서"
---

<div class="section-kicker">PI DURABLE · CH 04 · DOCUMENTS & REVISIONS</div>

# Ch 04: 타입 안전 문서, 필수 `checkpointWhen` 및 내장 문서

## 깨지는 순간 보기: 끝없는 델타 리플레이와 사라지는 실패 상태

에이전트 확장이 구조화된 상태(예: 실시간 태스크 계획, 스트리밍 출력 버퍼, 중첩 도구 레지스트리)를 Durable 스토리지에 저장한다고 가정해 봅시다. 단순한 설계에서는 두 가지 전형적인 버그가 금세 드러납니다.

1. **50,000 델타 리플레이 절벽**: 증분 JSON 패치(`delta`)만 저장하면 쓰기 크기는 아주 작아지지만, 50,000번의 스트리밍 업데이트가 쌓인 뒤 문서를 다시 열 때는 현재 값을 계산하기 위해 `seq 1`부터 50,000개의 델타를 전부 리플레이해야 합니다. 반대로 토큰마다 전체 스냅샷(`base`)을 저장하면 디스크 사용량이 100× 불어납니다.
2. **"유휴(idle)는 곧 비어 있음" 버그**: 실행이 모델 오류로 실패하여 `pi.live.run`을 비웠을 때, 클라이언트가 `Object.keys(pi.live).length === 0`으로 유휴 상태를 추론한다면 Harness는 실행 종료 후 `pi.live`에 `runFailure`를 남겨 둘 수 없습니다. 그 결과 UI는 새로고침 시 오류 메시지를 잃어버리거나 영구적으로 "작업 중(busy)" 상태에 멈춘 것처럼 보이게 됩니다!

Pi Durable `v1.11.0`은 **명시적 `checkpointWhen`을 필수화한 타입 안전 문서**, Base+Delta 정리(pruning) 및 분기 타임트래블, 그리고 **`LiveDoc` v4** + **`NestedCallDoc`** 조합으로 이 두 문제를 모두 해결합니다.

---

## 1. `defineDoc`과 `defineDocFamily`: 필수 `checkpointWhen`

Pi Durable의 모든 구조화 상태는 `packages/durable/src/types.ts:75`의 **`defineDoc<T>()`**(싱글턴) 또는 **`defineDocFamily<T, Seed>()`**(키 기반 맵)를 통해 타입이 지정된 토큰으로 선언합니다.

<<< @/snippets/pi-durable/define-doc.ts

### 시맨틱스 매트릭스

| 스코프 | `history` | `fork` 정책 | 대표적인 용도 |
| --- | --- | --- | --- |
| **`session`** | *(암묵적 latest)* | *(세션 전체에서 공유)* | 세션 전역 설정 또는 레지스트리 |
| **`conversation`** | **`"latest"`** | `"current"` 또는 `"initial"` | 실시간 임시 UI 상태(`pi.live`는 `history: "latest", fork: "initial"` 사용) — 새 베이스가 커밋되면 이전 리비전은 정리됨 |
| **`conversation`** | **`"rewindable"`** | **`"asOf"`**, `"current"`, 또는 `"initial"` | 분기 인식 작업 상태(예: todo/plan 문서) — 과거 베이스와 델타를 보존하므로 **`fork: "asOf"`** 정책으로 `parent.at` 시점의 정확한 문서 상태를 재구성할 수 있음! |
| **`task`** | *(암묵적 latest)* | *(소유 `TaskId`에 스코프 제한)* | 태스크별 스크래치패드 및 **`NestedCallDoc`**(태스크 종료 시 자동 퇴역) |

::: rule 핵심 불변식
모든 영구 문서 정의에서 **`checkpointWhen(value, ops, { deltasSinceBase })`는 필수**입니다(`packages/durable/src/types.ts:81`). `true`를 반환하면 새 전체 `base` 리비전을 기록하고, `false`를 반환하면 간결한 `@earendil-works/chord/delta`의 `delta` 리비전을 추가합니다. `"latest"` 문서에서는 새 `base`를 기록하는 즉시 스토리지가 대체된 이전 리비전을 정리할 수 있습니다.
:::

---

## 2. 내장 문서: `LiveDoc` v4 및 `NestedCallDoc`

Pi Durable은 스스로 도그푸딩을 실천합니다. Harness의 전체 UI 상태는 임시 보조 테이블이 아니라 타입이 지정된 내장 문서에 저장됩니다.

### `LiveDoc` (`kind: "pi.live"`, **버전 4**, `packages/durable/src/harness/live.ts:215`)
- **시맨틱스**: `scope: "conversation"`, `history: "latest"`, `fork: "initial"`.
- **`LiveState`의 주요 필드**:
  - `run?: LiveRun` — `{ taskId, inputs, turns, first?, afterRun?, yield? }`. **대화가 작업 중(busy)인 경우에만(필요충분조건) 존재합니다**(`afterRun`이나 `onYield` 자식 태스크가 실행 중인 동안도 포함!).
  - `generation?: { attempt, message?, retry?: { from, at, error }, deferred?: { pollAt } }` — v4에서 `retry.from`이 추가되어, 중간에 합류한 클라이언트도 정확한 백오프 진행률 표시줄을 렌더링할 수 있습니다.
  - `tools?: ToolSlot[]` — 호출 순서대로 정렬된 현재 도구 라운드.
  - `nestedTools?: NestedToolSlot[]` — `ToolExecutionApi.executeTool()`을 통해 생성된 실시간 중첩 호출(예: Codemode 도구 호출). 부모가 자식보다 먼저 오도록 정렬되며, 부모 호출이 확정(settle)되면 제거됩니다.
  - `compactions?: CompactionStatus[]` 및 `compactionFailure?: CompactionFailure` — v2+에서 `reason` → `trigger`로 이름이 변경되었습니다.
  - **`runFailure?: RunFailure`** — **대화가 유휴 상태가 된 뒤에도 계속 유지됩니다!** 실패한 실행을 종료하는 커밋에서 설정되며, *이후* 커밋이 새 실행을 시작할 때만 지워집니다.

::: footgun
대화가 유휴 상태인지 판단하기 위해 절대 `Object.keys(live).length === 0`을 확인하지 마세요! **`runFailure`** 및 **`compactionFailure`** 필드는 새로고침한 클라이언트도 무엇이 잘못되었는지 볼 수 있도록 실패 이후에도 의도적으로 `pi.live`에 남아 있으므로, **반드시 `live.run === undefined`를 확인해야 합니다**.
:::

### `NestedCallDoc` (`packages/durable/src/harness/tool.ts`)
- 중첩 도구 호출별로 키가 지정되는 태스크 스코프 `defineDocFamily`입니다(예: Codemode 스크립트 내부의 `c0`, `c1`, ...).
- 모든 중첩 `executeTool()` 호출의 자식 `TaskId`와 확정 결과를 기록합니다. 따라서 QuickJS Codemode 스크립트가 승인을 기다리며 파킹(park)되거나 실행 도중 크래시하더라도, 결정론적 리플레이는 이미 완료된 중첩 도구를 다시 호출하지 않고 `NestedCallDoc`에서 확정 결과를 직접 읽어 옵니다!

---

## 3. 인터랙티브 랩: 문서 시맨틱스 매트릭스, Base+Delta 정리 및 분기 타임트래블 (`LAB D.4.5`)

`latest`와 `rewindable` 문서를 전환하고, `checkpointWhen` 임계값을 조정하며, Base+Delta 정리 동작을 관찰하고 `asOf` 타임트래블로 이전 `EntryId` 시점으로 분기해 보세요.

<LiveLab id="D.4.5" />

---

## 직접 망가뜨려 보기

1. **분기 타임트래블 테스트**: `LAB D.4.5`에서 `rewindable` 문서(`fork: "asOf"`)에 6번의 변경을 커밋한 뒤 `seq 3`에서 분기해 보세요. 이제 문서를 `fork: "current"`로 바꾸고 다시 `seq 3`에서 분기한 다음, 자식 대화가 어떤 상태를 보게 되는지 비교해 보세요!
2. **`checkpointWhen: () => false` 설정하기**: `packages/durable/src/codemode/codemode.ts`를 살펴보면 작고 유한한 문서에는 `checkpointWhen: () => false`를 사용하는 반면, 변경이 잦은 문서에는 `deltasSinceBase >= 64`를 사용합니다. `pi.live` 스트리밍 문서에 `() => false`를 설정하면 어떤 일이 벌어질까요?
3. **유휴 상태 검사 마이그레이션**: `v1.0.3` 기준으로 작성된 클라이언트가 전송 버튼을 다시 활성화하기 위해 `isEmpty(pi.live)`를 확인하고 있었습니다. `v1.11.0`에서 단 한 번의 `model_error`만 발생해도 해당 UI가 영구적으로 멈춰 버리는 이유는 무엇일까요?

**다음 장**: [Ch 05 · 6상태 태스크, `sleeping` / 시그널, 부수효과 샌드위치 및 동시성 →](/ko/pi-durable/ch05/tasks-sleeping-signals)

> **출처**: `packages/durable/src/types.ts`, `packages/durable/src/harness/live.ts`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/codemode/codemode.ts`.
