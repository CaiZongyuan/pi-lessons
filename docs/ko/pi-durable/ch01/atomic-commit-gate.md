---
title: "Ch 01 · 원자 커밋 게이트, 개정 불변식 및 17-커밋 턴"
---

<div class="section-kicker">PI DURABLE · CH 01 · CORE MODEL</div>

# Ch 01: 원자 커밋 게이트, 개정 불변식 및 17-커밋 턴

## 무너지는 순간 보기: 찢어진 쓰기, fsync 폭풍 및 무한 크래시 재시도

엄격한 커밋 경계 없이 Mini-Durable을 확장하려고 하면 다음과 같은 문제가 발생합니다.
1. **찢어진 상태 (Torn state)**: 어시스턴트의 `toolCall` 엔트리를 SQLite에 추가한 직후, `pi.tool` 태스크 레코드를 생성하거나 `pi.live.tools`를 갱신하기 *전에* 크래시가 납니다. 재시작하고 나면 트랜스크립트에는 대기 중인 도구 호출이 남아 있지만, 어떤 스케줄러도 이를 영영 실행하지 않습니다.
2. **fsync 폭풍 (Fsync storm)**: 스트리밍되는 텍스트 델타(`128`개 대화에서 초당 `100`청크)를 관찰자에게 보여 주기 전에 매번 영구 `fsync`로 플러시합니다. 디스크 지연 때문에 빠른 LLM 스트림이 5 runs/s 수준으로 기어가게 됩니다.
3. **크래시 시 무한 재시도 루프**: 생성 요청이 프로바이더 SDK 내부에서 OOM 크래시를 유발할 때마다, 재시작된 프로세스가 재시도 카운터를 `0`으로 초기화하고 똑같은 크래시 페이로드를 영원히 다시 요청합니다 — API 요금이 끝없이 타들어 갑니다!

Pi Durable `v1.11.0`은 **핵심 규칙 (Core Rule)**, 명확히 정립된 **개정 불변식**, 그리고 매 턴에 걸친 결정론적 커밋 추적을 통해 이 세 가지 문제를 모두 해결합니다.

---

## 1. 핵심 규칙과 `v1.11.0` 개정 불변식

::: takeaway 핵심 불변식
**핵심 규칙 (The Core Rule, `packages/durable/docs/spec.md:36`)**: 대화, 엔트리, 태스크, 서브미션, 문서에 대한 모든 변경은 엄격히 단조 증가하는 `seq`를 생성하는 단일 원자 커밋 게이트(`Storage.commit`)를 통과합니다. 외부 I/O(프로바이더 HTTP 스트림, 도구 실행, 훅 호출)는 엄격히 커밋 *바깥*에서 실행됩니다.
:::

고처리량 스트리밍을 위한 핵심적인 **`v1.5.0+` 불변식 #3 개정**을 포함한 아키텍처 불변식은 다음과 같습니다.

| 불변식 | `v1.11.0`의 정확한 보장 |
| --- | --- |
| **#1 다중 테이블 원자 커밋** | 단일 커밋이 엔트리, 태스크 상태 전이, 서브미션 갱신, 문서 델타를 함께 원자적으로 기록합니다 — 크래시가 발생해도 결코 찢어지지 않습니다. |
| **#2 트랜잭션 바깥의 부수효과** | `tx` 콜백은 스토리지 스냅샷에 대해 순수한 읽기/쓰기만 수행합니다. 테이블 쓰기 이후에 읽기를 호출하면 `ReadAfterWrite`(`packages/durable/src/errors.ts`) 예외가 발생합니다. |
| **#3 개정 (`v1.5.0+`): 영구 커밋 vs. 지연 커밋** | 핵심 영구 상태(엔트리, 의도 체크포인트, 최종 도구 결과, 비즈니스 문서)는 가시화되기 전에 영구 커밋됩니다. **스트리밍 진행 상황**(부분 어시스턴트 텍스트, 실시간 도구 stdout, 생성 시도)은 **`CommitPersistence: { kind: "deferred", withinMs? }`**(기본값 **`settings.progress.persistWithinMs = 1000`**)를 사용합니다. 메모리상에서 관찰자에게 즉시 보이며, 다음 비지연 커밋이 `pi.live`를 읽을 때 또는 1초 이내에 디스크로 일괄 플러시됩니다 — 이로써 SQLite 트랜잭션을 **5.7×–27×**, 디스크 쓰기를 **2.9×–9×** 줄입니다(트레이드오프: `SIGKILL` 시 플러시되지 않은 스트리밍 UI 진행 표시가 최대 약 1초 분량 유실될 수 있음). |
| **#4 그룹 커밋 동시성** | 대화 간에 충돌하지 않는 배치를 플러시 경로 바깥에서 겹쳐 준비한 뒤 `Storage.commit(batches, receive)`로 함께 플러시합니다(디스크 지연 4 ms 기준 128개 세션: ~5 → **~440 runs/s**, O(1) 스케줄러 적용 2,048개 세션: 100 → **805 runs/s**). |
| **#5 `request` 중 크래시의 재시도 차감** | 프로바이더 요청이 진행 중인 동안 크래시가 `pi.generation` 태스크를 중단하면, 복구 과정이 시도/재시작 카운터를 증가시키고 **해당 크래시를 `settings.retry`와 `settings.restartLimit`(기본값 5)에 산입**합니다 — API 할당량을 영원히 소진하는 대신 `task_interrupted` / `runFailure`로 크래시 루프가 명확히 종료되도록 보장합니다. |

