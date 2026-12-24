---
title: "Ch 05 · 6상태 태스크, sleeping / 시그널, 부수효과 샌드위치 및 동시성"
---

<div class="section-kicker">PI DURABLE · CH 05 · TASKS & CONCURRENCY</div>

# Ch 05: 6상태 태스크, `sleeping` / 시그널, 부수효과 샌드위치 및 동시성

## Watch It Break: 장기 실행 에이전트의 세 가지 장애

현실의 다단계 코딩 워크플로를 떠올려 봅시다. *"테스트를 실행하고, 사람에게 프로덕션 배포 승인을 요청하며, 서브에이전트의 보안 스캔 완료를 기다려라."* 영속 태스크 상태와 구조화 동시성이 없다면 세 가지가 즉시 무너집니다.

1. **RAM 위에서 잠들기**: 4시간짜리 사람 승인을 단순한 `await new Promise(...)`로 기다리면 Node 워커를 점유하거나 Cloudflare Durable Object의 절전(hibernation)을 막아 버리고, 호스트가 재시작되면 그대로 사라집니다.
2. **부수효과 중복 실행**: `deploy()` 실행 도중 `SIGKILL`이 발생하면, 크래시 직전에 원격 배포 API가 이미 실행되었는지 판별할 방법이 없습니다.
3. **고아 자식 트리와 시스템 프롬프트 유실**: 부모 실행을 취소해도 서브에이전트 자식 태스크가 백그라운드에서 토큰을 계속 소모하거나, 사람의 중지(Stop) 버튼을 넘어서도 살아남아야 할 대기열 속 시스템·플러그인 메시지까지 몽땅 지워 버립니다.

Pi Durable `v1.11.0`은 **6상태 태스크 머신**, 타입 안전 영속 **시그널**, **부수효과 샌드위치**(Side-Effect Sandwich), **3가지 정책의 구조화 동시성**, 그리고 명시적인 **중단 연쇄 전파**(abort cascade) 및 **`onAbort: "keep"`** 기능으로 이 세 가지 문제를 모두 해결합니다.

---

## 1. 6상태 태스크 머신과 스텝 검사 우선순위

`v1.4.0`–`v1.11.0`에서 `TaskState`(`packages/durable/src/types.ts` + SQLite 스키마 v2)는 5상태에서 **6상태**로 확장되었습니다.

```text
pending ──▶ running ──▶ waiting    (`JoinPolicy` 아래 자식 `TaskIds` 대기 중)
               │    └──▶ sleeping  (NEW: `until?` 또는 타입 시그널 `signals?`로 영속 기상)
               │    └──▶ completing (최종 정리/중단 단계 실행 중)
               └──────▶ terminal   (succeeded | failed | aborted | faulted | orphaned)
```

| 상태 | 의미 및 복구 동작 |
| --- | --- |
| **`pending`** | 스케줄러의 다음 틱에 실행할 준비가 된 상태(정상 종료 `harness.close()`가 실행 중 태스크를 `restarts` 증가 *없이* 되돌려 놓는 상태이기도 합니다). |
| **`running`** | 커밋 라인 바깥에서 단계를 능동적으로 실행 중. `SIGKILL` 후 재부팅 시 `running` 상태로 발견되면 복구 로직이 **`restarts`** 횟수를 증가시킵니다! |
| **`waiting`** | **`JoinPolicy: "failFast" \| "allSettled" \| "any"`** 정책에 따라 자식 태스크를 영속 대기 중(`"any"`는 태스크 경주용으로 `v1.6.0`에서 추가). |
| **`sleeping`** | **신규 (`v1.4.0`/`v1.6.0`)**: `{ checkpoint, until?, signals? }`를 저장한 채 영속 휴면하며 `wake?: WakeReason`(`"time" \| "expired" \| "signal" \| "tasks"`)과 함께 재개됩니다. 기존 `TaskRuntime.sleep()`을 대체하여 재시도 백오프, 폴링, 승인 대기를 모두 0 RAM으로 깔끔하게 절전시킵니다! `Harness.wake()`, `onWake`, `setTimer`와 짝을 이룹니다. |
| **`completing`** | 최종 정리·중단 핸들러(`onAbort`)를 실행하는 동안 종료 결정을 붙잡고 있는 상태. |
| **`terminal`** | 불변 종료 상태. 부모 조인(join)을 발동시키고 대기 중인 모든 태스크를 깨웁니다. |

