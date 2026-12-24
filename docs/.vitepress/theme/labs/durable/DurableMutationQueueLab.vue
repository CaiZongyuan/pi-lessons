<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type FaultId =
  | 'normal'
  | 'read-after-write'
  | 'draft-escape'
  | 'prepare-fail'
  | 'storage-rejected'
  | 'storage-uncertain'
  | 'adopt-fail'

interface FaultSpec {
  id: FaultId
  short: string
  title: string
  failStepIndex: number
  outcome: 'committed' | 'rolled_back' | 'poisoned'
  consumesId: boolean
  errorText: string
  diskCertainty: string
  diskTone: 'forest' | 'teal' | 'rose'
  explanation: string
}

const FAULTS: readonly FaultSpec[] = [
  {
    id: 'normal',
    short: '正常提交',
    title: '正常提交（步骤 1–8 全通）',
    failStepIndex: -1,
    outcome: 'committed',
    consumesId: true,
    errorText: 'ok — Storage.commit(writes) 返回新 seq，同步通知 subscribeCommits() 后释放队列锁。',
    diskCertainty: '已知一致：磁盘与内存基线同步推进',
    diskTone: 'forest',
    explanation: '提交独占单一变更队列直至步骤 8 发布入队；观察者只看到已落盘的不可变批次。',
  },
  {
    id: 'read-after-write',
    short: 'ReadAfterWrite',
    title: '表写入后再读表（ReadAfterWrite）',
    failStepIndex: 2,
    outcome: 'rolled_back',
    consumesId: true,
    errorText: 'ReadAfterWrite: Tx.conversation() cannot read tables after the first table write',
    diskCertainty: '已知未变：从未进入 Storage.commit()',
    diskTone: 'teal',
    explanation: '表读取直达存储而看不到当前未提交写入，因此禁止写后读。普通回滚保留草稿原值，仅在 mintId() 留下空洞。',
  },
  {
    id: 'draft-escape',
    short: '草稿逃逸/非JSON',
    title: '草稿写入非 JSON / 逃逸回调 / 遗漏 await',
    failStepIndex: 4,
    outcome: 'rolled_back',
    consumesId: true,
    errorText: 'Error: Session commit callback settled before its pending Tx operations / Transaction has settled',
    diskCertainty: '已知未变：结算前全部丢弃并撤销草稿',
    diskTone: 'teal',
    explanation: '草稿只接受严格 JSON（undefined / Date 直接失败），且在回调返回时撤销；任何逃逸或未 await 调用均安全回滚。',
  },
  {
    id: 'prepare-fail',
    short: 'prepare 校验失败',
    title: 'prepare 批次校验或 checkpointWhen 失败',
    failStepIndex: 5,
    outcome: 'rolled_back',
    consumesId: true,
    errorText: 'Error: Task owner 12 is completing（或 Conversation N does not exist）',
    diskCertainty: '已知未变：在 Storage 接纳之前拦截',
    diskTone: 'teal',
    explanation: 'prepare 检查所有者存活、分叉来源与检查点谓词；失败发生在 Storage 接纳前，回滚后 Session 完全可用。',
  },
  {
    id: 'storage-rejected',
    short: 'StorageRejected',
    title: '存储明确拒绝（StorageRejected）',
    failStepIndex: 6,
    outcome: 'rolled_back',
    consumesId: true,
    errorText: 'StorageRejected: rejected before any durable effect (e.g. Document copy N was rejected)',
    diskCertainty: '已知未变：后端证明零持久化效果',
    diskTone: 'teal',
    explanation: 'StorageRejected 是存储层唯一安全异常：后端承诺绝未落盘，Session 普通回滚并继续接收下一次提交。',
  },
  {
    id: 'storage-uncertain',
    short: '不确定 I/O 失败',
    title: '不确定存储 I/O 失败（disk vanished）',
    failStepIndex: 6,
    outcome: 'poisoned',
    consumesId: true,
    errorText: 'Error: disk vanished → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '未知 / 可能分歧：无法判断磁盘是否已落盘',
    diskTone: 'rose',
    explanation: '非 StorageRejected 错误意味着写入可能已生效也可能未生效。Session 既不重试也不发布，立即中毒，必须 close() 后重开！',
  },
  {
    id: 'adopt-fail',
    short: '提交后采纳失败',
    title: 'Storage 已提交后内存采纳失败',
    failStepIndex: 7,
    outcome: 'poisoned',
    consumesId: true,
    errorText: 'Error: adopt failed → Session is poisoned by a failed commit after storage admission; reopen it',
    diskCertainty: '已分歧：磁盘已落盘但内存停留在旧基线',
    diskTone: 'rose',
    explanation: '存储已经返回 seq 但内存换入新文档修订失败，导致内存落后于磁盘；同样触发致命 Poisoned，必须关闭并重新打开存储。',
  },
]

