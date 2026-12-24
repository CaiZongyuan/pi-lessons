<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import { useLocalizedCopy } from '../../lib/i18n'
import {
  DURABLE_AGENT_RESOLUTION_LAB_COPY,
  type ReloadTiming,
  type ScenarioId,
} from './DurableAgentResolutionLab.i18n'

interface ExtEntry {
  name: string
  version: string
  tools: string[]
  sections: string[]
  wraps?: string[]
  note?: string
}

const copy = useLocalizedCopy(DURABLE_AGENT_RESOLUTION_LAB_COPY)
const scenario = ref<ScenarioId>('baseline')
const timing = ref<ReloadTiming>('next-phase')

function setTiming(next: string | null) {
  if (next === 'mid-phase' || next === 'next-phase') timing.value = next
}

const scenarioConfig = computed(() => {
  const t = copy.value
  const isMid = timing.value === 'mid-phase'

  const baseExtensions: ExtEntry[] = [
    { name: 'coding', version: 'v1', tools: ['read', 'write', 'edit', 'bash'], sections: ['preamble', 'cwd'] },
    { name: 'venv', version: 'v1', tools: ['bash'], sections: ['venv_env'], note: t.notes.baseVenv },
    { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'], note: t.notes.baseTiming },
  ]

  if (scenario.value === 'baseline') {
    return {
      installed: baseExtensions,
      storedAgent: t.baseline.storedAgent,
      selectedOrder: ['coding (v1)', 'venv (v1)', 'timing (v1)'],
      collected: [
        { name: 'read', owner: 'coding v1', replaced: false },
        { name: 'write', owner: 'coding v1', replaced: false },
        { name: 'edit', owner: 'coding v1', replaced: false },
        { name: 'bash', owner: t.baseline.bashOwner, replaced: true },
      ],
      wrapped: [
        { name: 'read', detail: 'coding v1' },
        { name: 'write', detail: 'coding v1' },
        { name: 'edit', detail: 'coding v1' },
        { name: 'bash', detail: t.wrappedTiming('venv v1') },
      ],
      filtered: ['read', 'write', 'edit', 'bash (venv · timed)'],
      sections: ['preamble', 'cwd', 'venv_env'],
      systemEntries: [
        {
          label: t.baseline.sysLabel,
          json: '{ "sections": { "preamble": "...", "cwd": "<cwd>/repo</cwd>", "venv_env": "..." }, "toolsAdded": ["read","write","edit","bash"] }',
        },
      ],
      cacheStatus: { label: t.baseline.cacheStatus, tone: 'teal' as const },
      timingSummary: t.baseline.timingSummary,
      invariantTone: 'teal' as const,
      invariant: t.baseline.invariant,
    }
  }

  if (scenario.value === 'inplace-reload') {
    const activeVer = isMid ? 'v1' : 'v2'
    const installed: ExtEntry[] = [
      { name: 'coding', version: 'v1', tools: ['read', 'write', 'edit', 'bash'], sections: ['preamble', 'cwd'] },
      { name: 'venv', version: 'v2', tools: ['bash'], sections: ['venv_env'], note: t.notes.inplaceVenv },
      { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'], note: t.notes.inplaceTiming },
    ]
    return {
      installed,
      storedAgent: t.inplaceReload.storedAgent,
      selectedOrder: [`coding (v1)`, `venv (${activeVer})`, `timing (v1)`],
      collected: [
        { name: 'read', owner: 'coding v1', replaced: false },
        { name: 'write', owner: 'coding v1', replaced: false },
        { name: 'edit', owner: 'coding v1', replaced: false },
        { name: 'bash', owner: t.inplaceReload.bashOwner(activeVer), replaced: true },
      ],
      wrapped: [
        { name: 'read', detail: 'coding v1' },
        { name: 'write', detail: 'coding v1' },
        { name: 'edit', detail: 'coding v1' },
        { name: 'bash', detail: t.wrappedTiming(`venv ${activeVer}`) },
      ],
      filtered: ['read', 'write', 'edit', `bash (venv ${activeVer} · timed)`],
      sections: ['preamble', 'cwd', 'venv_env'],
      systemEntries: isMid
        ? [
            {
              label: t.inplaceReload.midSysLabel,
              json: t.inplaceReload.midSysJson,
            },
          ]
        : [
            {
              label: t.inplaceReload.nextSysLabel,
              json: t.inplaceReload.nextSysJson,
            },
          ],
      cacheStatus: isMid
        ? { label: t.inplaceReload.midCacheStatus, tone: 'teal' as const }
        : { label: t.inplaceReload.nextCacheStatus, tone: 'forest' as const },
      timingSummary: isMid ? t.inplaceReload.midTimingSummary : t.inplaceReload.nextTimingSummary,
      invariantTone: 'teal' as const,
      invariant: isMid ? t.inplaceReload.midInvariant : t.inplaceReload.nextInvariant,
    }
  }

  if (scenario.value === 'uninstall-reinstall') {
    const installed: ExtEntry[] = [
      { name: 'venv', version: 'v1', tools: ['bash'], sections: ['venv_env'], note: t.notes.uninstallVenv },
      { name: 'timing', version: 'v1', tools: [], sections: [], wraps: ['bash'] },
      {
        name: 'coding',
        version: 'v2',
        tools: ['read', 'write', 'edit', 'bash'],
        sections: ['preamble', 'cwd'],
        note: t.notes.uninstallCoding,
      },
    ]
    return {
      installed,
      storedAgent: t.uninstallReinstall.storedAgent,
      selectedOrder: isMid
        ? [t.uninstallReinstall.midCodingSelected, 'venv (v1)', 'timing (v1)']
        : ['venv (v1)', 'timing (v1)', t.uninstallReinstall.nextCodingSelected],
      collected: isMid
        ? [
            { name: 'read', owner: 'coding v1', replaced: false },
            { name: 'write', owner: 'coding v1', replaced: false },
            { name: 'edit', owner: 'coding v1', replaced: false },
            { name: 'bash', owner: t.uninstallReinstall.midBashOwner, replaced: true },
          ]
        : [
            { name: 'bash', owner: t.uninstallReinstall.nextBashOwner, replaced: true },
            { name: 'read', owner: 'coding v2', replaced: false },
            { name: 'write', owner: 'coding v2', replaced: false },
            { name: 'edit', owner: 'coding v2', replaced: false },
          ],
      wrapped: isMid
        ? [
            { name: 'read', detail: 'coding v1' },
            { name: 'bash', detail: t.wrappedTiming('venv v1') },
          ]
        : [
            { name: 'bash', detail: t.uninstallReinstall.nextBashWrapped },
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
              label: t.uninstallReinstall.midSysLabel,
              json: t.uninstallReinstall.midSysJson,
            },
          ]
        : [
            {
              label: t.uninstallReinstall.nextSysLabel1,
              json: '{ "sections": { "preamble": null, "cwd": null, "venv_env": null } }',
            },
            {
              label: t.uninstallReinstall.nextSysLabel2,
              json: '{ "sections": { "venv_env": "...", "preamble": "...", "cwd": "..." } }',
            },
          ],
      cacheStatus: isMid
        ? { label: t.uninstallReinstall.midCacheStatus, tone: 'amber' as const }
        : { label: t.uninstallReinstall.nextCacheStatus, tone: 'rose' as const },
      timingSummary: isMid
        ? t.uninstallReinstall.midTimingSummary
        : t.uninstallReinstall.nextTimingSummary,
      invariantTone: 'rose' as const,
      invariant: t.uninstallReinstall.invariant,
    }
  }

  if (scenario.value === 'plan-mode') {
    const installed: ExtEntry[] = [
      ...baseExtensions,
      { name: 'plan', version: 'v1', tools: ['submit_plan'], sections: ['plan_mode'], note: t.notes.planExt },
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
        { name: 'bash', detail: t.wrappedTiming('venv v1') },
        { name: 'submit_plan', detail: 'plan v1 (terminate: true)' },
      ],
      filtered: [t.planMode.filteredRead, t.planMode.filteredSubmitPlan],
      sections: ['preamble', 'cwd', 'venv_env', 'plan_mode'],
      systemEntries: [
        {
          label: t.planMode.enterSysLabel,
          json: t.planMode.enterSysJson,
        },
        {
          label: t.planMode.exitSysLabel,
          json: '{ "sections": { "plan_mode": null }, "toolsAdded": ["write","edit","bash"], "toolsRemoved": ["submit_plan"] }',
        },
      ],
      cacheStatus: { label: t.planMode.cacheStatus, tone: 'forest' as const },
      timingSummary: t.planMode.timingSummary,
      invariantTone: 'teal' as const,
      invariant: t.planMode.invariant,
    }
  }

  return {
    installed: baseExtensions,
    storedAgent: t.removeOverwrite.storedAgent,
    selectedOrder: ['coding (v1)', 'venv (v1)', 'timing (v1)'],
    collected: [
      { name: 'read', owner: 'coding v1', replaced: false },
      { name: 'write', owner: 'coding v1', replaced: false },
      { name: 'edit', owner: t.removeOverwrite.editOwner, replaced: false },
      { name: 'bash', owner: 'venv v1', replaced: true },
    ],
    wrapped: [
      { name: 'read', detail: 'coding v1' },
      { name: 'write', detail: 'coding v1' },
      { name: 'edit', detail: t.removeOverwrite.editWrapped },
      { name: 'bash', detail: t.removeOverwrite.bashWrapped },
    ],
    filtered: ['read', 'write', t.removeOverwrite.filteredEditWarn],
    sections: ['preamble', 'cwd', 'venv_env'],
    systemEntries: [
      {
        label: t.removeOverwrite.sysLabel,
        json: t.removeOverwrite.sysJson,
      },
    ],
    cacheStatus: { label: t.removeOverwrite.cacheStatus, tone: 'amber' as const },
    timingSummary: t.removeOverwrite.timingSummary,
    invariantTone: 'rose' as const,
    invariant: t.removeOverwrite.invariant,
  }
})
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-controls">
      <div class="control-row">
        <span class="pi-lab-label">{{ copy.actionsLabel }}</span>
        <Toolbar :aria-label="copy.actionsToolbarAria">
          <ToolbarButton
            :data-variant="scenario === 'inplace-reload' ? 'solid' : undefined"
            @click="scenario = 'inplace-reload'"
          >
            {{ copy.btnInplaceReload }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'uninstall-reinstall' ? 'solid' : undefined"
            @click="scenario = 'uninstall-reinstall'"
          >
            {{ copy.btnUninstallReinstall }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'plan-mode' ? 'solid' : undefined"
            @click="scenario = 'plan-mode'"
          >
            {{ copy.btnPlanMode }}
          </ToolbarButton>
          <ToolbarButton
            :data-variant="scenario === 'remove-overwrite' ? 'danger' : undefined"
            @click="scenario = 'remove-overwrite'"
          >
            {{ copy.btnRemoveOverwrite }}
          </ToolbarButton>
          <ToolbarSeparator />
          <ToolbarButton
            :data-variant="scenario === 'baseline' ? 'solid' : undefined"
            @click="scenario = 'baseline'"
          >
            {{ copy.btnBaseline }}
          </ToolbarButton>
        </Toolbar>
      </div>

      <div class="control-row">
        <span class="pi-lab-label">{{ copy.timingLabel }}</span>
        <SegmentedControl
          :value="timing"
          :aria-label="copy.timingAria"
          @value-change="setTiming"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="mid-phase">{{ copy.timingMidPhase }}</SegmentedControlItem>
          <SegmentedControlItem value="next-phase">{{ copy.timingNextPhase }}</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <section class="pi-lab-card">
      <div class="card-head">
        <h4>{{ copy.pipelineTitle }}</h4>
        <span class="pi-chip" :class="scenarioConfig.cacheStatus.tone">
          {{ scenarioConfig.cacheStatus.label }}
        </span>
      </div>

      <div class="stored-line">
        <span class="pi-lab-label">{{ copy.storedAgentLabel }}</span>
        <code class="mono-inline">{{ scenarioConfig.storedAgent }}</code>
      </div>

      <div class="pipeline-4">
        <div class="pipe-step">
          <span class="step-num">STEP 1 · SELECT</span>
          <strong>{{ copy.step1Title }}</strong>
          <div class="chip-col">
            <span v-for="ext in scenarioConfig.selectedOrder" :key="ext" class="pi-chip blue">
              {{ ext }}
            </span>
          </div>
        </div>

        <div class="pipe-step">
          <span class="step-num">STEP 2 · COLLECT</span>
          <strong>{{ copy.step2Title }}</strong>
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
          <strong>{{ copy.step3Title }}</strong>
          <div class="chip-col">
            <span v-for="w in scenarioConfig.wrapped" :key="w.name" class="pi-chip violet">
              {{ w.name }}: {{ w.detail }}
            </span>
          </div>
        </div>

        <div class="pipe-step">
          <span class="step-num">STEP 4 · FILTER</span>
          <strong>{{ copy.step4Title }}</strong>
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
            {{ copy.sectionOrderPrefix }}{{ scenarioConfig.sections.join(' → ') }}
          </div>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card">
        <h4>{{ copy.registryTitle }}</h4>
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
        <h4>{{ copy.systemDiffTitle }}</h4>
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
