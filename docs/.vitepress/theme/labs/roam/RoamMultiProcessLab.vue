<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/vue/tabs'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type BoundaryTab = 'chord' | 'widget' | 'terminal'
type ResizeOwner = 'tab-a' | 'tab-b'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface LogRow {
  readonly id: number
  readonly badge: string
  readonly tone: Tone
  readonly text: string
}

const activeTab = ref<BoundaryTab>('chord')
let seqCounter = 10

const K_WINDOW = 2
const deltaRev = ref<number>(1)
const inFlightStates = ref<Array<{ id: number; label: string }>>([
  { id: 1, label: 'state#1 (token Δ1)' },
])
const pendingOps = ref<string[]>([])
const chordLog = ref<LogRow[]>([
  {
    id: 1,
    badge: 'INIT',
    tone: 'teal',
    text: 'Server 以零解析中继改写外层 origin=7 信封；当前在途 state 窗口占用 1 / 2。',
  },
])

function pushChordLog(badge: string, tone: Tone, text: string) {
  chordLog.value = [{ id: seqCounter++, badge, tone, text }, ...chordLog.value].slice(0, 6)
}

function emitStateDelta() {
  deltaRev.value += 1
  const rev = deltaRev.value
  const label = `state#${rev} (token Δ${rev})`
  if (inFlightStates.value.length < K_WINDOW) {
    inFlightStates.value = [...inFlightStates.value, { id: rev, label }]
    pushChordLog(
      'WIRE',
      'blue',
      `发出 ${label}（窗口 ${inFlightStates.value.length}/${K_WINDOW}），Server 不解析 Part 载荷直接中继。`,
    )
  } else {
    pendingOps.value = [...pendingOps.value, `Δ${rev}`]
    pushChordLog(
      'FOLD',
      'amber',
      `K=2 窗口已满！${label} 在源端 PendingOps 中折叠合并（累计 ${pendingOps.value.length} 笔待刷更新），绝不堆积过时帧。`,
    )
  }
}

function invokeRpcCall() {
  const callId = seqCounter++
  if (pendingOps.value.length > 0) {
    const flushed = pendingOps.value.join('+')
    pendingOps.value = []
    pushChordLog(
      'BYPASS',
      'indigo',
      `RPC call#${callId} 走穿窗快车道：发出 result 前强制先刷出折叠态 state(${flushed})，紧随 result(${callId})，客户端绝不闪回旧状态！`,
    )
  } else {
    pushChordLog(
      'RESULT',
      'forest',
      `RPC call#${callId} 的 result 绕过 K=2 状态窗直达浏览器（无积压 PendingOps 需要预刷）。`,
    )
  }
}

function ackOldestState() {
  if (inFlightStates.value.length === 0) {
    pushChordLog('IDLE', 'gray', '在途窗口已空，无需 ACK。')
    return
  }
  const [acked, ...rest] = inFlightStates.value
  inFlightStates.value = rest
  if (pendingOps.value.length > 0) {
    const merged = pendingOps.value.join('+')
    pendingOps.value = []
    const nextId = seqCounter++
    inFlightStates.value = [...inFlightStates.value, { id: nextId, label: `state(merged ${merged})` }]
    pushChordLog(
      'ACK→FLUSH',
      'teal',
      `标签页 ACK ${acked.label} 腾出槽位 → 立刻发出一帧合并增量 state(${merged})。`,
    )
  } else {
    pushChordLog('ACK', 'teal', `标签页 ACK ${acked.label}，在途窗口降至 ${inFlightStates.value.length}/${K_WINDOW}。`)
  }
}

function resetChord() {
  deltaRev.value = 1
  inFlightStates.value = [{ id: 1, label: 'state#1 (token Δ1)' }]
  pendingOps.value = []
  chordLog.value = [
    {
      id: seqCounter++,
      badge: 'RESET',
      tone: 'teal',
      text: '已重置 Chord /chord 窗口：origin=7 在途 1/2，PendingOps 为空。',
    },
  ]
}

const widgetFlightRev = ref<number>(1)
const widgetInFlight = ref<number>(0)
const widgetSentCount = ref<number>(0)
const widgetBlockedCount = ref<number>(0)
const widgetLog = ref<LogRow[]>([
  {
    id: 2,
    badge: 'CSP',
    tone: 'violet',
    text: 'iframe 使用 sandbox="allow-scripts allow-modals" + referrerpolicy="no-referrer"（显式省略 allow-same-origin），配合 HTTP Content-Security-Policy 响应头将 origin 锁定为不透明 null。',
  },
])