const PIPELINE_STEPS = [
  '1 接纳持锁',
  '2 表读取',
  '3 表写入',
  '4 文档草稿',
  '5 回调结算',
  'prepare 校验',
  '6 Storage.commit',
  '7 采纳基线',
  '8 发布释锁',
] as const

interface IdSlot {
  id: number
  state: 'committed' | 'gap' | 'uncertain'
  note: string
}

interface LogEntry {
  key: number
  text: string
  tone: 'forest' | 'teal' | 'amber' | 'rose'
}

const selectedFault = ref<FaultId | null>('normal')
const committedSeq = ref<number>(2)
const nextMintId = ref<number>(3)
const poisoned = ref<boolean>(false)
const poisonCause = ref<string>('')
const diskCertaintyState = ref<'synced' | 'unchanged' | 'unknown' | 'diverged'>('synced')
const queueLockState = ref<'idle' | 'released-rollback' | 'halted-poisoned'>('idle')
const idLedger = ref<IdSlot[]>([
  { id: 1, state: 'committed', note: 'conv 1' },
  { id: 2, state: 'committed', note: 'app.note (seq 2)' },
])
const probeLog = ref<LogEntry[]>([
  { key: 1, text: 'Session 已打开（seq=2，下个 mintId=3，队列空闲）', tone: 'teal' },
])
let logCounter = 2

const currentFault = computed(
  () => FAULTS.find((f) => f.id === selectedFault.value) ?? FAULTS[0],
)

function pushLog(text: string, tone: LogEntry['tone']) {
  probeLog.value = [{ key: logCounter++, text, tone }, ...probeLog.value].slice(0, 6)
}

function executeFault(fault: FaultSpec) {
  if (poisoned.value) {
    pushLog(
      `commit() 被拒绝 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${poisonCause.value})`,
      'rose',
    )
    return
  }

  const minted = nextMintId.value
  if (fault.consumesId) nextMintId.value += 1

  if (fault.outcome === 'committed') {
    committedSeq.value += 1
    queueLockState.value = 'idle'
    diskCertaintyState.value = 'synced'
    idLedger.value = [...idLedger.value, { id: minted, state: 'committed', note: `seq ${committedSeq.value}` }]
    pushLog(`ok — commit seq=${committedSeq.value} 落盘并发布，使用 id=${minted}`, 'forest')
    return
  }

  if (fault.outcome === 'rolled_back') {
    queueLockState.value = 'released-rollback'
    diskCertaintyState.value = 'unchanged'
    idLedger.value = [...idLedger.value, { id: minted, state: 'gap', note: `${fault.short} 空洞` }]
    pushLog(`回滚（${fault.short}）→ ${fault.errorText}；ID #${minted} 已消耗不复用`, 'amber')
    return
  }

  poisoned.value = true
  poisonCause.value = fault.id === 'storage-uncertain' ? 'Error: disk vanished' : 'Error: adopt revision failed'
  queueLockState.value = 'halted-poisoned'
  diskCertaintyState.value = fault.id === 'storage-uncertain' ? 'unknown' : 'diverged'
  idLedger.value = [...idLedger.value, { id: minted, state: 'uncertain', note: '结果不确定' }]
  pushLog(`致命中毒（${fault.short}）→ ${fault.errorText}（零发布）`, 'rose')
}

function onSelectFault(next: FaultId | null) {
  if (!next) return
  selectedFault.value = next
  const spec = FAULTS.find((f) => f.id === next)
  if (!spec) return
  if (poisoned.value && spec.outcome !== 'poisoned') {
    reopenSession(true)
  }
  executeFault(spec)
}

function tryNextCommit() {
  if (poisoned.value) {
    pushLog(
      `next commit() 失败 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${poisonCause.value})`,
      'rose',
    )
    return
  }
  const minted = nextMintId.value
  nextMintId.value += 1
  committedSeq.value += 1
  queueLockState.value = 'idle'
  diskCertaintyState.value = 'synced'
  idLedger.value = [...idLedger.value, { id: minted, state: 'committed', note: `after recovery (seq ${committedSeq.value})` }]
  pushLog(
    `next commit() 成功 → ok { kind: "app.note", id: ${minted}, seq: ${committedSeq.value} }（前面回滚消耗的 ID 空洞永久保留）`,
    'forest',
  )
}