### `restartLimit = 5` (`retryTask()` 제거)

`v1.4.0`에서 Pi는 크래시 루프에 빠진 태스크를 `Harness.retryTask()` 뒤에 파킹(parking)해 두는 방식을 잠시 실험했습니다. 그러나 **`v1.5.0`에서 파킹과 `retryTask()`가 완전히 제거**되었습니다. 태스크가 연속으로 **`settings.restartLimit`**(기본값 `5`) 횟수만큼 크래시 중단에 도달하면 즉시 가시적인 실패(`task_interrupted` / `runFailure` / `compactionFailure` / 도구 오류 결과)로 전이합니다. 멈춰 선 좀비 태스크도, 숨겨진 무한 재시도 루프도 남지 않습니다.

### 인터랙티브 랩: 6상태 태스크 머신 및 스텝 검사 우선순위 디버거 (`LAB D.5.2`)

스케줄러의 6가지 스텝 검사 우선순위(중단 검사, 마이그레이션 검사, `restartLimit`, `sleeping` 기상, `waiting` 조인, 단계 실행)를 한 단계씩 밟아 보며 어느 규칙이 먼저 이기는지 확인해 보세요.

<LiveLab id="D.5.2" />

---

## 2. 타입 안전 시그널 (`defineSignal`), `sleepUntil` 및 `SubmissionSettled`

데이터베이스를 루프로 폴링하는 대신, 태스크는 타이머나 타입 안전 시그널이 도착할 때까지 영속적으로 잠듭니다.

- **`sleepUntil(timestamp)` / `sleep({ until?, signals? })`**: `{ status: "sleeping", checkpoint, until, signals }`를 커밋하고 즉시 호스트로 제어권을 반환합니다.
- **`defineSignal<T>(name, { version, migrate? })`**: 버전 관리가 가능한 타입 안전 시그널 채널을 정의합니다.
  - 외부 호출자나 다른 태스크는 `harness.signal()` / `tx.signal()`로 시그널을 전달하며, 명시적인 결과 **`"delivered" | "duplicate" | "invalid" | "closed" | "not_found"`** 중 하나를 돌려받습니다.
  - 깨어난 태스크 내부에서는 `readSignal(token, key, ctx)`가 **`{ kind: "value", value } | { kind: "expired" }`** 형태의 값을 반환해 명시적 시그널 도착과 기한 만료를 명확히 구분합니다!
- **내장 `SubmissionSettled` 시그널**: `SubmissionDraft.notify`와 함께 쓰면 부모 에이전트는 서브에이전트 대화를 띄우자마자 `SubmissionSettled`를 기다리는 `sleeping` 상태에 진입합니다. 자식 실행이 종결되면 Harness가 시그널을 원자적으로 전달해 부모를 깨웁니다. 폴링은 전혀 필요 없습니다!

---

## 3. 부수효과 샌드위치와 구분할 수 없는 크래시 창

모든 외부 부수효과(`deploy()`, HTTP POST, 셸 명령)는 엄격하게 스토리지 트랜잭션 **바깥에서** 실행되며, 두 번의 영속 커밋 사이에 감싸집니다.

1. **윗빵 (의도 커밋 / Intent Commit)**: 외부 세계에 손대기 *전에* 검증된 인자와 `replay` 정책(기본값 `"unsafe"`)을 원자적으로 기록합니다.
2. **속재료 (외부 I/O)**: 커밋 라인 바깥에서 부수효과를 실행하며, 필요에 따라 지연 진행 상황(deferred progress)을 스트리밍합니다.
3. **아랫빵 (결과 커밋 / Result Commit)**: 실행 결과를 원자적으로 기록하고 단계를 전진시킵니다.

