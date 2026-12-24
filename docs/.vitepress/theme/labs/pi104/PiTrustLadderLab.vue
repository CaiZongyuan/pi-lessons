<script setup lang="ts">
import { computed, ref } from 'vue'
import { Button } from '@ui-sdk/vue/button'
import { Checkbox, CheckboxIndicator, type CheckedState } from '@ui-sdk/vue/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@ui-sdk/vue/select'

type CliFlag = 'none' | 'approve' | 'no-approve'
type DefaultTrust = 'ask' | 'always' | 'never'
type RunMode = 'interactive' | 'headless'
type HookVerdict = 'undecided' | 'yes' | 'no'
type StoredTrust = 'none' | 'parent-true' | 'cwd-false'
type TrustDecision = 'trusted' | 'untrusted' | 'prompt'

interface LadderRung {
  readonly step: number
  readonly id: string
  readonly title: string
  readonly rule: string
  readonly status: 'passed' | 'winner' | 'skipped'
  readonly outcome: string
}

const CLI_ITEMS: ReadonlyArray<{ value: CliFlag; label: string }> = [
  { value: 'none', label: '无覆盖参数' },
  { value: 'approve', label: '--approve (-a)' },
  { value: 'no-approve', label: '--no-approve (-na)' },
]

const DEFAULT_TRUST_ITEMS: ReadonlyArray<{ value: DefaultTrust; label: string }> = [
  { value: 'ask', label: 'ask（全局默认）' },
  { value: 'always', label: 'always（总是信任）' },
  { value: 'never', label: 'never（永不信任）' },
]

const MODE_ITEMS: ReadonlyArray<{ value: RunMode; label: string }> = [
  { value: 'interactive', label: 'interactive（带交互 UI）' },
  { value: 'headless', label: 'print · json · rpc（无 UI）' },
]

const HOOK_ITEMS: ReadonlyArray<{ value: HookVerdict; label: string }> = [
  { value: 'undecided', label: 'undecided（交下一环）' },
  { value: 'yes', label: 'yes（扩展放行）' },
  { value: 'no', label: 'no（扩展拒绝）' },
]

const STORE_ITEMS: ReadonlyArray<{ value: StoredTrust; label: string }> = [
  { value: 'none', label: '无匹配记录' },
  { value: 'parent-true', label: '祖先目录 = true' },
  { value: 'cwd-false', label: '当前目录 = false' },
]

const hasEmptyPiDir = ref(false)
const hasSettingsSessionDir = ref(true)
const hasExtensionsDir = ref(true)
const hasAgentsMd = ref(true)
const hasOuterSkills = ref(false)

const cliFlag = ref<CliFlag>('none')
const defaultProjectTrust = ref<DefaultTrust>('ask')
const runMode = ref<RunMode>('headless')
const preTrustHook = ref<HookVerdict>('undecided')
const storedTrust = ref<StoredTrust>('none')