function trySnapshot() {
  if (poisoned.value) {
    pushLog(
      `snapshot() 失败 → Error: Session is poisoned by a failed commit after storage admission; reopen it (cause: ${poisonCause.value})`,
      'rose',
    )
    return
  }
  pushLog(
    `snapshot() 成功（免排队读取内存缓存基线）→ seq=${committedSeq.value}，当前已提交 ${idLedger.value.filter((x) => x.state === 'committed').length} 条记录`,
    'teal',
  )
}

function reopenSession(silent = false) {
  poisoned.value = false
  poisonCause.value = ''
  queueLockState.value = 'idle'
  diskCertaintyState.value = 'synced'
  idLedger.value = idLedger.value.map((slot) =>
    slot.state === 'uncertain' ? { ...slot, state: 'gap', note: '重开按磁盘为准' } : slot,
  )
  if (!silent) {
    pushLog(
      'close() 按序完成（封闭接纳 → 通知 → 等待汇合 → 结算）并重新 Harness.open()：新 Session 准确读回磁盘真相，恢复健康！',
      'forest',
    )
  }
}

function resetLab() {
  selectedFault.value = 'normal'
  committedSeq.value = 2
  nextMintId.value = 3
  poisoned.value = false
  poisonCause.value = ''
  diskCertaintyState.value = 'synced'
  queueLockState.value = 'idle'
  idLedger.value = [
    { id: 1, state: 'committed', note: 'conv 1' },
    { id: 2, state: 'committed', note: 'app.note (seq 2)' },
  ]
  probeLog.value = [{ key: logCounter++, text: '已重置 Session（seq=2，下个 mintId=3，状态健康）', tone: 'teal' }]
}

function stepChipState(index: number): 'done' | 'fail' | 'skipped' {
  const failIdx = currentFault.value.failStepIndex
  if (failIdx === -1) return 'done'
  if (index < failIdx) return 'done'
  if (index === failIdx) return 'fail'
  return 'skipped'
}
</script>