::: takeaway 핵심 불변식 (Key Invariant)
**구분할 수 없는 크래시 창 (The Indistinguishable Crash Window)**: 윗빵과 아랫빵 *사이*에 `SIGKILL`이 도달하면, 외부 API가 아예 시작되지 않았든, 중간에 실패했든, 종료 1 ms 전에 성공했든 관계없이 디스크 위의 바이트는 **100% 동일**하게 보입니다. 이 창을 해결할 수 있는 것은 (외부 시스템의) **멱등 키**나 (읽기 전용 도구용) 명시적인 **`replay: "safe"`** 지정뿐입니다. 이것이 Pi Durable이 기본값을 엄격하게 `"unsafe"`로 두고 결코 추측하지 않는 이유입니다!
:::

### 인터랙티브 랩: 부수효과 샌드위치 및 크래시 창 (`LAB D.5.3`)

샌드위치 내부의 각 밀리초 지점에 `SIGKILL`을 떨어뜨려 보고, `replay: "unsafe"`(확보된 진행 기록을 보존한 채 안전 실패)와 `replay: "safe"`(자동 재실행)를 비교해 보세요.

<LiveLab id="D.5.3" />

---

## 4. 구조화 동시성, 중단 연쇄 전파 및 `onAbort: "keep"`

모든 자식 태스크와 소유된 하위 대화는 부모의 **소유 트리**(ownership tree)에 속합니다.
- **`JoinPolicy`**:
  - `"failFast"` — 자식 하나라도 실패하거나 중단되는 순간 모든 형제 자식에게 중단을 연쇄 전파하고, 모두 종결되면 부모를 깨웁니다.
  - `"allSettled"` — 개별 실패 여부와 무관하게 모든 자식이 `terminal`에 도달할 때까지 기다립니다.
  - `"any"` (`v1.6.0`) — 첫 번째 자식이 성공하자마자 완료 처리하고 나머지 경주 중인 태스크를 취소합니다.
- **2단계 중단 연쇄 전파**: `abort()`를 호출하면 하위 트리 전체에 `abortRequested = true`가 설정됩니다. 실행 중인 태스크는 `AbortSignal`을 받아 정리 작업(`tool.cancel()` / `completing`)을 수행하며, 정리 커밋이 끝난 뒤에야 `terminal`로 표시됩니다(태스크 정의가 사라졌다면 `orphaned`가 됩니다).
- **`onAbort: "keep"`**: `onAbort: "keep"`이 표시된 대기 제출 항목(예: 시스템·확장 제어 메시지)은 사람이 Stop을 눌러도 보호되어 남는 반면, 일반 사용자 대기 항목은 깔끔하게 철회됩니다!

### 인터랙티브 랩: 구조화 동시성 및 2단계 중단 트리 (`LAB D.5.7`)

`failFast`, `allSettled`, `any`를 전환하고, 자식 분기를 실패시키거나 루트 중단을 발동해 2단계 `completing` 전이와 `orphaned` 처리를 관찰해 보세요.

<LiveLab id="D.5.7" />

---

## Try Breaking This (직접 깨뜨려 보기)

1. **`completing` 도중 강제 종료**: `SIGKILL`이 태스크의 중단 핸들러를 5번 연속으로 죽이면 어떻게 될까요? `ReportInfo`(`packages/durable/src/types.ts:154`)를 확인해 보세요. `reason: "restart_limit"`과 함께 `faulted`로 전이합니다.
2. **`JoinPolicy: "any"` 실험**: `LAB D.5.7`에서 하위 태스크 3개를 `"any"`로 경주시키고 2번 태스크가 먼저 성공하게 해 보세요. 1번과 3번 태스크에는 어떤 일이 벌어질까요?
3. **시그널 이중 전달**: 승인 웹훅이 재시도되면서 같은 시그널 키로 `harness.signal()`을 두 번 호출했다면, 두 번째 호출은 어떤 상태 문자열(`delivered` vs `duplicate` vs `closed`)을 반환할까요?

**다음 장**: [Ch 06 · Inbox, `pi.live`, 이중 `replay: "safe"` 및 압축 경합 →](/ko/pi-durable/ch06/runs-replay-compaction)

> **출처**: `packages/durable/docs/spec.md` (§5), `packages/durable/src/types.ts`, `packages/durable/src/signals.ts`, `packages/durable/src/harness/scheduler.ts`, `packages/durable/src/harness/tool.ts`.