---

## 2. 완전한 영구 턴 하나의 해부 (약 17회의 원자 커밋)

`"Add tests to src/utils.ts and deploy"`의 단일 턴(사용자 입력 1회 → 도구 호출 1회 → 최종 어시스턴트 답변)을 커밋 순서대로 따라가 보겠습니다.

1. **수락 및 실행 시작 (Admit & Start Run)**: 사용자 서브미션을 `pi.inbox`에 커밋하여 `placed`로 전이하고, 사용자 엔트리를 추가하며, `pi.generation` 태스크를 생성하고 `pi.live.run`을 설정합니다.
2. **기준 시스템 프롬프트**: 생성 단계가 에이전트를 해석하고 섹션/도구를 계산한 뒤, `pi.system` 엔트리와 생성 `request` 의도 체크포인트를 커밋합니다.
3. **스트리밍 진행 상황 (지연 커밋)**: 점진적인 `pi.live.generation.message` 델타가 관찰자에게 즉시 발행되며 `persistWithinMs = 1000` 조건 아래에서 병합됩니다.
4. **어시스턴트 답변 + 도구 생성**: `assistant` 엔트리(`stopReason: "toolUse"`) 커밋, 자식 `pi.tool` 태스크 생성, `pi.live.tools[]` 슬롯 등록, 그리고 `pi.generation`을 자식 도구 태스크 대기 상태인 `waiting`으로 전이하는 작업을 원자적으로 함께 커밋합니다.
5. **도구 부수효과 샌드위치**: 각 `pi.tool` 태스크가 `execute` 의도 체크포인트(검증된 `args` + `replay` 정책 포함)를 커밋하고, `tx` 바깥에서 지연 진행 상황을 스트리밍한 다음, `ToolResultEntry`와 `terminal` 결과를 커밋합니다.
6. **후속 생성 및 정착 (Settlement)**: 부모 `pi.generation`이 깨어나 최종 답변을 스트리밍하고 최종 `assistant` 엔트리를 커밋하며, `pi.inbox`를 비우고(도구 실행 직후 및 최종 경계), 서브미션을 `done`으로 정착시키고 `pi.live.run`을 정리한 뒤 `afterRun` 태스크와 커밋 후 `onRunEnd` 관찰자를 트리거합니다.

---

## 3. 인터랙티브 랩: 17-커밋 단일 턴 스크러버 및 임의 `SIGKILL` 미리보기 (`LAB D.1.4`)

도구를 사용하는 완전한 한 턴의 모든 커밋 `seq`를 하나씩 탐색하면서, 의도 커밋 직전, 도구 실행 도중, 어시스턴트 엔트리와 도구 생성 사이, 또는 최종 정착 중 등 *어느* 시점에나 `SIGKILL`을 떨어뜨려 정확한 복구 동작을 검증해 보세요.

<LiveLab id="D.1.4" />

---

## 직접 깨뜨려 보기 (Try Breaking This)

1. **LLM 스트리밍과 커밋 바로 사이에 `SIGKILL` 주입하기**: `LAB D.1.4`에서 `pi.live.generation.message`가 지연된 부분 텍스트를 들고 있는 생성 한가운데에 `SIGKILL`을 주입해 보세요. 재시작 시 무엇이 살아남고, 왜 중단된 시도도 여전히 `settings.retry`와 `restartLimit`에 산입되는지 확인해 보세요.
2. **`ReadAfterWrite` 위반 유발하기**: Pi Durable은 왜 트랜잭션 안에서 *"첫 번째 테이블 쓰기 이전에 모든 행을 읽고 `admit()`을 호출하라"*는 규칙을 강제할까요? 그룹 커밋(Group Commit)이 충돌 키를 어떻게 계산하는지 생각해 보세요!
3. **지연 커밋 트레이드오프 계산하기**: `settings.progress.persistWithinMs = 0`으로 설정하면, 크래시 시 스트리밍 UI 복구와 SQLite 디스크 IOPS에는 각각 어떤 변화가 생길까요?

**다음 장**: [Ch 02 · 레코드, 그룹 커밋 및 `SessionFailed` →](/ko/pi-durable/ch02/mutation-queue-failures)

> **출처**: `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/harness/agent.ts`, `packages/durable/src/harness/generation.ts`, `packages/durable/src/errors.ts`.
