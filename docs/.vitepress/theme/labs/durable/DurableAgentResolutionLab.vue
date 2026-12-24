<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'

type ScenarioId = 'baseline' | 'inplace-reload' | 'uninstall-reinstall' | 'plan-mode' | 'remove-overwrite'
type ReloadTiming = 'mid-phase' | 'next-phase'

interface ExtEntry {
  name: string
  version: string
  tools: string[]
  sections: string[]
  wraps?: string[]
  note?: string
}

const scenario = ref<ScenarioId>('baseline')
const timing = ref<ReloadTiming>('next-phase')

function setTiming(next: string | null) {
  if (next === 'mid-phase' || next === 'next-phase') timing.value = next
}

const scenarioConfig = computed(() => {
  const isMid = timing.value === 'mid-phase'

  const baseExtensions: ExtEntry[] = [
    { name: 'coding', version: 'v1', tools: ['read', 'write', 'edit', 'bash'], sections: ['preamble', 'cwd'] },
    { name: 'venv', version: 'v1', tools: ['bash'], sections: ['venv_env'], note: '原位替换 bash' },
    { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'], note: '按名称包装胜出的 bash' },
  ]

  if (scenario.value === 'baseline') {
    return {
      installed: baseExtensions,
      storedAgent: '{ model: "claude-sonnet-4-5" } // extensions/tools 未设置 → 跟随宿主默认',
      selectedOrder: ['coding (v1)', 'venv (v1)', 'timing (v1)'],
      collected: [
        { name: 'read', owner: 'coding v1', replaced: false },
        { name: 'write', owner: 'coding v1', replaced: false },
        { name: 'edit', owner: 'coding v1', replaced: false },
        { name: 'bash', owner: 'venv v1（原位替换 coding）', replaced: true },
      ],
      wrapped: [
        { name: 'read', detail: 'coding v1' },
        { name: 'write', detail: 'coding v1' },
        { name: 'edit', detail: 'coding v1' },
        { name: 'bash', detail: 'venv v1 + timing 包装' },
      ],
      filtered: ['read', 'write', 'edit', 'bash (venv · timed)'],
      sections: ['preamble', 'cwd', 'venv_env'],
      systemEntries: [
        {
          label: '基线 pi.system #10（无变更时不追加新条目）',
          json: '{ "sections": { "preamble": "...", "cwd": "<cwd>/repo</cwd>", "venv_env": "..." }, "toolsAdded": ["read","write","edit","bash"] }',
        },
      ],
      cacheStatus: { label: 'Prompt Cache 命中（基线稳定）', tone: 'teal' as const },
      timingSummary: '默认状态下，同名工具由靠后的扩展（venv）原位替换，包装器（timing）装饰最终胜出者。',
      invariantTone: 'teal' as const,
      invariant: 'pi.agent 只存名称不存代码；解析严格走 4 步：按序选择扩展 → 按序收集并原位覆盖同名项 → 包装胜出者 → 过滤工具。',
    }
  }

  if (scenario.value === 'inplace-reload') {
    const activeVer = isMid ? 'v1' : 'v2'
    const installed: ExtEntry[] = [
      { name: 'coding', version: 'v1', tools: ['read', 'write', 'edit', 'bash'], sections: ['preamble', 'cwd'] },
      { name: 'venv', version: 'v2', tools: ['bash'], sections: ['venv_env'], note: '同名 install 原位替换 v1→v2' },
      { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'], note: '继续包装新 bash' },
    ]
    return {
      installed,
      storedAgent: '{ model: "claude-sonnet-4-5" } // 磁盘零写入！热重载不触及 pi.agent',
      selectedOrder: [`coding (v1)`, `venv (${activeVer})`, `timing (v1)`],
      collected: [
        { name: 'read', owner: 'coding v1', replaced: false },
        { name: 'write', owner: 'coding v1', replaced: false },
        { name: 'edit', owner: 'coding v1', replaced: false },
        { name: 'bash', owner: `venv ${activeVer}（位置不变，原位覆盖）`, replaced: true },
      ],
      wrapped: [
        { name: 'read', detail: 'coding v1' },
        { name: 'write', detail: 'coding v1' },
        { name: 'edit', detail: 'coding v1' },
        { name: 'bash', detail: `venv ${activeVer} + timing 包装` },
      ],
      filtered: ['read', 'write', 'edit', `bash (venv ${activeVer} · timed)`],
      sections: ['preamble', 'cwd', 'venv_env'],
      systemEntries: isMid
        ? [
            {
              label: '当前阶段中途：无新 pi.system（继续使用启动快照 v1）',
              json: '// 当前运行中的 pi.tool / 阶段保留启动时的注册表快照 → 返回 "v1"，绝不打断',
            },
          ]
        : [
            {
              label: '下一阶段 · 仅 1 条局部位置 diff（区段顺序完全保留）',
              json: '{ "sections": { "venv_env": "<venv_env>python 3.13 (v2)</venv_env>" } } // preamble、cwd 保持原位不动',
            },
          ],
      cacheStatus: isMid
        ? { label: 'Prompt Cache 100% 命中（阶段快照固定为 v1）', tone: 'teal' as const }
        : { label: 'Prompt Cache 前缀命中（仅尾段原地补丁）', tone: 'forest' as const },
      timingSummary: isMid
        ? '阶段中途观察：正在执行的工具调用仍持有启动时的 v1 快照并返回 "v1"，同名 install 绝不会发信号打断在途工作。'
        : '下一阶段观察：新阶段取得 v2 快照，扩展顺序与位置未变，若区段文本有更新只追加 1 条单键补丁。',
      invariantTone: 'teal' as const,
      invariant: isMid
        ? '运行期间同名 install(v2) 不会打断当前阶段（D.7.8）：同一阶段内查找、钩子、执行与结算固定使用同一份注册表快照（v1）。'
        : '同名 install 原位替换保留安装顺序，因此工具优先级、包装链与区段顺序全部稳定，不会破坏提示词缓存前缀！',
    }
  }

  if (scenario.value === 'uninstall-reinstall') {
    const installed: ExtEntry[] = [
      { name: 'venv', version: 'v1', tools: ['bash'], sections: ['venv_env'], note: '现在排第 1 位' },
      { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'] },
      { name: 'coding', version: 'v2', tools: ['read', 'write', 'edit', 'bash'], sections: ['preamble', 'cwd'], note: '卸载后重装移到了末尾！' },
    ]
    return {
      installed,
      storedAgent: '{ model: "claude-sonnet-4-5" } // 跟随宿主默认安装顺序',
      selectedOrder: isMid
        ? ['coding (v1 · 快照保留)', 'venv (v1)', 'timing (v1)']
        : ['venv (v1)', 'timing (v1)', 'coding (v2 · 末尾胜出！)'],
      collected: isMid
        ? [
            { name: 'read', owner: 'coding v1', replaced: false },
            { name: 'write', owner: 'coding v1', replaced: false },
            { name: 'edit', owner: 'coding v1', replaced: false },
            { name: 'bash', owner: 'venv v1（当前阶段未切换）', replaced: true },
          ]
        : [
            { name: 'bash', owner: 'coding v2（反转覆盖 venv！）', replaced: true },
            { name: 'read', owner: 'coding v2', replaced: false },
            { name: 'write', owner: 'coding v2', replaced: false },
            { name: 'edit', owner: 'coding v2', replaced: false },
          ],
      wrapped: isMid
        ? [
            { name: 'read', detail: 'coding v1' },
            { name: 'bash', detail: 'venv v1 + timing 包装' },
          ]
        : [
            { name: 'bash', detail: 'coding v2 + timing 包装（胜出者已反转！）' },
            { name: 'read', detail: 'coding v2' },
            { name: 'write', detail: 'coding v2' },
            { name: 'edit', detail: 'coding v2' },
          ],
      filtered: isMid
        ? ['read', 'write', 'edit', 'bash (venv v1 · timed)']
        : ['bash (coding v2 · timed)', 'read', 'write', 'edit'],
      sections: isMid ? ['preamble', 'cwd', 'venv_env'] : ['venv_env', 'preamble', 'cwd'],
      systemEntries: isMid
        ? [
            {
              label: '当前阶段中途：暂未提交（保留旧快照顺序）',
              json: '// 重排效果将在下一个 generation prepare 时一次性爆发',
            },
          ]
        : [
            {
              label: '重排条目 1/2（清空全部旧区段）',
              json: '{ "sections": { "preamble": null, "cwd": null, "venv_env": null } }',
            },
            {
              label: '重排条目 2/2（按新顺序全量重建 · src/harness/prompt.ts）',
              json: '{ "sections": { "venv_env": "...", "preamble": "...", "cwd": "..." } }',
            },
          ],
      cacheStatus: isMid
        ? { label: '当前阶段暂未失效（下一阶段必失效）', tone: 'amber' as const }
        : { label: 'Prompt Cache MISS（区段重排触发双条目全量重写！）', tone: 'rose' as const },
      timingSummary: isMid
        ? '当前阶段尚未重新解析，仍看到旧顺序；一旦进入下一阶段，重排后果就会显现。'
        : '卸载后重装将 coding 推到注册表末尾：不仅 coding 的 bash 反向覆盖了 venv 的 bash，而且区段顺序改变迫使 Harness 写入两条 pi.system 条目，彻底击穿提示词缓存！',
      invariantTone: 'rose' as const,
      invariant: '切忌用 uninstall + install 代替热重载！位置即优先级：移到末尾会改变同名工具胜者，且单条补丁无法移动区段位置，必须写“全删 + 全建”两条 pi.system，造成 Prompt Cache 失效。',
    }
  }

  if (scenario.value === 'plan-mode') {
    const installed: ExtEntry[] = [
      ...baseExtensions,
      { name: 'plan', version: 'v1', tools: ['submit_plan'], sections: ['plan_mode'], note: '示例 27 计划模式扩展' },
    ]
    return {
      installed,
      storedAgent: '{ extensions: { add: ["plan"] }, tools: ["read", "submit_plan"] }',
      selectedOrder: ['coding (v1)', 'venv (v1)', 'timing (v1)', 'plan (v1 · add)'],
      collected: [
        { name: 'read', owner: 'coding v1', replaced: false },
        { name: 'write', owner: 'coding v1', replaced: false },
        { name: 'edit', owner: 'coding v1', replaced: false },
        { name: 'bash', owner: 'venv v1', replaced: true },
        { name: 'submit_plan', owner: 'plan v1', replaced: false },
      ],
      wrapped: [
        { name: 'read', detail: 'coding v1' },
        { name: 'bash', detail: 'venv v1 + timing 包装' },
        { name: 'submit_plan', detail: 'plan v1 (terminate: true)' },
      ],
      filtered: ['read（按存储列表顺序保留）', 'submit_plan（新增）'],
      sections: ['preamble', 'cwd', 'venv_env', 'plan_mode'],
      systemEntries: [
        {
          label: '进入 Plan Mode · 单条增量 pi.system（示例 27）',
          json: '{ "sections": { "plan_mode": "<plan_mode>只读规划...</plan_mode>" }, "toolsAdded": ["submit_plan"], "toolsRemoved": ["write","edit","bash"] }',
        },
        {
          label: '退出时 configure({ extensions: null, tools: null })',
          json: '{ "sections": { "plan_mode": null }, "toolsAdded": ["write","edit","bash"], "toolsRemoved": ["submit_plan"] }',
        },
      ],
      cacheStatus: { label: 'Prompt Cache 前缀命中（仅末尾增删 plan_mode）', tone: 'forest' as const },
      timingSummary: 'Plan Mode 不改动注册表，只通过 configure() 写入名称；preamble / cwd / read 均保留原位，缓存前缀不受破坏。',
      invariantTone: 'teal' as const,
      invariant: '示例 27 最佳实践：用 extensions: { add: [Plan] } 与显式 tools 列表切换只读计划模式；只追加 1 条轻量系统补丁，退出时置 null 即恢复跟随宿主默认值。',
    }
  }

  return {
    installed: baseExtensions,
    storedAgent: '调用1: configure({ tools: { remove: ["edit"] } }) → 调用2: configure({ tools: { remove: ["bash"] } }) ⇒ 磁盘仅剩 { tools: { remove: ["bash"] } }！',
    selectedOrder: ['coding (v1)', 'venv (v1)', 'timing (v1)'],
    collected: [
      { name: 'read', owner: 'coding v1', replaced: false },
      { name: 'write', owner: 'coding v1', replaced: false },
      { name: 'edit', owner: 'coding v1（意外复活！）', replaced: false },
      { name: 'bash', owner: 'venv v1', replaced: true },
    ],
    wrapped: [
      { name: 'read', detail: 'coding v1' },
      { name: 'write', detail: 'coding v1' },
      { name: 'edit', detail: 'coding v1（不再被过滤）' },
      { name: 'bash', detail: 'venv v1 + timing 包装（将被过滤）' },
    ],
    filtered: ['read', 'write', 'edit ⚠ 意外恢复给模型！'],
    sections: ['preamble', 'cwd', 'venv_env'],
    systemEntries: [
      {
        label: '第二次调用后的 pi.system 补丁（edit 竟出现在 toolsAdded！）',
        json: '{ "toolsAdded": ["edit"], "toolsRemoved": ["bash"] } // 两次 { remove } 不会累加！',
      },
    ],
    cacheStatus: { label: '工具声明抖动（edit 意外回归，触发工具区变更）', tone: 'amber' as const },
    timingSummary: 'configure() 对每个字段执行整体替换，{ remove } 列表绝不累加！先删 edit 再删 bash，结果只有 bash 被删，edit 重新暴露给模型。',
    invariantTone: 'rose' as const,
    invariant: '规范 §2.2 陷阱：configure() 中给定字段整体替换旧值，null 清除，undefined 不改。UI 开关必须先读取当前 remove 列表，合并写入 ["edit", "bash"]！',
  }
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">注册表与配置动作</span>
        <Toolbar aria-label="扩展注册表与智能体配置实验动作栏">
          <ToolbarButton
            :data-variant="scenario === 'inplace-reload' ? 'solid' : undefined"
            @click="scenario = 'inplace-reload'"
          >
            同名热重载 install
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'uninstall-reinstall' ? 'solid' : undefined"
            @click="scenario = 'uninstall-reinstall'"
          >
            先 uninstall 再 install 移到末尾
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'plan-mode' ? 'solid' : undefined"
            @click="scenario = 'plan-mode'"
          >
            启用 Plan Mode 预设
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'remove-overwrite' ? 'danger' : undefined"
            @click="scenario = 'remove-overwrite'"
          >
            演示连续 {remove} 覆盖误用
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton
            :data-variant="scenario === 'baseline' ? 'solid' : undefined"
            @click="scenario = 'baseline'"
          >
            恢复默认基线
          </ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">热重载观察点</span>
        <SegmentedControl
          :value="timing"
          aria-label="热重载生效阶段时机切换"
          @value-change="setTiming"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="mid-phase">阶段中途（沿用启动快照）</SegmentedControlItem>
          <SegmentedControlItem value="next-phase">下一阶段（读取新快照）</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>PI.AGENT 4 步解析管线（D.7.3 · 不写存储，每次决策现场派生）</h4>
        <span class="pi-chip" :class="scenarioConfig.cacheStatus.tone">
          {{ scenarioConfig.cacheStatus.label }}
        </span>
      </div>

      <div class="stored-line">
        <span class="pi-lab-label">磁盘 pi.agent</span>
        <code class="mono-inline">{{ scenarioConfig.storedAgent }}</code>
      </div>

      <div class="pipeline-4">
        <div class="pipe-step">
          <span class="step-num">STEP 1 · SELECT</span>
          <strong>按序选择扩展</strong>
          <div class="chip-col">
            <span v-for="ext in scenarioConfig.selectedOrder" :key="ext" class="pi-chip blue">
              {{ ext }}
            </span>
          </div>
        </div>

        <div class="pipe-step">
          <span class="step-num">STEP 2 · COLLECT</span>
          <strong>同名原位替换（后者胜）</strong>
          <div class="chip-col">
            <span
              v-for="item in scenarioConfig.collected"
              :key="item.name"
              class="pi-chip"
              :class="item.replaced ? 'plum' : 'teal'"
            >
              {{ item.name }} ← {{ item.owner }}
            </span>
          </div>
        </div>

        <div class="pipe-step">
          <span class="step-num">STEP 3 · WRAP</span>
          <strong>按名包装胜出者</strong>
          <div class="chip-col">
            <span v-for="w in scenarioConfig.wrapped" :key="w.name" class="pi-chip violet">
              {{ w.name }}: {{ w.detail }}
            </span>
          </div>
        </div>

        <div class="pipe-step">
          <span class="step-num">STEP 4 · FILTER</span>
          <strong>过滤输出工具与区段</strong>
          <div class="chip-col">
            <span
              v-for="t in scenarioConfig.filtered"
              :key="t"
              class="pi-chip"
              :class="t.includes('⚠') ? 'rose' : 'forest'"
            >
              {{ t }}
            </span>
          </div>
          <div class="sec-order">
            区段序：{{ scenarioConfig.sections.join(' → ') }}
          </div>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <h4>进程内存 REGISTRY 安装顺序（位置即优先级）</h4>
        <div class="reg-list">
          <div v-for="(ext, idx) in scenarioConfig.installed" :key="ext.name" class="reg-row">
            <span class="pi-chip indigo">#{{ idx + 1 }} {{ ext.name }} ({{ ext.version }})</span>
            <span class="reg-detail">
              tools: [{{ ext.tools.join(', ') || '—' }}] · sections: [{{ ext.sections.join(', ') || '—' }}]
              <template v-if="ext.wraps?.length"> · wraps: [{{ ext.wraps.join(', ') }}]</template>
            </span>
            <span v-if="ext.note" class="pi-chip amber">{{ ext.note }}</span>
          </div>
        </div>
      </section>

      <section class="pi-lab-card">
        <h4>PI.SYSTEM 位置 DIFF 与缓存影响（D.7.7）</h4>
        <div class="diff-stack">
          <div v-for="entry in scenarioConfig.systemEntries" :key="entry.label" class="diff-block">
            <div class="diff-title">{{ entry.label }}</div>
            <pre class="pi-code-mini">{{ entry.json }}</pre>
          </div>
        </div>
        <p class="timing-note">{{ scenarioConfig.timingSummary }}</p>
      </section>
    </div>

    <div
      class="pi-lab-invariant"
      :class="{
        'tone-teal': scenarioConfig.invariantTone === 'teal',
        'tone-rose': scenarioConfig.invariantTone === 'rose',
      }"
    >
      {{ scenarioConfig.invariant }}
    </div>
  </div>
</template>

<style scoped>
.control-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
  width: 100%;
}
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
.stored-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  margin-bottom: 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.mono-inline {
  font: 400 12px/1.45 var(--vp-font-family-mono);
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}
.pipeline-4 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.pipe-step {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 8px 9px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
}
.step-num {
  font: 600 10.5px/1.2 var(--vp-font-family-mono);
  letter-spacing: 0.06em;
  color: var(--ui-primary);
}
.chip-col {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.sec-order {
  margin-top: 3px;
  font: 500 11.5px/1.35 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}
.reg-list,
.diff-stack {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.reg-row {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 6px 8px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}
.reg-detail {
  font: 400 11.5px/1.4 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  overflow-wrap: anywhere;
}
.diff-block {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.diff-title {
  font: 600 12px/1.35 var(--vp-font-family-base);
  color: var(--ui-foreground);
}
.timing-note {
  margin: 8px 0 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
}
@media (max-width: 640px) {
  .pipeline-4 {
    grid-template-columns: 1fr;
  }
}
</style>
