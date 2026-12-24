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
import { useLocalizedCopy } from '../../lib/i18n'
import {
  ROAM_WORLD_ACCESS_LAB_COPY,
  type CallerId,
  type PresetId,
  type ThingId,
} from './RoamWorldAccessLab.i18n'

type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

const copy = useLocalizedCopy(ROAM_WORLD_ACCESS_LAB_COPY)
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

function applyPreset(name: PresetId) {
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
  const tr = copy.value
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
      ? tr.thingKindLabels.projectDoc
      : t === 'coding-tools'
        ? tr.thingKindLabels.codingTools
        : tr.thingKindLabels.machine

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
        hiddenReason = tr.hiddenReasons.quietPlace
      } else if (t === 'coding-tools') {
        overriddenAtProject = true
      } else {
        blockedAtProject = true
        hiddenReason = tr.hiddenReasons.projectDisabledGlobal
      }
    }
  } else {
    if (alter) {
      if (locked) {
        punchedThroughByLock = true
      } else {
        blockedAtProject = true
        hiddenReason = tr.hiddenReasons.projectDisabledAdditive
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
      grantedTicks = ['Read', tr.hereUncappedTick]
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
      ? { text: tr.wires.globalToProject.startsAtProject, tone: 'gray' }
      : punchedThroughByLock
        ? { text: tr.wires.globalToProject.punchedThrough, tone: 'indigo' }
        : blockedAtProject
          ? { text: tr.wires.globalToProject.blocked(quiet), tone: 'rose' }
          : overriddenAtProject
            ? { text: tr.wires.globalToProject.overridden, tone: 'amber' }
            : { text: tr.wires.globalToProject.normal, tone: 'teal' }

  const wireProjectToSession: { text: string; tone: Tone } = blockedAtProject
    ? { text: tr.wires.projectToSession.upstreamBlocked, tone: 'rose' }
    : blockedByPrivate
      ? { text: tr.wires.projectToSession.privateBlocked, tone: 'rose' }
      : effectiveSessionPrivate && roleAtWorkspace.startsWith('admin')
        ? {
            text: autoMarkedPrivate
              ? tr.wires.projectToSession.autoPrivateAdmin
              : tr.wires.projectToSession.adminThroughPrivate,
            tone: 'violet',
          }
        : effectiveSessionPrivate && c === 'session-agent'
          ? { text: tr.wires.projectToSession.sessionAgentInside, tone: 'teal' }
          : { text: tr.wires.projectToSession.normal, tone: 'forest' }

  let invariant = ''
  let invariantTone: 'teal' | 'amber' | 'rose' = 'teal'

  if (denied) {
    invariantTone = 'rose'
    invariant = blockedByPrivate
      ? tr.invariants.blockedByPrivate
      : tr.invariants.blockedAtProject(hiddenReason)
  } else if (punchedThroughByLock) {
    invariantTone = 'amber'
    invariant = tr.invariants.punchedThroughByLock
  } else if (hereUncapped) {
    invariantTone = 'teal'
    invariant = tr.invariants.hereUncapped
  } else if (autoMarkedPrivate) {
    invariantTone = 'amber'
    invariant = tr.invariants.autoMarkedPrivate
  } else if (elevated) {
    invariantTone = 'amber'
    invariant = tr.invariants.elevated
  } else if (overriddenAtProject) {
    invariantTone = 'amber'
    invariant = tr.invariants.overriddenAtProject
  } else if (c === 'session-agent') {
    invariantTone = 'teal'
    invariant = tr.invariants.sessionAgent
  } else if (ruleCCapped) {
    invariantTone = 'amber'
    invariant = tr.invariants.ruleCCapped
  } else if (c === 'participant') {
    invariantTone = 'amber'
    invariant = tr.invariants.participant
  } else {
    invariantTone = 'teal'
    invariant = tr.invariants.owner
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
    <div class="pi-lab-presets" role="group" :aria-label="copy.presets.groupAria">
      <span class="pi-lab-label">{{ copy.presets.label }}</span>
      <Button @click="applyPreset('rule-c-machine')">{{ copy.presets.ruleCMachine }}</Button>
      <Button @click="applyPreset('private-fence')">{{ copy.presets.privateFence }}</Button>
      <Button @click="applyPreset('device-lock')">{{ copy.presets.deviceLock }}</Button>
      <Button @click="applyPreset('elevation-lift')">{{ copy.presets.elevationLift }}</Button>
    </div>

    <div class="pi-lab-controls access-selectors">
      <div class="sel-group">
        <span class="pi-lab-label">{{ copy.callers.label }}</span>
        <SegmentedControl
          :value="caller"
          :aria-label="copy.callers.aria"
          @value-change="onCallerChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="owner">{{ copy.callers.owner }}</SegmentedControlItem>
          <SegmentedControlItem value="session-editor">{{ copy.callers.sessionEditor }}</SegmentedControlItem>
          <SegmentedControlItem value="participant">{{ copy.callers.participant }}</SegmentedControlItem>
          <SegmentedControlItem value="session-agent">{{ copy.callers.sessionAgent }}</SegmentedControlItem>
        </SegmentedControl>
      </div>

      <div class="sel-group">
        <span class="pi-lab-label">{{ copy.things.label }}</span>
        <SegmentedControl
          :value="thing"
          :aria-label="copy.things.aria"
          @value-change="onThingChange"
        >
          <SegmentedControlIndicator />
          <SegmentedControlItem value="project-doc">{{ copy.things.projectDoc }}</SegmentedControlItem>
          <SegmentedControlItem value="coding-tools">{{ copy.things.codingTools }}</SegmentedControlItem>
          <SegmentedControlItem value="machine">{{ copy.things.machine }}</SegmentedControlItem>
        </SegmentedControl>
      </div>
    </div>

    <div class="pi-lab-controls switch-grid">
      <label class="pi-field-inline">
        <Switch
          :checked="sessionPrivate"
          :aria-label="copy.switches.privateAria"
          @checked-change="(v: boolean) => (sessionPrivate = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.switches.privatePrefix }}<code>Private</code>{{ copy.switches.privateSuffix }}</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="projectQuiet"
          :aria-label="copy.switches.quietAria"
          @checked-change="(v: boolean) => (projectQuiet = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.switches.quietPrefix }}<code>showsThings = false</code>{{ copy.switches.quietSuffix }}</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="projectAlterThing"
          :aria-label="copy.switches.alterAria"
          @checked-change="(v: boolean) => (projectAlterThing = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.switches.alterLabel }}</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="devicePolicyLock"
          :aria-label="copy.switches.lockAria"
          @checked-change="(v: boolean) => (devicePolicyLock = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.switches.lockPrefix }}<code>lock: true</code>{{ copy.switches.lockSuffix }}</span>
      </label>

      <label class="pi-field-inline">
        <Switch
          :checked="elevationAdmin"
          :aria-label="copy.switches.elevationAria"
          @checked-change="(v: boolean) => (elevationAdmin = v)"
        >
          <SwitchThumb />
        </Switch>
        <span>{{ copy.switches.elevationPrefix }}<code>Elevation Admin</code>{{ copy.switches.elevationSuffix }}</span>
      </label>
    </div>

    <section class="pi-lab-card" :aria-label="copy.cascadeAria">
      <div class="card-head">
        <h4>{{ copy.cascadeTitle }}</h4>
        <span class="pi-chip blue">{{ evalResult.thingKindLabel }}</span>
      </div>

      <div class="cascade-row">
        <div class="ws-node" :class="{ 'is-origin': evalResult.thingHome === 'global' }">
          <div class="ws-head">
            <strong>Global</strong>
            <span class="pi-chip" :class="evalResult.thingHome === 'global' ? 'blue' : 'gray'">
              {{ evalResult.thingHome === 'global' ? copy.nodes.thingHome : copy.nodes.rootWorkspace }}
            </span>
          </div>
          <p class="ws-desc">
            {{ devicePolicyLock ? copy.nodes.globalLockedDesc : copy.nodes.globalDefaultDesc }}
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
                  ? copy.nodes.projectBlockedChip
                  : evalResult.overriddenAtProject
                    ? copy.nodes.projectOverrideChip
                    : projectQuiet
                      ? copy.nodes.projectQuietChip
                      : copy.nodes.projectPassChip
              }}
            </span>
          </div>
          <p class="ws-desc">
            {{
              caller === 'participant'
                ? copy.nodes.projectParticipantDesc
                : caller === 'session-editor'
                  ? copy.nodes.projectEditorDesc
                  : copy.nodes.projectDefaultDesc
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
              {{
                evalResult.effectiveSessionPrivate
                  ? copy.nodes.sessionPrivateChip
                  : copy.nodes.sessionNormalChip
              }}
            </span>
          </div>
          <p class="ws-desc">
            {{
              evalResult.autoMarkedPrivate
                ? copy.nodes.sessionAutoPrivateDesc
                : caller === 'session-agent'
                  ? copy.nodes.sessionAgentDesc
                  : copy.nodes.sessionDefaultDesc
            }}
          </p>
        </div>
      </div>
    </section>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card" aria-live="polite">
        <div class="card-head">
          <h4>{{ copy.answerTitle }}</h4>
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
                {{ copy.emptyTicks }}
              </span>
            </div>
          </div>
        </div>

        <pre class="pi-code-mini">{{ evalResult.answerJson }}</pre>
      </section>

      <section class="pi-lab-card oracle-card">
        <div class="card-head">
          <h4>{{ copy.oracle.title }}</h4>
          <span class="pi-chip" :class="evalResult.denied ? 'rose' : 'gray'">
            {{ evalResult.denied ? copy.oracle.activeChip : copy.oracle.standbyChip }}
          </span>
        </div>
        <p class="oracle-copy">
          {{ copy.oracle.copyPrefix }}<strong>{{ copy.oracle.missingStrong }}</strong>{{ copy.oracle.mid1 }}<strong>{{ copy.oracle.hiddenStrong }}</strong>{{ copy.oracle.mid2 }}<strong>{{ copy.oracle.unauthStrong }}</strong>{{ copy.oracle.mid3 }}<code>denied</code>{{ copy.oracle.copySuffix }}
        </p>
        <div class="oracle-matrix">
          <div class="oracle-row">
            <span class="pi-chip gray">{{ copy.oracle.rowMissing }}</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
          <div class="oracle-row">
            <span class="pi-chip amber">{{ copy.oracle.rowHidden }}</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
          <div class="oracle-row">
            <span class="pi-chip violet">{{ copy.oracle.rowUnauthorized }}</span>
            <span aria-hidden="true">→</span>
            <span class="pi-chip rose">denied</span>
          </div>
        </div>
        <p class="oracle-foot">
          {{ copy.oracle.foot }}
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
      <strong>{{ copy.invariantPrefix }}</strong>{{ evalResult.invariant }}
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
