---
title: "Lesson 0: SIGKILL에도 무너지지 않는 Mini-Durable 바닥부터 만들기"
---

<div class="section-kicker">PI DURABLE · LESSON 0 · ZERO TO HERO · v1.11.0</div>

# Lesson 0: `SIGKILL`에도 무너지지 않는 Mini-Durable 바닥부터 만들기

`Pi Agent`의 JSONL 로그는 **“이미 끝난 대화”**를 깔끔하게 기록합니다. 하지만 운영 환경에서 진짜 치명적인 순간은 프로세스가 **작업 한가운데서 급사(`SIGKILL`, 정전, 컨테이너 축출)할 때**입니다.

이 레슨에서는 `Mini-Pi` + JSONL이 `deploy()` 6/10 단계에서 크래시할 때 어떤 파국이 벌어지는지 직접 확인하고, 40줄짜리 원자 `commit(tx)`와 “부수효과 샌드위치”를 바닥부터 작성한 뒤, Pi Durable `v1.11.0`(커밋 `a6f957f279`)의 `sleeping`/시그널, 지연·그룹 커밋, 윈도우 기반 `ConversationTranscript`, Chord `StoreStorage`, Rust 기반 `pi-env` 데몬까지 이어집니다.

---

## Step 1 · `Mini-Pi` + JSONL에 `SIGKILL` 주입하기 (`deploy()` 6/10 단계)

앞선 `Mini-Pi`에 단순 JSONL 추가 쓰기만 붙여서 10단계 프로덕션 배포 도구 `deploy()`를 실행했다고 가정해 봅시다.

```ts
// 단순 JSONL 영속화: 도구가 끝난 뒤에야 기록할 수 있다
await appendJsonl(assistantToolCallDeploy); // 줄 24: toolCall("deploy", { env: "prod" })
const output = await runDeploySteps1To10(); // ← 여기서 6/10 단계에 SIGKILL!
await appendJsonl(toolResult(output));      // 영영 실행되지 않음
```

### 6/10 단계에서 `kill -9`를 맞은 직후 벌어지는 3가지 문제

1. **진행 기록 증발**: 이미 출력된 `deploy site: step 1/10 .. 6/10` 6줄과 확장이 메모리에 보관하던 작업 상태가 모두 사라집니다.
2. **실행 여부 판별 불가**: 새 프로세스가 JSONL을 열면 마지막 줄이 `assistant(toolCall: deploy)`입니다. 배포 시작 직전에 죽었는지, 운영 서버를 반쯤 덮어쓴 뒤 죽었는지 디스크에는 어떤 단서도 없습니다.
3. **이러지도 저러지도 못하는 복구**: 무조건 재실행하면 **중복 배포·이중 결제** 위험이 생기고, 조용히 넘어가면 반쯤 깨진 상태를 방치하게 됩니다.

---

## Step 2 · 40줄 원자 `commit(tx)` + 부수효과 샌드위치 (Mini-Durable)

