<script setup lang="ts">
import { computed, ref } from 'vue'
import { motion } from 'motion-v'
import { Button } from '@ui-sdk/vue/button'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'

type CallerId = 'owner' | 'session-editor' | 'participant' | 'session-agent'
type ThingId = 'project-doc' | 'coding-tools' | 'machine'
type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

const caller = ref<CallerId>('session-editor')
const thing = ref<ThingId>('machine')

const sessionPrivate = ref<boolean>(false)
const projectQuiet = ref<boolean>(false)
const projectAlterThing = ref<boolean>(false)
const devicePolicyLock = ref<boolean>(false)
const elevationAdmin = ref<boolean>(false)

function isCaller(v: string | null): v is CallerId {
  return v === 'owner' || v === 'session-editor' || v === 'participant' || v === 'session-agent'
}

function isThing(v: string | null): v is ThingId {
  return v === 'project-doc' || v === 'coding-tools' || v === 'machine'
}

function onCallerChange(v: string | null) {
  if (isCaller(v)) caller.value = v
}

function onThingChange(v: string | null) {
  if (isThing(v)) thing.value = v
}

function applyPreset(name: 'rule-c-machine' | 'private-fence' | 'device-lock' | 'elevation-lift') {
  if (name === 'rule-c-machine') {
    caller.value = 'session-editor'
    thing.value = 'machine'
    sessionPrivate.value = false
    projectQuiet.value = false
    projectAlterThing.value = false
    devicePolicyLock.value = false
    elevationAdmin.value = false
  } else if (name === 'private-fence') {
    caller.value = 'participant'
    thing.value = 'project-doc'
    sessionPrivate.value = true
    projectQuiet.value = false
    projectAlterThing.value = false
    devicePolicyLock.value = false
    elevationAdmin.value = false
  } else if (name === 'device-lock') {
    caller.value = 'session-agent'
    thing.value = 'coding-tools'
    sessionPrivate.value = false
    projectQuiet.value = true
    projectAlterThing.value = true
    devicePolicyLock.value = true
    elevationAdmin.value = false
  } else {
    caller.value = 'session-agent'
    thing.value = 'coding-tools'
    sessionPrivate.value = false
    projectQuiet.value = false
    projectAlterThing.value = false
    devicePolicyLock.value = false
    elevationAdmin.value = true
  }
}