function applyPreset(name: 'untrusted-clone' | 'empty-pi-agents' | 'outer-skills' | 'cli-no-approve') {
  if (name === 'untrusted-clone') {
    hasEmptyPiDir.value = false
    hasSettingsSessionDir.value = true
    hasExtensionsDir.value = true
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'headless'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else if (name === 'empty-pi-agents') {
    hasEmptyPiDir.value = true
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'interactive'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else if (name === 'outer-skills') {
    hasEmptyPiDir.value = false
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = false
    hasOuterSkills.value = true
    cliFlag.value = 'none'
    defaultProjectTrust.value = 'ask'
    runMode.value = 'interactive'
    preTrustHook.value = 'undecided'
    storedTrust.value = 'none'
  } else {
    hasEmptyPiDir.value = true
    hasSettingsSessionDir.value = false
    hasExtensionsDir.value = false
    hasAgentsMd.value = true
    hasOuterSkills.value = false
    cliFlag.value = 'no-approve'
    defaultProjectTrust.value = 'always'
    runMode.value = 'interactive'
    preTrustHook.value = 'yes'
    storedTrust.value = 'parent-true'
  }
}

const hasTrustRequiringResources = computed(
  () => hasSettingsSessionDir.value || hasExtensionsDir.value || hasOuterSkills.value,
)

const evaluation = computed(() => {
  let winnerStep = 6
  let decision: TrustDecision = 'untrusted'
  let reason = ''

  if (cliFlag.value === 'approve') {
    winnerStep = 1
    decision = 'trusted'
    reason = 'CLI --approve 优先级最高，直接判定 TRUSTED（仅本次运行，不写 trust.json）。'
  } else if (cliFlag.value === 'no-approve') {
    winnerStep = 1
    decision = 'untrusted'
    reason = 'CLI --no-approve 在扫描项目资源之前生效，即便仓库里没有任何受保护项也判定 UNTRUSTED！'
  } else if (!hasTrustRequiringResources.value) {
    winnerStep = 2
    decision = 'trusted'
    reason = '无八项 .pi 受保护内容且无 .agents/skills：仅有空 .pi/ 或 AGENTS.md 不会触发信任流程，直接 TRUSTED。'
  } else if (preTrustHook.value === 'yes') {
    winnerStep = 3
    decision = 'trusted'
    reason = '预信任阶段仅运行用户与 CLI 扩展（防项目扩展自审），首个返回 "yes" 的处理器胜出 → TRUSTED。'
  } else if (preTrustHook.value === 'no') {
    winnerStep = 3
    decision = 'untrusted'
    reason = '预信任扩展处理器返回 "no" 拦截 → UNTRUSTED，后续阶梯不再执行。'
  } else if (storedTrust.value === 'parent-true') {
    winnerStep = 4
    decision = 'trusted'
    reason = 'findNearestTrustEntry() 命中 ~/.pi/agent/trust.json 中的祖先目录 true 记录 → TRUSTED。'
  } else if (storedTrust.value === 'cwd-false') {
    winnerStep = 4
    decision = 'untrusted'
    reason = 'findNearestTrustEntry() 命中当前目录已保存的 false 拒绝记录 → UNTRUSTED。'
  } else if (defaultProjectTrust.value === 'always') {
    winnerStep = 5
    decision = 'trusted'
    reason = '全局设置 defaultProjectTrust="always" 生效（此键仅读全局 settings.json）→ TRUSTED。'
  } else if (defaultProjectTrust.value === 'never') {
    winnerStep = 5
    decision = 'untrusted'
    reason = '全局设置 defaultProjectTrust="never" 生效 → UNTRUSTED。'
  } else if (runMode.value === 'headless') {
    winnerStep = 6
    decision = 'untrusted'
    reason = 'print / JSON / RPC 模式没有可交互 UI，无法弹窗询问，默认回落为 UNTRUSTED。'
  } else {
    winnerStep = 6
    decision = 'prompt'
    reason = '弹出「Trust project folder?」交互提示（5 个选项）；在用户确认前或直接取消等同于 UNTRUSTED。'
  }

  const rawRungs: ReadonlyArray<{ step: number; id: string; title: string; rule: string; outcome: string }> = [
    {
      step: 1,
      id: 'cli',
      title: '1 · CLI 覆盖',
      rule: '--approve (-a) / --no-approve (-na) 在资源扫描前立即生效',
      outcome:
        cliFlag.value === 'approve'
          ? '命中 → TRUSTED'
          : cliFlag.value === 'no-approve'
            ? '命中 → UNTRUSTED'
            : '未传参，继续',
    },
    {
      step: 2,
      id: 'resources',
      title: '2 · 无需保护的资源',
      rule: '扫描 8 项 .pi/ 受保护项及向上至根的 .agents/skills（空 .pi/ 与 AGENTS.md 不触发）',
      outcome: hasTrustRequiringResources.value ? '检测到受保护资源，继续' : '无受保护项 → TRUSTED',
    },
    {
      step: 3,
      id: 'hook',
      title: '3 · project_trust 扩展钩子',
      rule: '预信任阶段仅载入用户与 CLI 扩展，首个 yes / no 胜出',
      outcome:
        preTrustHook.value === 'yes'
          ? '返回 yes → TRUSTED'
          : preTrustHook.value === 'no'
            ? '返回 no → UNTRUSTED'
            : '返回 undecided，继续',
    },
    {
      step: 4,
      id: 'store',
      title: '4 · ~/.pi/agent/trust.json',
      rule: 'findNearestTrustEntry() 自 cwd 向上取最近一条显式记录',
      outcome:
        storedTrust.value === 'parent-true'
          ? '祖先目录 true → TRUSTED'
          : storedTrust.value === 'cwd-false'
            ? '当前目录 false → UNTRUSTED'
            : '无记录，继续',
    },
    {
      step: 5,
      id: 'default',
      title: '5 · defaultProjectTrust',
      rule: '仅读全局设置：always → TRUSTED · never → UNTRUSTED · ask → 下一阶',
      outcome:
        defaultProjectTrust.value === 'always'
          ? 'always → TRUSTED'
          : defaultProjectTrust.value === 'never'
            ? 'never → UNTRUSTED'
            : 'ask，继续',
    },
    {
      step: 6,
      id: 'prompt',
      title: '6 · UI 提示 / 无 UI 回退',
      rule: 'interactive 弹窗询问（取消即 UNTRUSTED）；print · json · rpc 无 UI 直接 UNTRUSTED',
      outcome:
        runMode.value === 'headless'
          ? '无交互 UI → UNTRUSTED'
          : '弹出 5 选项提示（未批准 = UNTRUSTED）',
    },
  ]

  const rungs: LadderRung[] = rawRungs.map((r) => ({
    ...r,
    status: r.step < winnerStep ? 'passed' : r.step === winnerStep ? 'winner' : 'skipped',
  }))

  return { winnerStep, decision, reason, rungs }
})

const isEffectivelyTrusted = computed(() => evaluation.value.decision === 'trusted')

const bypassAuditItems = computed(() => {
  const items: Array<{ id: string; title: string; detail: string }> = []
  if (hasAgentsMd.value) {
    items.push({
      id: 'agents-md',
      title: 'AGENTS.md（上下文文件已注入系统提示词）',
      detail: 'loadProjectContextFiles() 完全不检查项目信任！只有 --no-context-files (-nc) 能阻止其传给模型。',
    })
  }
  if (hasSettingsSessionDir.value) {
    items.push({
      id: 'session-dir',
      title: '.pi/settings.json → sessionDir（会话目录已被读取）',
      detail: '会话目录在信任判定完成前就已选定 (CA/src/main.ts:688)；即便项目被拒信，仓库仍可改变会话文件写入位置（其他项目设置项则被置空 {}）。',
    })
  }
  return items
})

function onEmptyPiDirChange(v: CheckedState) {
  hasEmptyPiDir.value = v === true
}

function onSettingsSessionDirChange(v: CheckedState) {
  hasSettingsSessionDir.value = v === true
}

function onExtensionsDirChange(v: CheckedState) {
  hasExtensionsDir.value = v === true
}

function onAgentsMdChange(v: CheckedState) {
  hasAgentsMd.value = v === true
}

function onOuterSkillsChange(v: CheckedState) {
  hasOuterSkills.value = v === true
}

function onCliChange(v: string | null) {
  if (v === 'none' || v === 'approve' || v === 'no-approve') cliFlag.value = v
}

function onDefaultTrustChange(v: string | null) {
  if (v === 'ask' || v === 'always' || v === 'never') defaultProjectTrust.value = v
}

function onModeChange(v: string | null) {
  if (v === 'interactive' || v === 'headless') runMode.value = v
}

function onHookChange(v: string | null) {
  if (v === 'undecided' || v === 'yes' || v === 'no') preTrustHook.value = v
}

function onStoreChange(v: string | null) {
  if (v === 'none' || v === 'parent-true' || v === 'cwd-false') storedTrust.value = v
}
</script>

<template>
  <div class="pi-lab">
    <div class="pi-lab-presets" role="group" aria-label="项目信任场景预设">
      <span class="pi-lab-label">如果……会怎样？</span>
      <Button @click="applyPreset('untrusted-clone')">陌生仓库 headless 启动</Button>
      <Button @click="applyPreset('empty-pi-agents')">仅空 .pi/ 与 AGENTS.md</Button>
      <Button @click="applyPreset('outer-skills')">git 根外存在 .agents/skills</Button>
      <Button @click="applyPreset('cli-no-approve')">干净目录传 --no-approve</Button>
      <Button @click="applyPreset('untrusted-clone')">重置信任审计</Button>
    </div>

    <div class="pi-lab-card">
      <h4>1. 仓库目录内容（勾选检出文件夹中包含的项目）</h4>
      <div class="checkbox-grid">
        <label class="pi-field-inline">
          <Checkbox
            :checked="hasEmptyPiDir"
            aria-label="包含 .pi/ 空目录"
            @checked-change="onEmptyPiDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>.pi/ 空目录</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasSettingsSessionDir"
            aria-label="包含 .pi/settings.json（含 sessionDir）"
            @checked-change="onSettingsSessionDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>.pi/settings.json (含 sessionDir)</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasExtensionsDir"
            aria-label="包含 .pi/extensions/ 扩展目录"
            @checked-change="onExtensionsDirChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>.pi/extensions/</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasAgentsMd"
            aria-label="包含 AGENTS.md 上下文文件"
            @checked-change="onAgentsMdChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>AGENTS.md</span>
        </label>

        <label class="pi-field-inline">
          <Checkbox
            :checked="hasOuterSkills"
            aria-label="包含 git 根外的 ../.agents/skills"
            @checked-change="onOuterSkillsChange"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          <span>../.agents/skills (git根外)</span>
        </label>
      </div>
    </div>

    <div class="pi-lab-controls select-grid">
      <Select :value="cliFlag" :items="[...CLI_ITEMS]" @value-change="onCliChange">
        <SelectLabel>CLI 覆盖标志</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in CLI_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="preTrustHook" :items="[...HOOK_ITEMS]" @value-change="onHookChange">
        <SelectLabel>预信任钩子返回值</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in HOOK_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="storedTrust" :items="[...STORE_ITEMS]" @value-change="onStoreChange">
        <SelectLabel>trust.json 已存记录</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in STORE_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="defaultProjectTrust" :items="[...DEFAULT_TRUST_ITEMS]" @value-change="onDefaultTrustChange">
        <SelectLabel>全局 defaultProjectTrust</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in DEFAULT_TRUST_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>

      <Select :value="runMode" :items="[...MODE_ITEMS]" @value-change="onModeChange">
        <SelectLabel>运行模式</SelectLabel>
        <SelectTrigger>
          <SelectValue />
          <span aria-hidden="true">▾</span>
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="item in MODE_ITEMS" :key="item.value" :value="item.value">
            {{ item.label }}
            <SelectItemIndicator aria-hidden="true">✓</SelectItemIndicator>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div
      class="pi-lab-invariant"
      :class="
        evaluation.decision === 'trusted'
          ? 'tone-teal'
          : evaluation.decision === 'prompt'
            ? 'tone-amber'
            : 'tone-rose'
      "
      aria-live="polite"
    >
      <strong>胜出阶梯 #{{ evaluation.winnerStep }} · 最终裁决：</strong>
      {{
        evaluation.decision === 'trusted'
          ? 'TRUSTED'
          : evaluation.decision === 'prompt'
            ? '等待交互提示确认（取消即 UNTRUSTED）'
            : 'UNTRUSTED'
      }}
      — {{ evaluation.reason }}
    </div>

    <section class="pi-lab-card" aria-label="resolveProjectTrusted 六阶梯判定链">
      <div class="ladder-head">
        <h4>RESOLVEPROJECTTRUSTED() 6 阶梯（首条答复胜出 · CA/src/core/project-trust.ts:46）</h4>
        <span
          class="pi-chip"
          :class="
            evaluation.decision === 'trusted'
              ? 'teal'
              : evaluation.decision === 'prompt'
                ? 'amber'
                : 'rose'
          "
        >
          {{
            evaluation.decision === 'trusted'
              ? '最终状态：TRUSTED'
              : evaluation.decision === 'prompt'
                ? '最终状态：PROMPT（默认 UNTRUSTED）'
                : '最终状态：UNTRUSTED'
          }}
        </span>
      </div>

      <ol class="ladder-list">
        <li
          v-for="rung in evaluation.rungs"
          :key="rung.id"
          class="ladder-rung"
          :class="[
            `is-${rung.status}`,
            rung.status === 'winner'
              ? evaluation.decision === 'trusted'
                ? 'win-teal'
                : evaluation.decision === 'prompt'
                  ? 'win-amber'
                  : 'win-rose'
              : '',
          ]"
        >
          <div class="rung-main">
            <strong>{{ rung.title }}</strong>
            <span>{{ rung.rule }}</span>
          </div>
          <span
            class="pi-chip"
            :class="
              rung.status === 'winner'
                ? evaluation.decision === 'trusted'
                  ? 'teal'
                  : evaluation.decision === 'prompt'
                    ? 'amber'
                    : 'rose'
                : 'gray'
            "
          >
            {{ rung.status === 'skipped' ? '未到达（上方已裁决）' : rung.outcome }}
          </span>
        </li>
      </ol>
    </section>

    <section
      v-if="bypassAuditItems.length > 0"
      class="audit-strip"
      role="region"
      aria-label="未信任绕过审计条"
    >
      <div class="audit-head">
        <span class="pi-chip rose">实际仍已加载项（安全审计）</span>
        <strong>
          {{
            isEffectivelyTrusted
              ? '注意：以下两项本来就绕过项目信任关卡，即使拒绝信任依然生效！'
              : '警报：当前项目为 UNTRUSTED / 未批准，但以下内容仍已绕过信任关卡生效！'
          }}
        </strong>
      </div>
      <ul class="audit-list">
        <li v-for="item in bypassAuditItems" :key="item.id">
          <code>{{ item.title }}</code> — {{ item.detail }}
        </li>
      </ul>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-label="受信任关卡拦截与放行清单">
        <h4>受信任关卡控制的项目资源</h4>
        <ul class="gate-list">
          <li>
            <span class="pi-chip" :class="hasExtensionsDir && isEffectivelyTrusted ? 'teal' : 'gray'">
              .pi/extensions/
            </span>
            <span>
              {{
                !hasExtensionsDir
                  ? '目录中不存在'
                  : isEffectivelyTrusted
                    ? '已加载（与宿主同权限执行）'
                    : '已阻止加载'
              }}
            </span>
          </li>
          <li>
            <span class="pi-chip" :class="hasSettingsSessionDir && isEffectivelyTrusted ? 'teal' : 'gray'">
              .pi/settings.json (常规键)
            </span>
            <span>
              {{
                !hasSettingsSessionDir
                  ? '文件不存在'
                  : isEffectivelyTrusted
                    ? '已合并入生效设置（除 4 项仅全局键）'
                    : '已置空 {}（但 sessionDir 已在判定前读取！）'
              }}
            </span>
          </li>
        </ul>
      </section>

      <section class="pi-lab-card" aria-label="git 根外技能目录边界说明">
        <h4>边界分歧：../.AGENTS/SKILLS（GIT 根外）</h4>
        <p class="boundary-note">
          <template v-if="hasOuterSkills">
            <span class="pi-chip amber">触发询问，但加载 0 个技能</span>
            <code>hasTrustRequiringProjectResources()</code> 向上遍历至文件系统根（trust-manager.ts:196），因此触发信任判定；
            但技能发现止步于 git 根目录（package-manager.ts:468），即便授予信任，其中技能也一个都不会加载！
          </template>
          <template v-else>
            未勾选 git 根外的 <code>../.agents/skills</code>。勾选它可观察「触发信任询问却 0 加载」的遍历分歧。
          </template>
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.checkbox-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 16px;
}
.select-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 10px 12px;
}
.select-grid :deep([data-slot="select"]) {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}
.select-grid :deep([data-slot="select-trigger"]) {
  width: 100%;
  min-width: 0;
}
.ladder-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.ladder-head h4 {
  margin: 0;
}
.ladder-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ladder-rung {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  padding: 7px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
  font-size: 12.5px;
  transition: opacity 0.14s ease, border-color 0.14s ease;
}
.ladder-rung.is-skipped {
  opacity: 0.48;
}
.ladder-rung.win-teal {
  border-color: var(--pi-teal-border);
  border-left: 3px solid var(--pi-teal-border);
  background: var(--pi-teal-bg);
  color: var(--pi-teal-ink);
}
.ladder-rung.win-amber {
  border-color: var(--pi-amber-border);
  border-left: 3px solid var(--pi-amber-border);
  background: var(--pi-amber-bg);
  color: var(--pi-amber-ink);
}
.ladder-rung.win-rose {
  border-color: var(--pi-rose-border);
  border-left: 3px solid var(--pi-rose-border);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
}
.rung-main {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rung-main strong {
  font: 600 12.5px/1.35 var(--vp-font-family-mono);
}
.rung-main span {
  font-size: 12px;
  color: var(--ui-muted-foreground);
}
.audit-strip {
  padding: 10px 12px;
  border: 1.5px solid var(--pi-rose-border);
  border-left: 4px solid var(--pi-rose-border);
  border-radius: var(--ui-radius);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.audit-head {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 13px;
}
.audit-list {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  line-height: 1.55;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.gate-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 7px;
  font-size: 12.5px;
}
.gate-list li {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.boundary-note {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-muted-foreground);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
}
</style>
