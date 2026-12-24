<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type LabMode = 'sandwich' | 'tool-replay'
type StoredPolicy = 'unsafe' | 'safe'
type CurrentPolicy = 'unsafe' | 'safe' | 'missing'

const props = withDefaults(defineProps<{ mode?: LabMode }>(), {
  mode: 'sandwich',
})

const zone = ref<number>(props.mode === 'tool-replay' ? 2 : 1)
const storedPolicy = ref<StoredPolicy>(props.mode === 'tool-replay' ? 'unsafe' : 'safe')
const currentPolicy = ref<CurrentPolicy>(props.mode === 'tool-replay' ? 'unsafe' : 'safe')
const replayCount = ref<number>(0)
const rootRef = ref<HTMLElement | null>(null)

interface ZoneSpec {
  id: number
  short: string
  label: string
  ramText: string
  worldBefore: string
  diskCheckpoint: string
  diskLiveOutput: string
}

const isToolMode = computed(() => props.mode === 'tool-replay')
const toolName = computed(() => (storedPolicy.value === 'safe' && isToolMode.value ? 'fetch_report' : 'deploy'))

const ZONES = computed<readonly ZoneSpec[]>(() => {
  if (isToolMode.value) {
    return [
      {
        id: 0,
        short: '0: 意图提交前',
        label: '区域 0 · call 阶段（意图提交前崩溃）',
        ramText: '正在校验参数与运行 beforeTool 钩子；execute() 尚未开始。',
        worldBefore: '外部世界零变更：工具代码从未执行。',
        diskCheckpoint: '{ status: "running", checkpoint: { phase: "call" } }',
        diskLiveOutput: 'pi.live.tools[0].output = "" (0/10 行)',
      },
      {
        id: 1,
        short: '1: 意图后·副作用前',
        label: '区域 1 · 意图已落盘，但副作用尚未执行',
        ramText: 'seq 14/15 已提交 execute 意图；进程在进入外部命令前瞬间被 SIGKILL。',
        worldBefore: '真实世界：尚未触及生产环境（0 次副作用执行）。',
        diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy.value}" } }`,
        diskLiveOutput: 'pi.live.tools[0].output = "step 1/10 … step 6/10"（或尚为空）',
      },
      {
        id: 2,
        short: '2: 副作用后·结果前',
        label: '区域 2 · 副作用已运行至 6/10，结果尚未提交',
        ramText: `pid 98319 正在执行 ${toolName.value}，第 7/10 步尚在内存中，+905 ms 时收到 SIGKILL。`,
        worldBefore: `真实世界：外部副作用已经发生！${toolName.value} 已执行 6/10 步并改变外部状态。`,
        diskCheckpoint: `{ status: "running", checkpoint: { phase: "execute", arguments: { target: "site" }, replay: "${storedPolicy.value}" } }`,
        diskLiveOutput: 'pi.live.tools[0].output 已持久化 6/10 行（seq 16…26）',
      },
      {
        id: 3,
        short: '3: 结果提交后',
        label: '区域 3 · pi.tool-result 与 terminal 已原子提交',
        ramText: '工具调用已完成，即将交还控制权给父 generation 任务。',
        worldBefore: '真实世界：全部 10/10 步完成，且磁盘已记录最终结果条目。',
        diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 28 } } }',
        diskLiveOutput: 'pi.live.tools[0] 已标记完成（10/10 行）',
      },
    ]
  }
  return [
    {
      id: 0,
      short: '0: 意图提交前',
      label: '区域 0 · prepare 阶段（意图提交前崩溃）',
      ramText: 'prepare 正在生成幂等键，尚未提交 { phase: "charge", key: "charge-a" }。',
      worldBefore: '外部支付网关：未收到任何扣款请求（0 次扣款）。',
      diskCheckpoint: '{ status: "running", checkpoint: { phase: "prepare" } }',
      diskLiveOutput: '已提交进度：0/10 行（无外部句柄）',
    },
    {
      id: 1,
      short: '1: 意图后·副作用前',
      label: '区域 1 · 意图已提交，扣款/外部调用尚未发出',
      ramText: '意图 { phase: "charge", key: "charge-a" } 已落盘；发送 HTTP 扣款前被 SIGKILL。',
      worldBefore: '外部支付网关：尚未扣款（账户余额未变）。',
      diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy.value}" } }`,
      diskLiveOutput: '重启进程在磁盘上看到完全相同的意图检查点',
    },
    {
      id: 2,
      short: '2: 副作用后·结果前',
      label: '区域 2 · 外部副作用已发生，但结果条目尚未提交',
      ramText: 'payments.charge("charge-a") 已返回回执（或工具已输出 6/10 行），写入终态提交前被 SIGKILL！',
      worldBefore: '外部支付网关：扣款已经成功发生！（客户已被扣费 / 6/10 步已落地）',
      diskCheckpoint: `{ status: "running", checkpoint: { phase: "charge", key: "charge-a", replay: "${storedPolicy.value}" } }`,
      diskLiveOutput: 'pi.live 已持久化 6/10 行进度；但 terminal 与回执条目尚未落盘',
    },
    {
      id: 3,
      short: '3: 结果提交后',
      label: '区域 3 · 终态与回执条目已同批落盘',
      ramText: '任务已结束，等待方即将读取结果。',
      worldBefore: '外部支付网关：已完成扣款，且回执与 terminal 同批保存在存储中。',
      diskCheckpoint: '{ status: "terminal", outcome: { status: "completed", result: { entryId: 25 } } }',
      diskLiveOutput: '任务已终态，所有任务文档已退役',
    },
  ]
})