Pi Durable의 핵심 원리는 단 하나입니다. **“대화 엔트리, 비즈니스 문서, 태스크 상태”를 단일 직렬 변경 큐 위의 원자 트랜잭션 `commit(tx)`로 묶고, 외부 부수효과는 반드시 트랜잭션 바깥에서 샌드위치처럼 감싼다**는 것입니다(`packages/durable/docs/spec.md` 불변식 #4).

```ts
type TaskState =
  | { status: "pending"; checkpoint: { phase: "call" } }
  | { status: "running"; checkpoint: { phase: "execute"; args: unknown; replay: "safe" | "unsafe" } }
  | { status: "terminal"; outcome: "completed" | "failed" };

class MiniDurableStore {
  private seq = 0;
  private queue = Promise.resolve();
  state = { entries: [] as any[], docs: new Map<string, any>(), tasks: new Map<string, TaskState>() };

  // 단일 변경 큐: 모든 쓰기는 직렬·원자적·단조 증가 seq로 확정
  commit<T>(fn: (s: typeof this.state) => T): Promise<T> {
    const next = this.queue.then(() => {
      const snap = structuredClone(this.state);
      const res = fn(snap);          // ← 여기서 네트워크 I/O 금지 (불변식 #4)
      this.state = snap;             // 실제 구현은 SQLite 단일 TX / JSONL 사이드카 + fsync
      this.seq += 1;
      return res;
    });
    this.queue = next.then(() => {}, () => {});
    return next;
  }
}

// 부수효과 샌드위치: 의도 커밋 → 외부 실행 → 결과 커밋
async function runToolSandwiched(store: MiniDurableStore, taskId: string, tool: any, args: unknown) {
  // 1. 의도 체크포인트(Intent) 원자 커밋
  await store.commit((s) => {
    s.tasks.set(taskId, {
      status: "running",
      checkpoint: { phase: "execute", args, replay: tool.replay ?? "unsafe" },
    });
  });

  // 2. 외부 부수효과는 반드시 트랜잭션 밖에서 실행 (다른 쓰기를 블로킹하지 않음)
  const out = await tool.execute(args);

  // 3. 결과 엔트리와 태스크 종료를 한 커밋에 원자 반영
  await store.commit((s) => {
    s.entries.push({ role: "toolResult", toolName: tool.name, content: out });
    s.tasks.set(taskId, { status: "terminal", outcome: "completed" });
  });
}
```

먼저 한 번의 사용자 입력이 응답에 도달하기까지 거치는 17개 커밋 전체와 **임의의 커밋 시점에 `SIGKILL`을 주입했을 때 상태가 어떻게 복구되는지** 아래 랩에서 확인해 보세요.

<LiveLab id="D.1.4" />

### 4개 크래시 지점과 “디스크에서 구분할 수 없는 창”

새 프로세스가 저장소를 다시 열면 `status: "running"`이었던 모든 태스크가 체크포인트를 품은 채 `pending`으로 복귀합니다. 여기서 결정적인 통찰은 **가운데 두 크래시 지점이 디스크 관점에서 완전히 똑같이 보인다**는 사실입니다.

| 크래시 발생 시점 | 재시작 시 디스크 체크포인트 | 새 프로세스가 알 수 있는 사실 |
| --- | --- | --- |
| 1. 의도 커밋 이전 | `{ phase: "call" }` | 부수효과 미발생 확정 → `call`부터 재실행 |
| **2. 의도 커밋 이후 · 외부 실행 이전** | `{ phase: "execute", replay }` | **3번과 디스크 상태가 100% 동일함!** |
| **3. 외부 실행 이후 · 결과 커밋 이전** | `{ phase: "execute", replay }` | **“부수효과가 이미 발생했을 수 있다”고 전제해야 함** |
| 4. 결과 커밋 이후 | `terminal` | 이미 완료 → 아무것도 하지 않음 |

따라서 Pi Durable(`spec.md` §5.2)은 추측을 금지하고 복구 전략을 정확히 3가지로 못 박습니다.

1. **멱등 키 재시도**: 의도 단계에서 생성한 멱등 키를 체크포인트에 저장하고 결제·전송 API에 동일 키로 재요청합니다.
2. **외부 핸들 폴링**: 외부 시스템이 발급한 작업 ID를 커밋해 두고, 재시작 시 재실행 대신 상태만 조회합니다.
3. **명시적 `interrupted` 기록**: 위 두 방법이 불가능하면 “중단되어 일부 실행되었을 수 있음”이라는 결과를 기록해 모델이 판단하게 합니다.

아래 랩에서 크래시 지점을 2번과 3번 사이로 옮겨 보며 왜 두 상태가 디스크상에서 구분 불가능한지 직접 체험해 보세요.

<LiveLab id="D.5.3" />

---

## Step 3 · 이중 `replay: "safe"` 계약과 `deploy` vs `fetch_report`

도구 실행 태스크(`pi.tool`, `packages/durable/src/harness/tool.ts`)는 크래시 후 재실행 여부에 매우 보수적인 이중 검증을 적용합니다.

> **이중 `replay: "safe"` 규칙**
> `phase: "execute"` 상태로 크래시에서 복구된 도구는 **“체크포인트에 기록된 `replay`”와 “현재 도구 정의의 `replay`”가 모두 `"safe"`일 때만** 재실행됩니다. 둘 중 하나라도 `"unsafe"`이면 절대 재실행하지 않고, 크래시 직전까지 커밋된 모든 출력 줄을 보존한 채 `isError: true`(`diagnostics.code: "interrupted"`) 결과를 모델에 보고합니다.

또한 `v1.5.0`에서는 크래시 루프를 끊기 위해 **`restartLimit`(기본값 5)**를 넘는 태스크가 즉시 가시적 실패(`task_interrupted` / `runFailure`)로 귀결되도록 정리하고 구 `Harness.retryTask()`를 제거했습니다.

같은 시점에 `SIGKILL`을 맞은 두 도구는 재시작 후 완전히 다른 경로를 밟습니다.

- **`deploy`(기본 `replay: "unsafe"`)**: 재실행하지 않습니다. 1~6단계 출력 로그를 그대로 보존한 `[error] Tool deploy was interrupted and may have partially run`을 모델에 전달해 안전한 후속 확인을 유도합니다.
- **`fetch_report`(`replay: "safe"`)**: 이전 중간 출력을 비우고 새 프로세스에서 1~10단계를 깨끗하게 다시 실행해 완료합니다.

아래 랩에서 `replay` 조합을 바꿔 가며 크래시 복구 결과를 검증해 보세요.

<LiveLab id="D.6.5" />

---

## Step 4 · Pi Durable `v1.11.0`의 5대 프로덕션 진화

40줄 `Mini-Durable`을 실서비스 규모로 키우면 “몇 시간짜리 사람 승인 대기”, “고지연 디스크의 쓰기 병목”, “느린 브라우저 클라이언트의 이벤트 폭주”, “런타임 플러그인 리로드”, “원격 머신 실행”이라는 다섯 과제가 등장합니다. Pi `v1.11.0`(`packages/durable` 35.4K줄 + `packages/env` 18.5K줄 Rust)은 아래 다섯 메커니즘으로 이를 해결합니다.

### 1. 6번째 태스크 상태 `sleeping`, 타입 안전 시그널, `ToolPark`

`packages/durable/src/types.ts`는 `pending` / `running` / `waiting` / `completing` / `terminal`에 더해 **6번째 상태 `sleeping`**(`{ status: "sleeping", checkpoint, until?, signals? }`, `wake: "time" | "expired" | "signal" | "tasks"`)을 추가했습니다.

- **타입 안전 시그널 `defineSignal`**: `harness.signal()` / `tx.signal()`로 마이그레이션을 지원하는 시그널을 전달하며(`delivered | duplicate | invalid | closed | not_found`), 내장 `SubmissionSettled` 시그널 덕분에 부모·자식 에이전트가 폴링 없이 즉시 깨어납니다.
- **`JoinPolicy: "any"` 및 `ToolPark` / `beforeTool` 슬립 게이트**: `ToolRegistration.execute()`와 `beforeTool` 훅 모두 `{ kind: "sleep", signals }`를 반환해 태스크를 영구 대기시킬 수 있습니다. `v1.11.0`에서는 Codemode 스크립트 안의 대기 중 중첩 도구가 모두 슬립 상태가 되면 **스크립트 전체가 휴면**했다가 승인 시그널로 깨어나 결정론적으로 리플레이됩니다.

### 2. 지연 커밋(Deferred Commits)과 그룹 커밋(Group Commit)

| 최적화 (`v1.5.0`–`v1.11.0`) | 동작 메커니즘 | 실측 효과 및 트레이드오프 |
| --- | --- | --- |
| **지연 커밋** (구 불변식 #3 개정) | 스트리밍 토큰 델타와 실행 중 출력에 `CommitPersistence: { kind: "deferred", withinMs? }`(기본 `settings.progress.persistWithinMs = 1000`) 지정. 메모리 관찰자에게는 즉시 노출하고 디스크 플러시는 다음 공식 커밋 또는 1초 주기로 묶음 처리 | SQLite 트랜잭션 **5.7×–27× 감소**, 디스크 쓰기 **2.9×–9× 감소** (크래시 시 최대 약 1초의 미확정 스트림 표시만 유실되며 대화 엔트리·의도·최종 결과는 완전 원자 유지) |
| **그룹 커밋** (`docs/group-commit.md`) | `Storage.commit(batches, receive, context)`가 키 충돌 없는 배치를 겹쳐 단일 영속화로 묶고 `{ kind: "stored" } \| { kind: "refused" }` 반환 | 쓰기 지연 4 ms 기준 128 동시 세션 ~5 runs/s → **~440 runs/s**, 2,048 세션 100 → **805 runs/s** |
| **스토리지 생태계 강화** | SQLite 스키마 v3 평문 인덱스 열, `FileSystem.flushDir`(정전 시 디렉터리 엔트리 유실 방지), `JsonlStorage { readOnly: true }`, `IndexedDbStorage`, `@earendil-works/pi-images`(12 MP JPEG 리사이즈 **`0.2 s` / `18 MiB`**) | 55 MiB Worker 메모리 한도와 Cloudflare Durable Objects 환경에 최적화 |

### 3. `watchEvents()` 제거와 윈도우 기반 `ConversationTranscript`

`v1.5.0`은 이중 버퍼와 순서 어긋남의 원인이던 `watchEvents()` / `documentState()` / `viewState()` / `taskGraph()`를 제거하고 상태 윈도우 관찰 체계로 단일화했습니다.

- **슬라이딩 윈도우 `ConversationWindow`**(`min = 50`, `max = 2 * min`)와 클라이언트 조립기 **`ConversationTranscript`**(`packages/durable/src/harness/transcript.ts`)가 `merge(view)` / `loadEarlier()` / `fillGap()`을 제공합니다.
- **주소 추적형 `DocumentWatch<T>`**(문서가 퇴역해도 구독을 끊지 않고 동일 주소 재생성 시 이어서 전달), 제로 버퍼 동기 어댑터 `Observer<T>`, 그리고 느린 소비자가 10,000 op 이상 밀릴 때 루트 교체로 접는 **`PendingOps` 병합(coalescing)**을 갖췄습니다.

### 4. Chord v2 통합: `StoreStorage`와 `registryReader`

- **`StoreStorage` (`packages/durable/src/storage/store/storage.ts`)**: Durable의 핵심 테이블을 Chord v2 `ChordStore`에 직접 올려 `ChordStore.commitSeries(...)`로 그룹 커밋을 단일 트랜잭션과 단일 Outbox 레코드로 통합하고, `batch.within(...)`으로 호스트 발행 배치를 동기화합니다.
- **`registryReader` (`packages/durable/src/harness/registry-reader.ts`)**: Chord의 반응형 레지스트리를 Durable `RegistryReader`에 연결해 프로세스 재시작 없이 플러그인 핫 리로드를 반영합니다.

### 5. Rust 기반 `pi-env` 원격 실행 데몬 (18,480줄 Rust + 3,591줄 TS)

`packages/env/`는 Durable의 `ExecutionEnv`를 OS와 네트워크 너머로 확장하는 실행 계층입니다.

- **13바이트 빅엔디언 바이너리 프레이밍 v1**(프레임당 최대 16 MiB): 제어 응답과 `watch` 이벤트가 대용량 출력을 선점하는 우선순위 스케줄링, 5초 Ping / 30초 침묵 자폭 워치독을 내장합니다.
- **3가지 실행 구현체**: SSH 또는 임의 트랜스포트용 `RemoteExecutionEnv`, Rust `nucleo-matcher` 퍼지 검색을 결합한 `LocalExecutionEnv`, 그리고 Windows에서 **Job Objects + 내장 ConPTY**로 고아 손자 프로세스를 근절하는 **`DaemonCommandsExecutionEnv`**(`v1.11.0`).
- **핵심 상주 기능**: 연결 끊김과 서버 재시작을 넘어 4 MiB 링 버퍼 PTY를 유지하는 **`pi-env hold`**, 원격 내부망 HTTP / OAuth를 1 MiB 흐름 제어로 중계하는 **`pi-env http`(`connectionFetch()`)**, 인바운드 포트 개방 없이 하이브리드 양자내성 키 교환 **`X25519MLKEM768`**으로 상시 아웃바운드 연결을 유지하는 **`pi-env agent`**(Radius 릴레이).

---

## 여기서 마주하는 다음 벽: 단일 Durable 서버로 30개 세션과 실시간 플러그인 수정을 돌리면?

이제 단일 세션은 어떤 `SIGKILL`에서도 살아남고 원격 머신까지 다룰 수 있습니다. 하지만 이 서버 하나로 30개 세션을 동시에 띄우고, 브라우저에서 접속하며, 실행 중에 플러그인 코드를 수정하는 순간 단일 프로세스 아키텍처는 다시 한계에 부딪힙니다.

그 해답이 세 번째 책 **Pi Roam**입니다.

- 1장으로 이어가기 → [Ch 01: 원자 커밋 게이트와 17-커밋 턴](/ko/pi-durable/ch01/atomic-commit-gate)
- 3권으로 이어가기 → [Pi Roam · Lesson 0: 단일 프로세스에서 “1인 1 Pi” 플랫폼으로](/ko/pi-roam/zero-to-hero)
- 이 책의 로드맵으로 → [Pi Durable 홈](/ko/pi-durable/)

> **Sources:** `packages/durable/docs/spec.md`, `packages/durable/docs/group-commit.md`, `packages/durable/src/types.ts`, `packages/durable/src/harness/tool.ts`, `packages/durable/src/harness/transcript.ts`, `packages/durable/src/harness/registry-reader.ts`, `packages/durable/src/storage/store/storage.ts`, `packages/env/docs/protocol.md`, `packages/env/daemon/src/`