const evalResult = computed(() => {
  const c = caller.value
  const t = thing.value
  const quiet = projectQuiet.value
  const alter = projectAlterThing.value
  const locked = devicePolicyLock.value
  const elevated = elevationAdmin.value

  const effectiveSessionPrivate = sessionPrivate.value || (elevated && c === 'session-agent')
  const autoMarkedPrivate = elevated && c === 'session-agent' && !sessionPrivate.value
  const audience: 'people' | 'agents' = c === 'session-agent' ? 'agents' : 'people'

  const thingHome: 'global' | 'project' = t === 'project-doc' ? 'project' : 'global'
  const thingKindLabel =
    t === 'project-doc'
      ? 'Additive · Home: Project (Read / Edit)'
      : t === 'coding-tools'
        ? 'override: true · Home: Global (Use / Edit)'
        : 'Machine · Home: Global (Read / Use[people, atLeast:editor, here:true] / Work[agents])'

  let blockedAtProject = false
  let overriddenAtProject = false
  let punchedThroughByLock = false
  let hiddenReason = ''

  if (thingHome === 'global') {
    if (quiet || alter) {
      if (locked) {
        punchedThroughByLock = true
      } else if (quiet) {
        blockedAtProject = true
        hiddenReason = 'Project 开启 Quiet Place (showsThings = false)，阻断来自 Global 的继承'
      } else if (t === 'coding-tools') {
        overriddenAtProject = true
      } else {
        blockedAtProject = true
        hiddenReason = 'Project 显式隐藏/禁用了该 Global Thing'
      }
    }
  } else {
    if (alter) {
      if (locked) {
        punchedThroughByLock = true
      } else {
        blockedAtProject = true
        hiddenReason = 'Project 隐藏/停用了该 Additive 文档'
      }
    }
  }

  let roleAtWorkspace: string = 'none'
  let blockedByPrivate = false

  if (c === 'owner') {
    roleAtWorkspace = 'admin'
  } else if (c === 'session-agent') {
    roleAtWorkspace = elevated ? 'admin (Elevation)' : 'editor'
  } else if (c === 'session-editor') {
    if (elevated) {
      roleAtWorkspace = 'admin (Elevation)'
    } else if (effectiveSessionPrivate) {
      roleAtWorkspace = 'none'
      blockedByPrivate = true
    } else {
      roleAtWorkspace = 'editor'
    }
  } else {
    if (elevated) {
      roleAtWorkspace = 'admin (Elevation)'
    } else if (effectiveSessionPrivate) {
      roleAtWorkspace = 'none'
      blockedByPrivate = true
    } else {
      roleAtWorkspace = 'participant'
    }
  }

  let effectiveRoleOnThing = 'denied'
  let grantedTicks: string[] = []
  let txCheckWrite: 'allow' | 'denied' = 'denied'
  let denied = false
  let ruleCCapped = false
  let hereUncapped = false

  if (blockedAtProject || blockedByPrivate) {
    denied = true
    effectiveRoleOnThing = 'denied'
    grantedTicks = []
    txCheckWrite = 'denied'
  } else if (roleAtWorkspace.startsWith('admin')) {
    effectiveRoleOnThing = 'admin'
    if (t === 'project-doc') grantedTicks = ['Read', 'Edit']
    else if (t === 'coding-tools') grantedTicks = ['Read', 'Use', 'Edit']
    else if (audience === 'agents') grantedTicks = ['Work (for: agents)']
    else grantedTicks = ['Read', 'Use (here: true)', 'Edit']
    txCheckWrite = 'allow'
  } else if (roleAtWorkspace === 'editor') {
    ruleCCapped = true
    effectiveRoleOnThing = 'participant (Rule c capped)'
    if (t === 'project-doc') {
      grantedTicks = ['Read']
      txCheckWrite = 'denied'
    } else if (t === 'coding-tools') {
      grantedTicks = ['Read', 'Use']
      txCheckWrite = 'denied'
    } else if (audience === 'agents') {
      grantedTicks = ['Work (for: agents)']
      txCheckWrite = 'denied'
    } else {
      hereUncapped = true
      grantedTicks = ['Read', 'Use (here: true · 按未封顶 through.role=editor 计算)']
      txCheckWrite = 'denied'
    }
  } else {
    effectiveRoleOnThing = 'participant'
    if (t === 'coding-tools') {
      grantedTicks = ['Read', 'Use']
      txCheckWrite = 'denied'
    } else {
      grantedTicks = ['Read']
      txCheckWrite = 'denied'
    }
  }

  const wireGlobalToProject: { text: string; tone: Tone } =
    thingHome === 'project'
      ? { text: '本 Thing 始于 Project（不经过 Global 链路）', tone: 'gray' }
      : punchedThroughByLock
        ? { text: 'Device Policy lock: true 强制穿透 Quiet Place / 覆盖禁用', tone: 'indigo' }
        : blockedAtProject
          ? { text: `在 Project 边界阻断（${quiet ? 'showsThings = false' : 'Project 禁用'}）`, tone: 'rose' }
          : overriddenAtProject
            ? { text: 'override: true 在 Project 替换为 webshop 定制版', tone: 'amber' }
            : { text: 'Global → Project 正常继承', tone: 'teal' }

  const wireProjectToSession: { text: string; tone: Tone } = blockedAtProject
    ? { text: '上游已阻断，Session 侧不可见（返回 opaque denied）', tone: 'rose' }
    : blockedByPrivate
      ? { text: 'Session Private 围栏拦截自上而下继承的外部人类角色', tone: 'rose' }
      : effectiveSessionPrivate && roleAtWorkspace.startsWith('admin')
        ? {
            text: autoMarkedPrivate
              ? 'Agent 在上游获 Elevation Admin，closeOutside() 自动为 Session 挂上 Private 围栏'
              : 'Admin 角色穿透 Session Private 围栏',
            tone: 'violet',
          }
        : effectiveSessionPrivate && c === 'session-agent'
          ? { text: 'Session 自有 Agent 位于围栏内部，不受 Private 拦截', tone: 'teal' }
          : { text: 'Project → Session 正常到达', tone: 'forest' }

  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (denied) {
    invariantTone = 'rose'
    invariant = blockedByPrivate
      ? 'Private 围栏不变量：将 Session 设为私有后，上方继承的人类角色（Editor / Participant）在入口被截停（仅 Admin 与会话自有 Agent 可见）；且 accessHere 对“不存在 / 已隐藏 / 无权限”一律返回完全一致的 denied，杜绝存在性侧信道（Zero Existence Oracle）。'
      : `继承阻断不变量：${hiddenReason}。未配置 Device Policy lock: true 时，下层无法看见该 Thing，API 只返回不可区分的 opaque denied（Zero Existence Oracle）。`
  } else if (punchedThroughByLock) {
    invariantTone = 'amber'
    invariant =
      '设备策略锁不变量（lock: true）：Device Policy 锁定的 Thing 会强行穿透 Quiet Place (showsThings = false)、Project 隐藏及 override: true 覆盖，确保全局安全与合规工具在任何会话都不可被静默摘除。'
  } else if (hereUncapped) {
    invariantTone = 'teal'
    invariant =
      'Rule (c) 与 here: true 精细授权：人类会话/项目 Editor 打开来自 Global 的 Machine 时，Thing 本体角色受 Rule (c) 封顶为 participant（无法 Edit），但 Machine.use 声明了 atLeast: editor, here: true，因此按当前工作区未封顶的 through.role = editor 授予 Use；对比切换为 Participant 时则因未达 atLeast: editor 而只得 Read。'
  } else if (autoMarkedPrivate) {
    invariantTone = 'amber'
    invariant =
      'Agent 提权自动封闭不变量（elevations.ts closeOutside）：为会话自有 Agent 在其 Session 之上的工作区（Project / Global）授予 Elevation Admin 后，系统自动将该 Session 标为 Private，防止外部非 Admin 借由共享会话间接驱动高权 Agent；人类提权不会触发自动 Private。'
  } else if (elevated) {
    invariantTone = 'amber'
    invariant =
      '临时提权不变量（Elevation Admin）：提权瞬间解除 Rule (c) 上限并放开 txCheckWrite 写入；仅当被提权方为 session agent 且作用域在 Session 之上时才自动将 Session 设为 Private。'
  } else if (overriddenAtProject) {
    invariantTone = 'amber'
    invariant =
      'Additive vs override: true：编码工具集声明了 override: true，因此 Project (webshop) 可用项目定制版本覆盖 Global 定义；若为 Additive 类型，则同级叠加而不可原地篡改。'
  } else if (c === 'session-agent') {
    invariantTone = 'teal'
    invariant =
      '会话自有 Agent（audience: agents · Session Editor）位于 Session 边界内不受 Private 阻断；打开上游 Thing 时同样受 Rule (c) 封顶至 participant（txCheckWrite 拒绝写上游 Thing），并在 Machine 上通过 for: "agents" 的 Work tick 运行命令。'
  } else if (ruleCCapped) {
    invariantTone = 'amber'
    invariant =
      'Rule (c) 封顶生效：子工作区的 Editor 打开祖先工作区的普通 Thing 时，有效角色被封顶为 participant（仅 Read/Use，txCheckWrite: denied），无法修改上游定义；切换到 Machine 可观察 here: true 如何按未封顶 through.role 授予 Use。'
  } else if (c === 'participant') {
    invariantTone = 'amber'
    invariant =
      'Participant 角色在当前工作区本身就低于 editor：它既无权写上游 Thing，也无法拿到 Machine 的 Use（要求 atLeast: editor, here: true），因此在 Machine 上仅获只读 Read。'
  } else {
    invariantTone = 'teal'
    invariant =
      '所有者（Owner / Admin）继承全树最高权限：Admin 不受 Session Private 围栏拦截，可读取、使用并写入所有可见 Thing（txCheckWrite: allow）。'
  }

  const answerJson = JSON.stringify(
    {
      workspace: 'session/fix-bug',
      audience,
      thing:
        t === 'project-doc'
          ? 'project/webshop/spec.md'
          : overriddenAtProject
            ? 'project/webshop/coding-tools (override)'
            : `global/${t}`,
      roleAtWorkspace,
      effectiveRoleOnThing,
      grantedTicks,
      txCheckWrite,
      oracleResult: denied ? 'denied' : 'ok',
    },
    null,
    2,
  )

  return {
    thingHome,
    thingKindLabel,
    effectiveSessionPrivate,
    autoMarkedPrivate,
    blockedAtProject,
    overriddenAtProject,
    punchedThroughByLock,
    blockedByPrivate,
    roleAtWorkspace,
    effectiveRoleOnThing,
    grantedTicks,
    txCheckWrite,
    denied,
    wireGlobalToProject,
    wireProjectToSession,
    invariant,
    invariantTone,
    answerJson,
  }
})
</script>