const currentZone = computed(() => ZONES.value[zone.value] ?? ZONES.value[1])
const inIndistinguishableWindow = computed(() => zone.value === 1 || zone.value === 2)
const bothSafe = computed(() => storedPolicy.value === 'safe' && currentPolicy.value === 'safe')

const recoveryOutcome = computed(() => {
  if (zone.value === 0) {
    return {
      reExecutes: true,
      badge: '安全从头运行',
      tone: 'teal' as const,
      headline: isToolMode.value
        ? '任务仍在 call 阶段：完整重跑验证与 beforeTool，再进入首次执行'
        : '任务仍在 prepare 阶段：重新生成并提交意图，尚未触及外部世界',
      resultJson: JSON.stringify(
        {
          reopenAction: 'running → pending (phase: call / prepare)',
          reExecuteEffect: '首次执行（此前从未发生副作用）',
          outputLines: '1/10 → 10/10',
        },
        null,
        2,
      ),
      explanation: '意图提交前的崩溃代价最小：副作用尚未发生，直接重跑准备阶段即可。',
    }
  }

  if (zone.value === 3) {
    return {
      reExecutes: false,
      badge: '终态跳过（0 次重跑）',
      tone: 'forest' as const,
      headline: '任务已是 terminal：open() + resume() 不执行任何代码',
      resultJson: JSON.stringify(
        {
          reopenAction: 'noop (status === "terminal")',
          receiptEntry: isToolMode.value ? 'entry #28 (completed)' : 'receipt entry committed',
          reExecuteEffect: false,
        },
        null,
        2,
      ),
      explanation: '终态记录与结果条目在同一原子批次落地，重开后绝不会重复触发副作用。',
    }
  }

  if (bothSafe.value) {
    return {
      reExecutes: true,
      badge: '双重 safe 通过 · 重新执行 1..10',
      tone: 'forest' as const,
      headline: isToolMode.value
        ? `已存 safe ∧ 当前 safe：清空旧 6/10 行（seq 31），在新进程 pid 98314 重跑 1..10 步！`
        : '满足安全重放条件：携带同一幂等键 "charge-a" 重试外部调用，由远端去重后提交终态！',
      resultJson: JSON.stringify(
        {
          gate: { storedReplay: 'safe', currentReplay: 'safe', allowReplay: true },
          reopenSequence: ['open(): running → pending (execute)', 'seq 31: clear stale 6/10 output', 'pid 98314: run steps 1/10 … 10/10', 'seq 48: entry #28 (completed)'],
          taskOutcome: { status: 'completed', entryId: 28 },
          externalEffect: zone.value === 2 ? '远端凭幂等键去重（或只读重查无害）' : '首次实际执行外部调用',
        },
        null,
        2,
      ),
      explanation:
        '只有已存意图与当前注册代码双重声明 replay: "safe" 才允许重跑；安全工具清空旧进度并完整跑完 1..10，最终以 completed 结束。',
    }
  }

  const blockReason =
    currentPolicy.value === 'missing'
      ? '当前注册表中工具已缺失（按 unsafe 处理）'
      : storedPolicy.value === 'unsafe' && currentPolicy.value === 'safe'
        ? '已存意图为 unsafe，即使代码后来改成 safe 也绝不重跑'
        : storedPolicy.value === 'safe' && currentPolicy.value === 'unsafe'
          ? '代码已降级为 unsafe，即使旧意图为 safe 也不再重跑'
          : '双方均为默认 unsafe，禁止冒险二次执行副作用'

  return {
    reExecutes: false,
    badge: '拒绝重跑 · 写入 interrupted',
    tone: 'rose' as const,
    headline: `未满足双重 safe（${blockReason}）：直接发射 pi.tool-result (interrupted) 并保留 6 行已提交输出！`,
    resultJson: JSON.stringify(
      {
        role: 'toolResult',
        toolCallId: `${toolName.value}-1`,
        toolName: toolName.value,
        content: [
          {
            type: 'text',
            text:
              zone.value === 2
                ? `${toolName.value} site: step 1/10 (pid 98319)\n… (保留全部 6/10 行已提交输出) …\n${toolName.value} site: step 6/10 (pid 98319)`
                : '(区域 1 崩溃前尚无进度输出)',
          },
          {
            type: 'text',
            text: `<harness>\n[error] Tool ${toolName.value} was interrupted and may have partially run\n</harness>`,
          },
        ],
        isError: true,
        diagnostics: [{ code: 'interrupted' }],
        taskOutcome: { status: 'failed' },
      },
      null,
      2,
    ),
    explanation:
      'Pi Durable 绝不猜测区域 1 与区域 2：任意一侧非 safe 均停止重执行，以 isError: true + code: "interrupted" 保留已落盘输出并结束任务（failed），把决定权交给下一轮模型。',
  }
})