function pushWidgetLog(badge: string, tone: Tone, text: string) {
  widgetLog.value = [{ id: seqCounter++, badge, tone, text }, ...widgetLog.value].slice(0, 6)
}

function mutateWidgetState() {
  widgetFlightRev.value += 1
  widgetInFlight.value += 1
  const rev = widgetFlightRev.value
  pushWidgetLog(
    'DELTA',
    'blue',
    `postMessage 发出飞行有序 Delta pi.state (rev=${rev}, inFlight=${widgetInFlight.value}) → 宿主按提交序号严格排重，旧帧绝不覆盖新帧。`,
  )
}

function callPiSend() {
  widgetSentCount.value += 1
  pushWidgetLog(
    'PI.SEND',
    'forest',
    `iframe 调用 pi.send("应用筛选方案 #${widgetSentCount.value}") → 宿主转交 SessionControl，以真实用户身份注入对话，无法绕过会话权限。`,
  )
}

function probeLocalStorage() {
  widgetBlockedCount.value += 1
  pushWidgetLog(
    'BLOCKED',
    'rose',
    'SecurityError: Failed to read "localStorage" from "Window" — 不透明 origin (null) 彻底隔离父页 Cookie、Storage 与 DOM！',
  )
}

function resetWidget() {
  widgetFlightRev.value = 1
  widgetInFlight.value = 0
  widgetSentCount.value = 0
  widgetBlockedCount.value = 0
  widgetLog.value = [
    {
      id: seqCounter++,
      badge: 'RESET',
      tone: 'violet',
      text: '沙箱状态已重置：sandbox="allow-scripts allow-modals" · referrerpolicy="no-referrer" · 无 allow-same-origin。',
    },
  ]
}

const workerKilled = ref<boolean>(false)
const serverRestarting = ref<boolean>(false)
const downgradedToRead = ref<boolean>(false)
const resizeOwner = ref<ResizeOwner>('tab-a')

function onResizeOwnerChange(v: string | null) {
  if (v === 'tab-a' || v === 'tab-b') resizeOwner.value = v
}

function onTabChange(v: string | null) {
  if (v === 'chord' || v === 'widget' || v === 'terminal') activeTab.value = v
}

const terminalView = computed(() => {
  const ptyColsRows = resizeOwner.value === 'tab-a' ? '120 × 36' : '80 × 24'
  const wsState = serverRestarting.value
    ? { label: 'WS 重连中（恢复后重新 attach）', tone: 'amber' as Tone }
    : downgradedToRead.value
      ? { label: '已因 CLOSE_ACCESS (4409) 断开并重连为只读观看（完全撤销权限时发 CLOSE_FORBIDDEN 4403）', tone: 'rose' as Tone }
      : { label: '已直连 /x/pi.terminals/attach/:session/:terminal', tone: 'forest' as Tone }

  const inputMode = downgradedToRead.value
    ? 'watch-only（禁止 stdin 键入与 TIOCSWINSZ 调整尺寸）'
    : `读写交互（当前尺寸所有权归属最后键入者：${resizeOwner.value === 'tab-a' ? '标签页 A' : '标签页 B'} · ${ptyColsRows}）`

  return { ptyColsRows, wsState, inputMode }
})