<template>
  <div class="pi-lab roam-access-lab">
    <div class="pi-lab-presets" role="group" aria-label="权限与继承典型场景预设">
      <span class="pi-lab-label">快速体验</span>
      <Button @click="applyPreset('rule-c-machine')">Rule (c) vs here: true</Button>
      <Button @click="applyPreset('private-fence')">Private 围栏阻断访客</Button>
      <Button @click="applyPreset('device-lock')">Device Lock 穿透安静区</Button>
      <Button @click="applyPreset('elevation-lift')">临时提权解除上限</Button>
    </div>

    <div class="pi-lab-controls access-selectors">
      <div class="sel-group">
        <span class="pi-lab-label">调用者身份</span>
        <SegmentedControl
          :value="caller"
          aria-label="选择调用者身份视角"
          @value-change="onCallerChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="owner">所有者 (Owner / Admin)</SegmentedControlItem>
          <SegmentedControlItem value="session-editor">项目编辑者 (Human Editor)</SegmentedControlItem>
          <SegmentedControlItem value="participant">项目访客 (Participant)</SegmentedControlItem>
          <SegmentedControlItem value="session-agent">会话自有 Agent (agents · Editor)</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="sel-group">
        <span class="pi-lab-label">目标 Thing</span>
        <SegmentedControl
          :value="thing"
          aria-label="选择目标 Thing 类型"
          @value-change="onThingChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="project-doc">项目规范文档 (Additive · Read/Edit)</SegmentedControlItem>
          <SegmentedControlItem value="coding-tools">编码工具集 (override: true · Use/Edit)</SegmentedControlItem>
          <SegmentedControlItem value="machine">本机执行环境 (Machine · here: true Use)</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-controls switch-grid">
      <label class="pi-field-inline">
        <Switch
          :checked="sessionPrivate"
          aria-label="将 Session 设为私有 Private"
          @checked-change="(v: boolean) => (sessionPrivate = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>Session 设为私有 (<code>Private</code>)</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="projectQuiet"
          aria-label="关闭 Project 继承设为 Quiet Place"
          @checked-change="(v: boolean) => (projectQuiet = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>Project 关闭继承 (<code>showsThings = false</code>)</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="projectAlterThing"
          aria-label="在 Project 禁用或覆盖该 Thing"
          @checked-change="(v: boolean) => (projectAlterThing = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>Project 禁用或覆盖该 Thing</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="devicePolicyLock"
          aria-label="启用设备策略锁定 Device Policy lock: true"
          @checked-change="(v: boolean) => (devicePolicyLock = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>设备策略锁定 (<code>lock: true</code>)</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="elevationAdmin"
          aria-label="授予临时提权 Elevation Admin"
          @checked-change="(v: boolean) => (elevationAdmin = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>授予临时提权 (<code>Elevation Admin</code>)</span>
      </label>
    </div>

    <section class="pi-lab-card" aria-label="三级工作区继承链路">
      <div class="card-head">
        <h4>三级工作区继承链路（ACCESSHERE · GLOBAL → PROJECT → SESSION）</h4>
        <span class="pi-chip blue">{{ evalResult.thingKindLabel }}</span>
      </div>

      <div class="cascade-row">
        <div class="ws-node" :class="{ 'is-origin': evalResult.thingHome === 'global' }">
          <div class="ws-head">
            <strong>Global</strong>
            <span class="pi-chip" :class="evalResult.thingHome === 'global' ? 'blue' : 'gray'">
              {{ evalResult.thingHome === 'global' ? 'Thing 宿主' : '根空间' }}
            </span>
          </div>
          <p class="ws-desc">
            {{
              devicePolicyLock
                ? 'Device Policy 签发 lock: true 强制策略锁'
                : '默认种子 Thing 与全局 Admin 所有者作用域'
            }}
          </p>
        </div>

        <div class="wire-pill">
          <span class="wire-arrow" aria-hidden="true">→</span>
          <span class="pi-chip" :class="evalResult.wireGlobalToProject.tone">
            {{ evalResult.wireGlobalToProject.text }}
          </span>
        </div>

        <div
          class="ws-node"
          :class="{
            'is-origin': evalResult.thingHome === 'project',
            'is-blocked': evalResult.blockedAtProject,
          }"
        >
          <div class="ws-head">
            <strong>Project (webshop)</strong>
            <span
              class="pi-chip"
              :class="
                evalResult.blockedAtProject
                  ? 'rose'
                  : evalResult.overriddenAtProject
                    ? 'amber'
                    : evalResult.thingHome === 'project'
                      ? 'blue'
                      : 'teal'
              "
            >
              {{
                evalResult.blockedAtProject
                  ? '已阻断'
                  : evalResult.overriddenAtProject
                    ? 'override 覆盖'
                    : projectQuiet
                      ? 'Quiet Place'
                      : '透传'
              }}
            </span>
          </div>
          <p class="ws-desc">
            {{
              caller === 'participant'
                ? 'Participant 访客角色在此工作区挂接'
                : caller === 'session-editor'
                  ? '人类 Editor 角色在此工作区挂接（无 Global 角色）'
                  : '项目成员与本地规范文档作用域'
            }}
          </p>
        </div>

        <div class="wire-pill">
          <span class="wire-arrow" aria-hidden="true">→</span>
          <span class="pi-chip" :class="evalResult.wireProjectToSession.tone">
            {{ evalResult.wireProjectToSession.text }}
          </span>
        </div>

        <div
          class="ws-node"
          :class="{
            'is-blocked': evalResult.denied,
            'is-private': evalResult.effectiveSessionPrivate,
          }"
        >
          <div class="ws-head">
            <strong>Session (fix-bug)</strong>
            <span
              class="pi-chip"
              :class="evalResult.effectiveSessionPrivate ? 'violet' : 'forest'"
            >
              {{ evalResult.effectiveSessionPrivate ? 'Private 围栏' : '常规继承' }}
            </span>
          </div>
          <p class="ws-desc">
            {{
              evalResult.autoMarkedPrivate
                ? '因 Session Agent 在上游获 Elevation Admin，closeOutside() 自动挂起 Private 围栏'
                : caller === 'session-agent'
                  ? '会话自有 Agent (Editor) 运行于此边界内部'
                  : 'accessHere 最终裁决点'
            }}
          </p>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-live="polite">
        <div class="card-head">
          <h4>ACCESSHERE 实时计算结果 (ANSWER)</h4>
          <span class="pi-chip" :class="evalResult.denied ? 'rose' : 'forest'">
            {{ evalResult.denied ? 'denied' : 'allowed' }}
          </span>
        </div>

        <div class="answer-metrics">
          <div class="metric-item">
            <span class="pi-lab-label">roleAtWorkspace</span>
            <span class="pi-chip" :class="evalResult.blockedByPrivate ? 'rose' : 'blue'">
              {{ evalResult.roleAtWorkspace }}
            </span>
          </div>
          <div class="metric-item">
            <span class="pi-lab-label">effectiveRoleOnThing</span>
            <span class="pi-chip" :class="evalResult.denied ? 'rose' : 'teal'">
              {{ evalResult.effectiveRoleOnThing }}
            </span>
          </div>
          <div class="metric-item">
            <span class="pi-lab-label">txCheckWrite</span>
            <span class="pi-chip" :class="evalResult.txCheckWrite === 'allow' ? 'forest' : 'rose'">
              {{ evalResult.txCheckWrite }}
            </span>
          </div>
          <div class="metric-item metric-wide">
            <span class="pi-lab-label">grantedTicks</span>
            <div class="tick-row">
              <span
                v-for="tick in evalResult.grantedTicks"
                :key="tick"
                class="pi-chip"
                :class="tick.includes('here: true') ? 'indigo' : 'green'"
              >
                {{ tick }}
              </span>
              <span v-if="evalResult.grantedTicks.length === 0" class="pi-chip rose">
                无（空集合）
              </span>
            </div>
          </div>
        </div>

        <pre class="pi-code-mini">{{ evalResult.answerJson }}</pre>
      </section>

      <section class="pi-lab-card oracle-card">
        <div class="card-head">
          <h4>ZERO EXISTENCE ORACLE（零存在性预言机）</h4>
          <span class="pi-chip" :class="evalResult.denied ? 'rose' : 'gray'">
            {{ evalResult.denied ? '当前触发统一 denied' : '拒访时激活保护' }}
          </span>
        </div>
        <p class="oracle-copy">
          无论目标 Thing 是<strong>根本不存在（missing）</strong>、在 Project 被<strong>安静区或覆盖隐藏（hidden）</strong>，还是调用者被 <strong>Private 围栏拒之门外（unauthorized）</strong>，Pi Roam 对外只返回完全一致的 <code>denied</code> 错误码与空载荷。
        </p>
        <div class="oracle-matrix">
          <div class="oracle-row">
            <span class="pi-chip gray">missing (ID 不存在)</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
          <div class="oracle-row">
            <span class="pi-chip amber">hidden (Quiet Place / 隐藏)</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
          <div class="oracle-row">
            <span class="pi-chip violet">unauthorized (Private 拦截)</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
        </div>
        <p class="oracle-foot">
          因此无权访客或恶意扩展无法通过探测错误差异来反推私有工作区或隐藏插件的存在。
        </p>
      </section>
    </div>

    <motion.div
      :key="`${caller}-${thing}-${sessionPrivate}-${projectQuiet}-${projectAlterThing}-${devicePolicyLock}-${elevationAdmin}`"
      :initial="{ opacity: 0.72, y: 3 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.16 }"
      class="pi-lab-invariant"
      :class="`tone-${evalResult.invariantTone}`"
      aria-live="polite"
    >
      <strong>权限继承裁决：</strong>{{ evalResult.invariant }}
    </motion.div>
  </div>