function applyPreset(preset: 'deploy' | 'fetch') {
  zone.value = 2
  if (preset === 'deploy') {
    storedPolicy.value = 'unsafe'
    currentPolicy.value = 'unsafe'
  } else {
    storedPolicy.value = 'safe'
    currentPolicy.value = 'safe'
  }
  triggerReplay()
}

function triggerReplay() {
  replayCount.value += 1
}

let gsapCtx: gsap.Context | null = null
let mm: gsap.MatchMedia | null = null
let motionEnabled = false

onMounted(() => {
  if (!rootRef.value) return
  gsapCtx = gsap.context(() => {}, rootRef.value)
  mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    motionEnabled = true
    return () => {
      motionEnabled = false
    }
  })
})

onBeforeUnmount(() => {
  mm?.revert()
  gsapCtx?.revert()
})

watch(
  [zone, storedPolicy, currentPolicy, replayCount],
  () => {
    if (!motionEnabled || !gsapCtx || !rootRef.value) return
    gsapCtx.add(() => {
      gsap.fromTo(
        '.replay-result-card',
        { opacity: 0.45, y: 6 },
        { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' },
      )
      if (inIndistinguishableWindow.value) {
        gsap.fromTo(
          '.indistinguishable-banner',
          { borderLeftWidth: 6 },
          { borderLeftWidth: 3, duration: 0.35, ease: 'power2.out', overwrite: 'auto' },
        )
      }
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="rootRef" class="pi-lab durable-crash-lab">
    <div class="pi-lab-controls">
      <div class="crash-slider-block">
        <div class="crash-slider-head">
          <span class="pi-lab-label">SIGKILL 4 区域注入位置</span>
          <span class="pi-chip" :class="inIndistinguishableWindow ? 'rose' : 'teal'">
            {{ currentZone.short }}
          </span>
        </div>
        <Slider
          v-model:value="zone"
          :min="0"
          :max="3"
          :step="1"
          :format="(v: number) => ZONES[v]?.short ?? String(v)"
          aria-label="SIGKILL 崩溃注入区域"
        >
          <div class="crash-slider-row">
            <SliderControl class="crash-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb aria-label="拖动选择 4 个 SIGKILL 崩溃区域" />
              </SliderTrack>
            </SliderControl>
            <SliderValue />
          </div>
        </Slider>
      </div>
    </div>

    <Toolbar aria-label="崩溃区域快捷选择与典型案例" class="pi-lab-presets">
      <ToolbarButton
        v-for="z in ZONES"
        :key="z.id"
        :data-variant="zone === z.id ? 'solid' : undefined"
        @click="zone = z.id"
      >
        {{ z.short }}
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton @click="applyPreset('deploy')">案例：deploy (unsafe)</ToolbarButton>
      <ToolbarButton @click="applyPreset('fetch')">案例：fetch_report (safe)</ToolbarButton>
    </Toolbar>

    <div class="pi-lab-controls crash-policy-bar">
      <div class="policy-group">
        <span class="pi-lab-label">已存意图 replay（磁盘检查点）</span>
        <SegmentedControl v-model:value="storedPolicy" aria-label="已存意图 replay 策略">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="unsafe">unsafe（默认）</SegmentedControlItem>
          <SegmentedControlItem value="safe">safe</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="policy-group">
        <span class="pi-lab-label">当前注册代码 replay（新进程）</span>
        <SegmentedControl v-model:value="currentPolicy" aria-label="当前注册代码 replay 策略">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="unsafe">unsafe</SegmentedControlItem>
          <SegmentedControlItem value="safe">safe</SegmentedControlItem>
          <SegmentedControlItem value="missing">缺失 / 已移除</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <Button data-variant="solid" @click="triggerReplay">
        ↻ 模拟 open() + resume()
      </Button>
    </div>

    <div
      class="pi-lab-invariant indistinguishable-banner"
      :class="inIndistinguishableWindow ? 'tone-amber' : 'tone-teal'"
    >
      <div class="indist-head">
        <strong>
          {{
            inIndistinguishableWindow
              ? '⚠️ 磁盘不可区分窗口（区域 1 vs 区域 2）已激活'
              : '磁盘不可区分窗口（区域 1 vs 区域 2）说明'
          }}
        </strong>
        <span class="pi-chip" :class="inIndistinguishableWindow ? 'rose' : 'gray'">
          {{ inIndistinguishableWindow ? `当前命中区域 ${zone}` : '拖到区域 1 或 2 对比' }}
        </span>
      </div>
      <div class="pi-lab-grid-2 indist-grid">
        <div class="indist-col">
          <span class="pi-lab-label">外部世界真实状态（新进程看不见）</span>
          <p class="indist-text">
            <strong>区域 1：</strong>副作用<strong>尚未发生</strong>（0 次扣款 / 0 步执行）。<br />
            <strong>区域 2：</strong>副作用<strong>已经发生</strong>（已扣款 / 已输出 6/10 行）。
          </p>
        </div>
        <div class="indist-col">
          <span class="pi-lab-label">重启进程在磁盘上看到的检查点（完全相同！）</span>
          <pre class="pi-code-mini">{{ currentZone.diskCheckpoint }}</pre>
        </div>
      </div>
    </div>

    <div class="pi-lab-card crash-ram-card">
      <div class="crash-card-head">
        <h4>易失内存（RAM · SIGKILL 瞬间销毁 · pid 98319）</h4>
        <span class="pi-chip rose">已销毁</span>
      </div>
      <p class="crash-ram-text">{{ currentZone.ramText }}</p>
      <div class="output-progress-bar" aria-label="已提交输出进度">
        <span class="pi-lab-label">已落盘部分输出</span>
        <div class="step-pips" aria-hidden="true">
          <span
            v-for="n in 10"
            :key="n"
            class="step-pip"
            :class="{
              'is-committed': (zone === 2 && n <= 6) || zone === 3,
              'is-replayed': inIndistinguishableWindow && bothSafe && replayCount > 0,
              'is-lost': zone === 2 && n > 6 && !bothSafe,
            }"
          >{{ n }}</span>
        </div>
        <span class="pi-chip" :class="zone === 2 ? 'amber' : zone === 3 ? 'forest' : 'gray'">
          {{ zone === 2 ? '6/10 行已提交' : zone === 3 ? '10/10 行已提交' : '0/10 行' }}
        </span>
      </div>
    </div>

    <div class="pi-crash-line" role="status">
      ⚡ RAM / Disk 崩溃分界线 — {{ currentZone.label }}
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <div class="crash-card-head">
          <h4>持久化存储与外部世界真相</h4>
          <span class="pi-chip blue">SQLite / JSONL 完好</span>
        </div>
        <p class="crash-sub-label">外部世界真实状态</p>
        <p class="crash-body">{{ currentZone.worldBefore }}</p>
        <p class="crash-sub-label">磁盘 `tasks` 检查点</p>
        <pre class="pi-code-mini">{{ currentZone.diskCheckpoint }}</pre>
        <p class="crash-sub-label">`pi.live` 进度记录</p>
        <pre class="pi-code-mini">{{ currentZone.diskLiveOutput }}</pre>
      </section>

      <section class="pi-lab-card replay-result-card" aria-live="polite">
        <div class="crash-card-head">
          <h4>
            新进程恢复判定（pid 98314{{ replayCount > 0 ? ` · 第 ${replayCount} 次模拟` : '' }}）
          </h4>
          <span class="pi-chip" :class="recoveryOutcome.tone">{{ recoveryOutcome.badge }}</span>
        </div>
        <p class="crash-headline">{{ recoveryOutcome.headline }}</p>
        <pre class="pi-code-mini">{{ recoveryOutcome.resultJson }}</pre>
      </section>
    </div>

    <div class="pi-lab-invariant" :class="`tone-${recoveryOutcome.tone}`">
      <strong>恢复结论（{{ storedPolicy }} × {{ currentPolicy }}）：</strong>
      {{ recoveryOutcome.explanation }}
    </div>
  </div>
</template>

<style scoped>
.crash-slider-block {
  width: 100%;
}

.crash-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.crash-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.crash-slider-control {
  flex: 1 1 auto;
}

.crash-policy-bar {
  justify-content: space-between;
  align-items: flex-end;
}

.policy-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.indist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.indist-grid {
  margin-top: 4px;
}

.indist-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.indist-text {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
}

.crash-ram-card {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.crash-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.crash-card-head h4 {
  margin: 0;
}

.crash-ram-text {
  margin: 0 0 8px;
  font-size: 13px;
  color: var(--pi-rose-ink);
}

.output-progress-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.step-pips {
  display: inline-flex;
  gap: 3px;
}

.step-pip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 21px;
  height: 20px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-background);
  font: 600 11px/1 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.step-pip.is-committed {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

.step-pip.is-replayed {
  background: var(--pi-forest-bg);
  border-color: var(--pi-forest-border);
  color: var(--pi-forest-ink);
}

.step-pip.is-lost {
  background: var(--pi-rose-bg);
  border-color: var(--pi-rose-border);
  color: var(--pi-rose-ink);
  text-decoration: line-through;
}

.crash-sub-label {
  margin: 8px 0 3px;
  font: 600 11px/1.3 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.crash-sub-label:first-of-type {
  margin-top: 0;
}

.crash-body,
.crash-headline {
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.crash-headline {
  font-weight: 600;
}
</style>