const topologyNodes = computed(() => {
  const tab = activeTab.value
  return [
    {
      id: 'browser',
      title: '① Browser Tab',
      chip:
        tab === 'chord'
          ? `WS /chord · 在途 ${inFlightStates.value.length}/${K_WINDOW}`
          : tab === 'widget'
            ? 'Host + 不透明 iframe'
            : downgradedToRead.value
              ? 'Terminal WS (watch-only)'
              : 'Terminal WS (Use)',
      tone: (tab === 'widget' && widgetBlockedCount.value > 0
        ? 'violet'
        : downgradedToRead.value && tab === 'terminal'
          ? 'amber'
          : 'blue') as Tone,
      desc:
        tab === 'chord'
          ? '消费二进制 Wire v5 帧并回传 ACK。'
          : tab === 'widget'
            ? '宿主页持有认证；Widget 困在不透明 origin 沙箱。'
            : '单标签页同时持有 /chord 与独立 Terminal WS。',
    },
    {
      id: 'server',
      title: '② pi-roam Server',
      chip:
        tab === 'terminal' && serverRestarting.value
          ? '重启中断（重连中）'
          : tab === 'chord'
            ? '零解析中继 (origin 改写)'
            : tab === 'terminal'
              ? '鉴权代理 · CLOSE_ACCESS'
              : 'SessionControl 入口',
      tone: (tab === 'terminal' && serverRestarting.value ? 'rose' : 'teal') as Tone,
      desc:
        tab === 'chord'
          ? '只改写外层 origin 信封，不解析内部 Part。'
          : tab === 'widget'
            ? '所有 pi.send 统一经 SessionControl 按用户身份校验。'
            : '权限降级瞬间发 CLOSE_ACCESS 关闭写通道。',
    },
    {
      id: 'worker',
      title: '③ Session Worker',
      chip:
        tab === 'terminal' && workerKilled.value
          ? '已 SIGKILL 崩溃'
          : tab === 'chord'
            ? `PendingOps: ${pendingOps.value.length}`
            : '运行 Agent 与插件',
      tone: (tab === 'terminal' && workerKilled.value ? 'rose' : 'indigo') as Tone,
      desc:
        tab === 'chord'
          ? '执行 K=2 状态折叠与 call 穿窗预刷。'
          : tab === 'terminal' && workerKilled.value
            ? 'Worker 崩溃不影响 pi-env 中的 PTY 进程！'
            : '隔离单会话执行与代码状态。',
    },
    {
      id: 'pienv',
      title: '④ Rust pi-env Daemon',
      chip: 'PTY 持续存活',
      tone: 'forest' as Tone,
      desc: '独立守护进程托管真实 PTY 与子进程，跨越 Worker 崩溃与 Server 重启不掉线。',
    },
  ]
})

const currentInvariant = computed(() => {
  if (activeTab.value === 'chord') {
    if (pendingOps.value.length > 0) {
      return {
        tone: 'amber' as const,
        text: `K=2 窗口已满且 PendingOps 折叠了 ${pendingOps.value.length} 笔更新：此时若发起 RPC call，Chord 会在发出 result 前强制刷出等待中的 state，既消除队列积压又保证 UI 零撕裂。`,
      }
    }
    return {
      tone: 'teal' as const,
      text: 'Wire v5 零解析中继 + K=2 ACK 流控窗口：Server 只改写外层 origin 信封，状态更新最多允许 2 帧在途，超额更新自动折叠在源端 PendingOps。',
    }
  }
  if (activeTab.value === 'widget') {
    if (widgetBlockedCount.value > 0) {
      return {
        tone: 'rose' as const,
        text: '不透明沙箱不变量已验证：HTML Widget iframe 故意省略 allow-same-origin，使 origin 成为不可预测的 null；任何访问父页 localStorage、Cookie 或 DOM 的尝试都在浏览器引擎层直接抛出 SecurityError。',
      }
    }
    return {
      tone: 'teal' as const,
      text: 'HTML Widget 仅保留两条受控 postMessage 通道：飞行有序的 Delta pi.state 同步视图状态，pi.send 则经宿主 SessionControl 以真实用户身份发言，杜绝未授权越权调用。',
    }
  }
  if (downgradedToRead.value) {
    return {
      tone: 'rose' as const,
      text: '权限降级不变量：当终端权限从 Use 降为 Read 时，Server 不会原地静默忽略按键，而是立刻以 CLOSE_ACCESS 关闭现有 attach 连接，强制客户端重连为只读 watch-only 模式并回收 resize 所有权。',
    }
  }
  if (workerKilled.value || serverRestarting.value) {
    return {
      tone: 'amber' as const,
      text: 'PTY 跨故障存活不变量：终端走独立 WebSocket 直抵 Rust pi-env 守护进程，与 Chord 及 Session Worker 彻底解耦——即使 Worker 被 SIGKILL 或 Server 重启，运行中的 PTY 与终端历史仍完好无损。',
    }
  }
  return {
    tone: 'teal' as const,
    text: '多客户端终端协同不变量：PTY 驻留在独立的 Rust pi-env daemon 中，多标签页同时 attach 时，终端尺寸（cols×rows）所有权自动跟随最后键入者（last-typer），避免分屏抖动。',
  }
})
</script>