</template>

<style scoped>
.access-selectors {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.sel-group {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.switch-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px 14px;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.card-head h4 {
  margin: 0;
}

.cascade-row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ws-node {
  padding: 9px 11px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.ws-node.is-origin {
  border-color: var(--pi-blue-border);
  background: var(--pi-blue-bg);
}

.ws-node.is-private {
  border-color: var(--pi-violet-border);
  background: var(--pi-violet-bg);
}

.ws-node.is-blocked {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.ws-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.ws-head strong {
  font: 600 13px/1.3 var(--vp-font-family-mono);
  color: var(--ui-foreground);
}

.ws-desc {
  margin: 0;
  font-size: 12px;
  line-height: 1.45;
  color: var(--ui-muted-foreground);
}

.wire-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-left: 10px;
  flex-wrap: wrap;
}

.wire-arrow {
  font: 700 14px/1 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
}

.answer-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 8px;
  margin-bottom: 10px;
}

.metric-item {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.metric-wide {
  grid-column: 1 / -1;
}

.tick-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.oracle-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.oracle-copy,
.oracle-foot {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.oracle-foot {
  color: var(--ui-muted-foreground);
}

.oracle-matrix {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  background: var(--ui-surface);
}

.oracle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font: 500 12px/1.3 var(--vp-font-family-mono);
}
</style>