<template>
  <div class="pi-lab durable-queue-lab">
    <Stepper
      :value="selectedFault"
      :linear="false"
      aria-label="变更队列 7 个故障注入点"
      @value-change="onSelectFault"
    >
      <StepperList>
        <StepperItem v-for="(fault, idx) in FAULTS" :key="fault.id" :value="fault.id">
          <StepperTrigger>
            <StepperIndicator aria-hidden="true">{{ idx + 1 }}</StepperIndicator>
          </StepperTrigger>
          <StepperTitle>{{ fault.short }}</StepperTitle>
          <StepperSeparator v-if="idx < FAULTS.length - 1" />
        </StepperItem>
      </StepperList>

      <div class="queue-stepper-nav">
        <StepperPrevious>上一个场景</StepperPrevious>
        <StepperNext data-variant="solid">下一个场景</StepperNext>
        <Button @click="executeFault(currentFault)">再次注入当前场景</Button>
      </div>
    </Stepper>

    <div class="pi-lab-card">
      <div class="queue-head">
        <h4>变更串行队列执行管线（单锁持至发布入队）</h4>
        <span
          class="pi-chip"
          :class="currentFault.outcome === 'committed' ? 'forest' : currentFault.outcome === 'rolled_back' ? 'amber' : 'rose'"
        >
          {{
            currentFault.outcome === 'committed'
              ? '提交成功'
              : currentFault.outcome === 'rolled_back'
                ? '安全回滚'
                : 'Session 中毒'
          }}
        </span>
      </div>
      <div class="pipeline-strip" role="list" aria-label="提交流水线 8 个步骤">
        <span
          v-for="(label, idx) in PIPELINE_STEPS"
          :key="label"
          role="listitem"
          class="pi-chip pipeline-node"
          :class="
            stepChipState(idx) === 'done'
              ? 'teal'
              : stepChipState(idx) === 'fail'
                ? currentFault.outcome === 'poisoned'
                  ? 'rose'
                  : 'amber'
                : 'gray'
          "
        >
          {{ stepChipState(idx) === 'fail' ? '✕ ' : stepChipState(idx) === 'done' ? '✓ ' : '' }}{{ label }}
        </span>
      </div>
      <pre class="pi-code-mini queue-error-box">{{ currentFault.errorText }}</pre>
    </div>

    <div class="pi-lab-grid-2">
      <div class="pi-lab-card">
        <h4>队列锁 (Mutation Queue Lock)</h4>
        <span
          class="pi-chip"
          :class="queueLockState === 'halted-poisoned' ? 'rose' : queueLockState === 'released-rollback' ? 'amber' : 'teal'"
        >
          {{
            queueLockState === 'halted-poisoned'
              ? '已停摆（中毒拒绝接纳）'
              : queueLockState === 'released-rollback'
                ? '已释放（回滚无发布）'
                : '空闲（可接纳下一提交）'
          }}
        </span>
        <p class="card-desc">
          提交在回调开始时持锁，直到 Storage 结算并同步触发 commit observers 后释放。
        </p>
      </div>

      <div class="pi-lab-card">
        <h4>mintId() 单调计数器（下个 ID = #{{ nextMintId }}）</h4>
        <div class="id-ledger">
          <span
            v-for="slot in idLedger.slice(-8)"
            :key="slot.id"
            class="pi-chip"
            :class="slot.state === 'committed' ? 'blue' : slot.state === 'gap' ? 'amber' : 'rose'"
          >
            #{{ slot.id }} {{ slot.state === 'gap' ? '空洞' : slot.state === 'uncertain' ? '未知' : '落盘' }}
          </span>
        </div>
        <p class="card-desc">
          回滚不会回收已签发的 ID；ID 序列间隙是唯一痕迹，证明之前尝试过写入。
        </p>
      </div>

      <div class="pi-lab-card">
        <h4>磁盘 vs 内存确定性</h4>
        <span
          class="pi-chip"
          :class="
            diskCertaintyState === 'synced'
              ? 'forest'
              : diskCertaintyState === 'unchanged'
                ? 'teal'
                : 'rose'
          "
        >
          {{
            diskCertaintyState === 'synced'
              ? '已知一致（seq ' + committedSeq + '）'
              : diskCertaintyState === 'unchanged'
                ? '已知未变（保证零落盘）'
                : diskCertaintyState === 'unknown'
                  ? '未知 / 可能分歧'
                  : '已分歧：磁盘领先内存'
          }}
        </span>
        <p class="card-desc">{{ currentFault.diskCertainty }}</p>
      </div>

      <div class="pi-lab-card">
        <h4>Session 状态</h4>
        <span class="pi-chip" :class="poisoned ? 'rose' : 'forest'">
          {{ poisoned ? '已中毒 Poisoned（必须 close 并重开）' : '健康 Usable' }}
        </span>
        <p class="card-desc">
          {{
            poisoned
              ? '所有依赖状态的 commit() / snapshot() / watch 均立即抛出中毒错误，只有 close() 仍可运行。'
              : '后续 commit() 与免排队 snapshot() 均可继续正常工作。'
          }}
        </p>
      </div>
    </div>

    <Toolbar aria-label="Session 活性与恢复探针" class="pi-lab-controls">
      <ToolbarButton data-variant="solid" @click="tryNextCommit">尝试下一次 commit()</ToolbarButton>
      <ToolbarButton @click="trySnapshot">读取 snapshot()</ToolbarButton>
      <ToolbarButton :data-variant="poisoned ? 'danger' : undefined" @click="reopenSession(false)">
        close() 并重开
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="resetLab">重置队列状态</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-card" aria-live="polite">
      <h4>实时探针执行日志</h4>
      <ul class="probe-log">
        <li v-for="item in probeLog" :key="item.key" class="probe-log-item">
          <span class="pi-chip" :class="item.tone">{{ item.tone === 'rose' ? 'ERR' : item.tone === 'amber' ? 'ROLLBACK' : 'OK' }}</span>
          <span class="probe-log-text">{{ item.text }}</span>
        </li>
      </ul>
    </div>

    <div
      class="pi-lab-invariant"
      :class="poisoned ? 'tone-rose' : currentFault.outcome === 'rolled_back' ? 'tone-amber' : 'tone-teal'"
    >
      <strong>不变量 8（{{ currentFault.title }}）：</strong>{{ currentFault.explanation }}
    </div>
  </div>
</template>

<style scoped>
:deep([data-slot="stepper-item"]) {
  position: relative;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}

:deep([data-slot="stepper-item"][data-current]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}

:deep([data-slot="stepper-item"][data-complete]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

:deep([data-slot="stepper-trigger"]) {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}

:deep([data-slot="stepper-trigger"]::after) {
  content: "";
  position: absolute;
  inset: 0;
}

:deep([data-slot="stepper-title"]) {
  font: 500 12.5px/1.3 var(--vp-font-family-base);
  color: inherit;
  pointer-events: none;
}

:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}

:deep([data-slot="stepper-separator"]) {
  display: none;
}

.queue-stepper-nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.queue-head h4 {
  margin: 0;
}

.pipeline-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 8px;
}

.pipeline-node {
  font-size: 11px;
}

.queue-error-box {
  margin-top: 4px;
}

.id-ledger {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 6px;
}

.card-desc {
  margin: 6px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.probe-log {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.probe-log-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
}

.probe-log-text {
  font-family: var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
</style>