<template>
  <div class="pi-lab roam-mp-lab">
    <section class="pi-lab-card" aria-label="单标签页四层跨进程拓扑">
      <div class="card-head">
        <h4>单浏览器标签页内的四层跨进程边界拓扑</h4>
        <span class="pi-chip blue">
          {{
            activeTab === 'chord'
              ? '通道 1 · /chord Wire v5'
              : activeTab === 'widget'
                ? '通道 2 · iframe postMessage'
                : '通道 3 · /x/pi.terminals/attach'
          }}
        </span>
      </div>

      <div class="topo-grid">
        <div
          v-for="node in topologyNodes"
          :key="node.id"
          class="topo-node"
          :class="{ 'is-down': node.tone === 'rose' }"
        >
          <strong>{{ node.title }}</strong>
          <span class="pi-chip" :class="node.tone">{{ node.chip }}</span>
          <p>{{ node.desc }}</p>
        </div>
      </div>
    </section>

    <Tabs :value="activeTab" @value-change="onTabChange">
      <TabsList aria-label="选择多进程边界与流控实验场景">
        <TabsTab value="chord">Chord K=2 流控与穿窗</TabsTab>
        <TabsTab value="widget">HTML Widget 不透明沙箱</TabsTab>
        <TabsTab value="terminal">Terminal 独立通道与崩溃存活</TabsTab>
      </TabsList>

      <TabsPanel value="chord">
        <div class="pi-lab">
          <Toolbar aria-label="Chord 流控与穿窗操作" class="pi-lab-controls">
            <ToolbarButton data-variant="solid" @click="emitStateDelta">
              发射状态更新 (Delta)
            </ToolbarButton>
            <ToolbarButton @click="invokeRpcCall">发起 RPC 调用 (call)</ToolbarButton>
            <ToolbarButton :disabled="inFlightStates.length === 0" @click="ackOldestState">
              模拟标签页 ACK
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton @click="resetChord">重置流控窗口</ToolbarButton>
          </Toolbar>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>在途状态窗口（K = {{ K_WINDOW }}）与 PENDINGOPS</h4>
                <span class="pi-chip" :class="inFlightStates.length >= K_WINDOW ? 'amber' : 'teal'">
                  在途 {{ inFlightStates.length }} / {{ K_WINDOW }}
                </span>
              </div>
              <div class="slot-row">
                <div
                  v-for="slotIdx in K_WINDOW"
                  :key="slotIdx"
                  class="window-slot"
                  :class="{ 'is-filled': Boolean(inFlightStates[slotIdx - 1]) }"
                >
                  <span class="pi-lab-label">槽位 #{{ slotIdx }}</span>
                  <span
                    class="pi-chip"
                    :class="inFlightStates[slotIdx - 1] ? 'blue' : 'gray'"
                  >
                    {{ inFlightStates[slotIdx - 1]?.label ?? '空闲' }}
                  </span>
                </div>
              </div>
              <div class="pending-box">
                <span class="pi-lab-label">源端折叠区 PendingOps</span>
                <div class="chip-wrap">
                  <span v-for="op in pendingOps" :key="op" class="pi-chip amber">{{ op }}</span>
                  <span v-if="pendingOps.length === 0" class="muted-hint">空（窗口未满或已随 ACK / RPC 预刷清空）</span>
                </div>
              </div>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <h4>WIRE v5 帧顺序与穿窗日志</h4>
              <ul class="event-log">
                <li v-for="row in chordLog" :key="row.id" class="event-row">
                  <span class="pi-chip" :class="row.tone">{{ row.badge }}</span>
                  <span>{{ row.text }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="widget">
        <div class="pi-lab">
          <Toolbar aria-label="HTML Widget 沙箱边界操作" class="pi-lab-controls">
            <ToolbarButton data-variant="solid" @click="mutateWidgetState">
              修改 pi.state (测试飞行队列)
            </ToolbarButton>
            <ToolbarButton @click="callPiSend">调用 pi.send (用户身份发言)</ToolbarButton>
            <ToolbarButton data-variant="danger" @click="probeLocalStorage">
              尝试访问父页 localStorage
            </ToolbarButton>
            <ToolbarSeparator />
            <ToolbarButton @click="resetWidget">重置沙箱日志</ToolbarButton>
          </Toolbar>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>IFRAME 沙箱属性与受控桥接</h4>
                <span class="pi-chip violet">origin: "null"</span>
              </div>
              <pre class="pi-code-mini">&lt;iframe
  sandbox="allow-scripts allow-modals"
  referrerpolicy="no-referrer"
  &lt;!-- 刻意省略 allow-same-origin --&gt;
/&gt;
# HTTP Response Header on frame route:
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' ...</pre>
              <div class="widget-stats">
                <span class="pi-chip blue">pi.state 飞行序号: rev {{ widgetFlightRev }}</span>
                <span class="pi-chip forest">pi.send → SessionControl: {{ widgetSentCount }} 次</span>
                <span class="pi-chip" :class="widgetBlockedCount > 0 ? 'rose' : 'gray'">
                  越权拦截: {{ widgetBlockedCount }} 次
                </span>
              </div>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <h4>POSTMESSAGE 桥接与 CSP 拦截日志</h4>
              <ul class="event-log">
                <li v-for="row in widgetLog" :key="row.id" class="event-row">
                  <span class="pi-chip" :class="row.tone">{{ row.badge }}</span>
                  <span>{{ row.text }}</span>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </TabsPanel>

      <TabsPanel value="terminal">
        <div class="pi-lab">
          <div class="pi-lab-controls term-controls">
            <label class="pi-field-inline">
              <Switch
                :checked="workerKilled"
                aria-label="切换杀死 Session Worker 故障"
                @checked-change="(v: boolean) => (workerKilled = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>杀死 Session Worker</span>
            </label>

            <label class="pi-field-inline">
              <Switch
                :checked="serverRestarting"
                aria-label="切换重启 pi-roam Server 故障"
                @checked-change="(v: boolean) => (serverRestarting = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>重启 Server</span>
            </label>

            <label class="pi-field-inline">
              <Switch
                :checked="downgradedToRead"
                aria-label="将终端权限从 Use 降级为 Read"
                @checked-change="(v: boolean) => (downgradedToRead = v)"
              >
                <SwitchThumb />
              </Switch>
              <span>权限从 <code>Use</code> 降级为 <code>Read</code></span>
            </label>

            <div class="resize-owner-wrap">
              <span class="pi-lab-label">最后键入者 (Resize Owner)</span>
              <SegmentedControl
                :value="resizeOwner"
                aria-label="选择最后键入的终端标签页"
                @value-change="onResizeOwnerChange"
              >
                <SegmentedControlIndicator />
                <SegmentedControlItem value="tab-a">标签页 A (120×36)</SegmentedControlItem>
                <SegmentedControlItem value="tab-b">标签页 B (80×24)</SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>

          <div class="pi-lab-grid-2">
            <section class="pi-lab-card">
              <div class="card-head">
                <h4>RUST PI-ENV DAEMON PTY 状态</h4>
                <span class="pi-chip forest">PID 41820 · 存活</span>
              </div>
              <pre class="pi-code-mini">$ cargo test --workspace
running 142 tests ... ok (PTY 进程未中断)
geometry: {{ terminalView.ptyColsRows }} (owner: {{ downgradedToRead ? '仅读冻结' : resizeOwner }})</pre>
              <p class="term-note">
                无论 Session Worker 崩溃还是 Server 重启，托管于独立守护进程 <code>pi-env</code> 内的 PTY 始终存活并保留终端缓冲区。
              </p>
            </section>

            <section class="pi-lab-card" aria-live="polite">
              <div class="card-head">
                <h4>ATTACH 通道与权限态</h4>
                <span class="pi-chip" :class="terminalView.wsState.tone">
                  {{ downgradedToRead ? 'CLOSE_ACCESS → watch-only' : serverRestarting ? 'RECONNECTING' : 'ATTACHED' }}
                </span>
              </div>
              <div class="term-kv">
                <div>
                  <span class="pi-lab-label">WebSocket 路由状态</span>
                  <p>{{ terminalView.wsState.label }}</p>
                </div>
                <div>
                  <span class="pi-lab-label">输入与尺寸控制权</span>
                  <p>{{ terminalView.inputMode }}</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </TabsPanel>
    </Tabs>

    <motion.div
      :key="`${activeTab}-${pendingOps.length}-${widgetBlockedCount}-${workerKilled}-${serverRestarting}-${downgradedToRead}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${currentInvariant.tone}`"
      aria-live="polite"
    >
      <strong>多进程边界不变量：</strong>{{ currentInvariant.text }}
    </motion.div>
  </div>
</template>

<style scoped>
.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.card-head h4 {
  margin: 0;
}

.topo-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.topo-node {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 5px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.topo-node.is-down {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.topo-node strong {
  font: 600 12.5px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.topo-node p {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.slot-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}

.window-slot {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 7px 9px;
  border: 1px dashed var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.window-slot.is-filled {
  border-style: solid;
  border-color: var(--pi-blue-border);
  background: var(--pi-blue-bg);
}

.pending-box {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding-top: 8px;
  border-top: 1px solid var(--ui-border);
}

.chip-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
}

.muted-hint {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}

.event-log {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.event-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-foreground);
}

.widget-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.term-controls {
  justify-content: space-between;
}

.resize-owner-wrap {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.term-note {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ui-muted-foreground);
}

.term-kv {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.term-kv p {
  margin: 2px 0 0;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--ui-foreground);
}

@media (max-width: 880px) {
  .topo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .topo-grid,
  .slot-row {
    grid-template-columns: 1fr;
  }
}
</style>
