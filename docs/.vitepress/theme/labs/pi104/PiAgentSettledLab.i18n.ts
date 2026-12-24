import type { SiteLocale } from '../../lib/i18n'

export type ScenarioId =
  | 'single'
  | 'retry-529'
  | 'overflow-compact'
  | 'agent-end-followup'
  | 'before-settle'
  | 'retry-abort'

export interface SpanSpec {
  readonly value: string
  readonly label: string
  readonly start: number
  readonly duration: number
  readonly statusText: string
  readonly color: string
  readonly summary: string
}

export interface SessionEventSpec {
  readonly id: string
  readonly spanId: string
  readonly name: string
  readonly payload: string
  readonly detail: string
  readonly badge?: { readonly text: string; readonly tone: 'amber' | 'teal' | 'rose' | 'indigo' | 'plum' }
}

export interface TranscriptRow {
  readonly id: string
  readonly kind: string
  readonly text: string
  readonly tone: 'blue' | 'plum' | 'rose' | 'teal' | 'amber' | 'gray'
  readonly note?: string
}

export interface ScenarioDef {
  readonly id: ScenarioId
  readonly label: string
  readonly totalMs: number
  readonly agentEndCount: number
  readonly invariant: string
  readonly tone: 'teal' | 'amber' | 'rose'
  readonly spans: readonly SpanSpec[]
  readonly events: readonly SessionEventSpec[]
  readonly diskEntries: readonly TranscriptRow[]
  readonly modelProjection: readonly TranscriptRow[]
}

export interface PiAgentSettledLabCopy {
  readonly presetsAria: string
  readonly whatIfLabel: string
  readonly presetRetry529: string
  readonly presetOverflowCompact: string
  readonly presetRetryAbort: string
  readonly presetReset: string
  readonly selectScenarioLabel: string
  readonly stageControlsAria: string
  readonly prevStage: string
  readonly nextStage: string
  readonly waterfallCardAria: string
  readonly waterfallHeading: string
  readonly waterfallAria: string
  readonly colStage: string
  readonly colStatus: string
  readonly colTimelineAria: string
  readonly currentStagePrefix: string
  readonly timelineCardAria: string
  readonly timelineHeading: string
  readonly timelineAria: string
  readonly storageCardAria: string
  readonly storageHeading: string
  readonly storageTabsAria: string
  readonly tabDisk: string
  readonly tabProjection: string
  readonly formatBarLabel: (label: string, start: string, duration: string) => string
  readonly scenarios: Record<ScenarioId, ScenarioDef>
}

export const SCENARIO_ORDER: readonly ScenarioId[] = [
  'single',
  'retry-529',
  'overflow-compact',
  'agent-end-followup',
  'before-settle',
  'retry-abort',
]

interface ScenarioStrings {
  readonly singleSettledBadge: string
  readonly single: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Summary: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Detail: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly diskUser: string
    readonly diskAssistant: string
    readonly projUser: string
    readonly projAssistant: string
  }
  readonly retry529: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Summary: string
    readonly spanRecoverySummary: string
    readonly spanRun2Summary: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Detail: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly ev5Detail: string
    readonly ev5Badge: string
    readonly ev6Detail: string
    readonly ev7Detail: string
    readonly diskUser: string
    readonly diskErrNote: string
    readonly diskEditNote: string
    readonly diskAssistant: string
    readonly projUser: string
    readonly projAssistant: string
    readonly projAssistantNote: string
  }
  readonly overflowCompact: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Label: string
    readonly spanRun1Summary: string
    readonly spanRecoverySummary: string
    readonly spanRun2Summary: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Detail: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly ev5Detail: string
    readonly ev6Detail: string
    readonly diskOldKind: string
    readonly diskOldText: string
    readonly diskErrNote: string
    readonly diskAssistant: string
    readonly projSummary: string
    readonly projUser: string
    readonly projAssistant: string
  }
  readonly agentEndFollowup: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Label: string
    readonly spanRun1Summary: string
    readonly spanRecoveryLabel: string
    readonly spanRecoverySummary: string
    readonly spanRun2Summary: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Payload: string
    readonly ev2Detail: string
    readonly ev2Badge: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly ev5Detail: string
    readonly diskUser1: string
    readonly diskAssistant1: string
    readonly diskFollowUp: string
    readonly diskAssistant2: string
    readonly projUser1: string
    readonly projAssistant1: string
    readonly projFollowUp: string
    readonly projAssistant2: string
  }
  readonly beforeSettle: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Summary: string
    readonly spanRecoverySummary: string
    readonly spanRun2Summary: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Detail: string
    readonly ev2Badge: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly ev5Detail: string
    readonly diskUser: string
    readonly diskAssistant1: string
    readonly diskCustom: string
    readonly diskAssistant2: string
    readonly projUser: string
    readonly projAssistant1: string
    readonly projCustom: string
    readonly projAssistant2: string
  }
  readonly retryAbort: {
    readonly label: string
    readonly invariant: string
    readonly spanRun1Label: string
    readonly spanRun1Summary: string
    readonly spanRecoveryLabel: string
    readonly spanRecoverySummary: string
    readonly spanSettleLabel: string
    readonly spanSettleSummary: string
    readonly ev1Detail: string
    readonly ev2Detail: string
    readonly ev3Detail: string
    readonly ev4Detail: string
    readonly ev5Detail: string
    readonly diskUser: string
    readonly diskErrNote: string
    readonly diskEditNote: string
    readonly projUser: string
    readonly projUserNote: string
  }
}

function buildScenarios(s: ScenarioStrings): Record<ScenarioId, ScenarioDef> {
  return {
    single: {
      id: 'single',
      label: s.single.label,
      totalMs: 900,
      agentEndCount: 1,
      invariant: s.single.invariant,
      tone: 'teal',
      spans: [
        {
          value: 'run-1',
          label: 'Run 1 · agent.prompt()',
          start: 0,
          duration: 780,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.single.spanRun1Summary,
        },
        {
          value: 'settle',
          label: 'finally · agent_settled',
          start: 790,
          duration: 80,
          statusText: 'settled',
          color: 'var(--pi-teal-border)',
          summary: s.single.spanSettleSummary,
        },
      ],
      events: [
        { id: 's-1', spanId: 'run-1', name: 'agent_start', payload: 'Run 1', detail: s.single.ev1Detail },
        { id: 's-2', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="stop"', detail: s.single.ev2Detail },
        {
          id: 's-3',
          spanId: 'run-1',
          name: 'agent_end',
          payload: 'willRetry: false',
          detail: s.single.ev3Detail,
          badge: { text: 'willRetry: false', tone: 'indigo' },
        },
        {
          id: 's-4',
          spanId: 'settle',
          name: 'agent_settled',
          payload: '—',
          detail: s.single.ev4Detail,
          badge: { text: s.singleSettledBadge, tone: 'teal' },
        },
      ],
      diskEntries: [
        { id: 'd-u1', kind: 'message(user)', text: s.single.diskUser, tone: 'blue' },
        { id: 'd-a1', kind: 'message(assistant)', text: s.single.diskAssistant, tone: 'plum' },
      ],
      modelProjection: [
        { id: 'm-u1', kind: 'user', text: s.single.projUser, tone: 'blue' },
        { id: 'm-a1', kind: 'assistant', text: s.single.projAssistant, tone: 'plum' },
      ],
    },
    'retry-529': {
      id: 'retry-529',
      label: s.retry529.label,
      totalMs: 3600,
      agentEndCount: 2,
      invariant: s.retry529.invariant,
      tone: 'amber',
      spans: [
        {
          value: 'run-1',
          label: 'Run 1 · agent.prompt()',
          start: 0,
          duration: 520,
          statusText: '529 err',
          color: 'var(--pi-rose-border)',
          summary: s.retry529.spanRun1Summary,
        },
        {
          value: 'recovery',
          label: 'Recovery · _prepareRetry',
          start: 540,
          duration: 2000,
          statusText: '2000ms',
          color: 'var(--pi-amber-border)',
          summary: s.retry529.spanRecoverySummary,
        },
        {
          value: 'run-2',
          label: 'Run 2 · agent.continue()',
          start: 2560,
          duration: 860,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.retry529.spanRun2Summary,
        },
        {
          value: 'settle',
          label: 'finally · agent_settled',
          start: 3440,
          duration: 120,
          statusText: 'settled',
          color: 'var(--pi-teal-border)',
          summary: s.retry529.spanSettleSummary,
        },
      ],
      events: [
        { id: 'r-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="error" (529)', detail: s.retry529.ev1Detail, badge: { text: '529 Overloaded', tone: 'rose' } },
        { id: 'r-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: s.retry529.ev2Detail, badge: { text: 'willRetry: true', tone: 'amber' } },
        { id: 'r-3', spanId: 'recovery', name: 'auto_retry_start', payload: 'attempt: 1, maxAttempts: 3, delayMs: 2000', detail: s.retry529.ev3Detail },
        { id: 'r-4', spanId: 'recovery', name: 'entry_appended', payload: 'context_edit { targetId: a1, replacement: null }', detail: s.retry529.ev4Detail, badge: { text: 'context_edit(null)', tone: 'teal' } },
        { id: 'r-5', spanId: 'run-2', name: 'auto_retry_end', payload: 'success: true, attempt: 1', detail: s.retry529.ev5Detail, badge: { text: s.retry529.ev5Badge, tone: 'plum' } },
        { id: 'r-6', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: s.retry529.ev6Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'r-7', spanId: 'settle', name: 'agent_settled', payload: '—', detail: s.retry529.ev7Detail, badge: { text: s.singleSettledBadge, tone: 'teal' } },
      ],
      diskEntries: [
        { id: 'd-1', kind: 'message(user)', text: s.retry529.diskUser, tone: 'blue' },
        { id: 'd-2', kind: 'message(assistant · id=a1)', text: 'stopReason="error" · HTTP 529 Overloaded', tone: 'rose', note: s.retry529.diskErrNote },
        { id: 'd-3', kind: 'context_edit', text: 'targetId: "a1", replacement: null', tone: 'teal', note: s.retry529.diskEditNote },
        { id: 'd-4', kind: 'message(assistant · id=a2)', text: s.retry529.diskAssistant, tone: 'plum' },
      ],
      modelProjection: [
        { id: 'm-1', kind: 'user', text: s.retry529.projUser, tone: 'blue' },
        { id: 'm-2', kind: 'assistant (a2)', text: s.retry529.projAssistant, tone: 'plum', note: s.retry529.projAssistantNote },
      ],
    },
    'overflow-compact': {
      id: 'overflow-compact',
      label: s.overflowCompact.label,
      totalMs: 2800,
      agentEndCount: 2,
      invariant: s.overflowCompact.invariant,
      tone: 'amber',
      spans: [
        {
          value: 'run-1',
          label: s.overflowCompact.spanRun1Label,
          start: 0,
          duration: 420,
          statusText: 'overflow',
          color: 'var(--pi-rose-border)',
          summary: s.overflowCompact.spanRun1Summary,
        },
        {
          value: 'recovery',
          label: 'Recovery · _checkCompaction',
          start: 440,
          duration: 1320,
          statusText: 'compact',
          color: 'var(--pi-teal-border)',
          summary: s.overflowCompact.spanRecoverySummary,
        },
        {
          value: 'run-2',
          label: 'Run 2 · agent.continue()',
          start: 1780,
          duration: 860,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.overflowCompact.spanRun2Summary,
        },
        {
          value: 'settle',
          label: 'finally · agent_settled',
          start: 2660,
          duration: 110,
          statusText: 'settled',
          color: 'var(--pi-teal-border)',
          summary: s.overflowCompact.spanSettleSummary,
        },
      ],
      events: [
        { id: 'c-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · context_length_exceeded', detail: s.overflowCompact.ev1Detail, badge: { text: 'overflow', tone: 'rose' } },
        { id: 'c-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: s.overflowCompact.ev2Detail, badge: { text: 'willRetry: true', tone: 'amber' } },
        { id: 'c-3', spanId: 'recovery', name: 'compaction_start', payload: 'reason: "overflow"', detail: s.overflowCompact.ev3Detail },
        { id: 'c-4', spanId: 'recovery', name: 'compaction_end', payload: 'reason: "overflow", willRetry: true', detail: s.overflowCompact.ev4Detail, badge: { text: 'willRetry: true', tone: 'teal' } },
        { id: 'c-5', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: s.overflowCompact.ev5Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'c-6', spanId: 'settle', name: 'agent_settled', payload: '—', detail: s.overflowCompact.ev6Detail, badge: { text: s.singleSettledBadge, tone: 'teal' } },
      ],
      diskEntries: [
        { id: 'cd-1', kind: s.overflowCompact.diskOldKind, text: s.overflowCompact.diskOldText, tone: 'gray' },
        { id: 'cd-2', kind: 'message(assistant · id=ov1)', text: 'stopReason="error" · context_length_exceeded', tone: 'rose', note: s.overflowCompact.diskErrNote },
        { id: 'cd-3', kind: 'compaction + context_edit', text: 'summary + firstKeptEntryId + omit(ov1)', tone: 'teal' },
        { id: 'cd-4', kind: 'message(assistant · id=a2)', text: s.overflowCompact.diskAssistant, tone: 'plum' },
      ],
      modelProjection: [
        { id: 'cm-1', kind: 'compactionSummary', text: s.overflowCompact.projSummary, tone: 'teal' },
        { id: 'cm-2', kind: 'user (kept verbatim)', text: s.overflowCompact.projUser, tone: 'blue' },
        { id: 'cm-3', kind: 'assistant (a2)', text: s.overflowCompact.projAssistant, tone: 'plum' },
      ],
    },
    'agent-end-followup': {
      id: 'agent-end-followup',
      label: s.agentEndFollowup.label,
      totalMs: 2100,
      agentEndCount: 2,
      invariant: s.agentEndFollowup.invariant,
      tone: 'amber',
      spans: [
        {
          value: 'run-1',
          label: s.agentEndFollowup.spanRun1Label,
          start: 0,
          duration: 760,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.agentEndFollowup.spanRun1Summary,
        },
        {
          value: 'recovery',
          label: s.agentEndFollowup.spanRecoveryLabel,
          start: 780,
          duration: 240,
          statusText: 'queued',
          color: 'var(--pi-amber-border)',
          summary: s.agentEndFollowup.spanRecoverySummary,
        },
        {
          value: 'run-2',
          label: 'Run 2 · agent.continue()',
          start: 1040,
          duration: 900,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.agentEndFollowup.spanRun2Summary,
        },
        {
          value: 'settle',
          label: 'finally · agent_settled',
          start: 1960,
          duration: 110,
          statusText: 'settled',
          color: 'var(--pi-teal-border)',
          summary: s.agentEndFollowup.spanSettleSummary,
        },
      ],
      events: [
        { id: 'f-1', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: false', detail: s.agentEndFollowup.ev1Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'f-2', spanId: 'recovery', name: 'queue_update', payload: s.agentEndFollowup.ev2Payload, detail: s.agentEndFollowup.ev2Detail, badge: { text: s.agentEndFollowup.ev2Badge, tone: 'amber' } },
        { id: 'f-3', spanId: 'run-2', name: 'agent_start', payload: 'Run 2 (agent.continue)', detail: s.agentEndFollowup.ev3Detail },
        { id: 'f-4', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: s.agentEndFollowup.ev4Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'f-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: s.agentEndFollowup.ev5Detail, badge: { text: s.singleSettledBadge, tone: 'teal' } },
      ],
      diskEntries: [
        { id: 'fd-1', kind: 'message(user)', text: s.agentEndFollowup.diskUser1, tone: 'blue' },
        { id: 'fd-2', kind: 'message(assistant)', text: s.agentEndFollowup.diskAssistant1, tone: 'plum' },
        { id: 'fd-3', kind: 'message(user · followUp)', text: s.agentEndFollowup.diskFollowUp, tone: 'amber' },
        { id: 'fd-4', kind: 'message(assistant)', text: s.agentEndFollowup.diskAssistant2, tone: 'plum' },
      ],
      modelProjection: [
        { id: 'fm-1', kind: 'user', text: s.agentEndFollowup.projUser1, tone: 'blue' },
        { id: 'fm-2', kind: 'assistant', text: s.agentEndFollowup.projAssistant1, tone: 'plum' },
        { id: 'fm-3', kind: 'user', text: s.agentEndFollowup.projFollowUp, tone: 'amber' },
        { id: 'fm-4', kind: 'assistant', text: s.agentEndFollowup.projAssistant2, tone: 'plum' },
      ],
    },
    'before-settle': {
      id: 'before-settle',
      label: s.beforeSettle.label,
      totalMs: 2250,
      agentEndCount: 2,
      invariant: s.beforeSettle.invariant,
      tone: 'teal',
      spans: [
        {
          value: 'run-1',
          label: 'Run 1 · agent.prompt()',
          start: 0,
          duration: 740,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.beforeSettle.spanRun1Summary,
        },
        {
          value: 'recovery',
          label: 'Boundary · agent_before_settle',
          start: 760,
          duration: 420,
          statusText: 'continue',
          color: 'var(--pi-indigo-border)',
          summary: s.beforeSettle.spanRecoverySummary,
        },
        {
          value: 'run-2',
          label: 'Run 2 · agent.continue()',
          start: 1200,
          duration: 880,
          statusText: 'stop',
          color: 'var(--pi-plum-border)',
          summary: s.beforeSettle.spanRun2Summary,
        },
        {
          value: 'settle',
          label: 'finally · agent_settled',
          start: 2100,
          duration: 120,
          statusText: 'settled',
          color: 'var(--pi-teal-border)',
          summary: s.beforeSettle.spanSettleSummary,
        },
      ],
      events: [
        { id: 'b-1', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: false', detail: s.beforeSettle.ev1Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'b-2', spanId: 'recovery', name: 'entry_appended', payload: 'custom_message (agent_before_settle)', detail: s.beforeSettle.ev2Detail, badge: { text: s.beforeSettle.ev2Badge, tone: 'indigo' } },
        { id: 'b-3', spanId: 'run-2', name: 'agent_start', payload: 'Run 2 (agent.continue)', detail: s.beforeSettle.ev3Detail },
        { id: 'b-4', spanId: 'run-2', name: 'agent_end', payload: 'willRetry: false', detail: s.beforeSettle.ev4Detail, badge: { text: 'willRetry: false', tone: 'indigo' } },
        { id: 'b-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: s.beforeSettle.ev5Detail, badge: { text: s.singleSettledBadge, tone: 'teal' } },
      ],
      diskEntries: [
        { id: 'bd-1', kind: 'message(user)', text: s.beforeSettle.diskUser, tone: 'blue' },
        { id: 'bd-2', kind: 'message(assistant)', text: s.beforeSettle.diskAssistant1, tone: 'plum' },
        { id: 'bd-3', kind: 'custom_message (before_settle)', text: s.beforeSettle.diskCustom, tone: 'amber' },
        { id: 'bd-4', kind: 'message(assistant)', text: s.beforeSettle.diskAssistant2, tone: 'plum' },
      ],
      modelProjection: [
        { id: 'bm-1', kind: 'user', text: s.beforeSettle.projUser, tone: 'blue' },
        { id: 'bm-2', kind: 'assistant', text: s.beforeSettle.projAssistant1, tone: 'plum' },
        { id: 'bm-3', kind: 'user (projected custom)', text: s.beforeSettle.projCustom, tone: 'amber' },
        { id: 'bm-4', kind: 'assistant', text: s.beforeSettle.projAssistant2, tone: 'plum' },
      ],
    },
    'retry-abort': {
      id: 'retry-abort',
      label: s.retryAbort.label,
      totalMs: 1650,
      agentEndCount: 1,
      invariant: s.retryAbort.invariant,
      tone: 'rose',
      spans: [
        {
          value: 'run-1',
          label: s.retryAbort.spanRun1Label,
          start: 0,
          duration: 480,
          statusText: '529 err',
          color: 'var(--pi-rose-border)',
          summary: s.retryAbort.spanRun1Summary,
        },
        {
          value: 'recovery',
          label: s.retryAbort.spanRecoveryLabel,
          start: 500,
          duration: 920,
          statusText: 'aborted',
          color: 'var(--pi-amber-border)',
          summary: s.retryAbort.spanRecoverySummary,
        },
        {
          value: 'settle',
          label: s.retryAbort.spanSettleLabel,
          start: 1440,
          duration: 180,
          statusText: 'cancelled',
          color: 'var(--pi-rose-border)',
          summary: s.retryAbort.spanSettleSummary,
        },
      ],
      events: [
        { id: 'a-1', spanId: 'run-1', name: 'message_end', payload: 'assistant · stopReason="error" (529)', detail: s.retryAbort.ev1Detail, badge: { text: '529 Overloaded', tone: 'rose' } },
        { id: 'a-2', spanId: 'run-1', name: 'agent_end', payload: 'willRetry: true', detail: s.retryAbort.ev2Detail, badge: { text: 'willRetry: true', tone: 'amber' } },
        { id: 'a-3', spanId: 'recovery', name: 'auto_retry_start', payload: 'attempt: 1, delayMs: 2000', detail: s.retryAbort.ev3Detail },
        { id: 'a-4', spanId: 'settle', name: 'auto_retry_end', payload: 'success: false, finalError: "Retry cancelled"', detail: s.retryAbort.ev4Detail, badge: { text: 'Retry cancelled', tone: 'rose' } },
        { id: 'a-5', spanId: 'settle', name: 'agent_settled', payload: '—', detail: s.retryAbort.ev5Detail, badge: { text: s.singleSettledBadge, tone: 'teal' } },
      ],
      diskEntries: [
        { id: 'ad-1', kind: 'message(user)', text: s.retryAbort.diskUser, tone: 'blue' },
        { id: 'ad-2', kind: 'message(assistant · id=a1)', text: 'stopReason="error" · HTTP 529 Overloaded', tone: 'rose', note: s.retryAbort.diskErrNote },
        { id: 'ad-3', kind: 'context_edit', text: 'targetId: "a1", replacement: null', tone: 'teal', note: s.retryAbort.diskEditNote },
      ],
      modelProjection: [
        { id: 'am-1', kind: 'user', text: s.retryAbort.projUser, tone: 'blue', note: s.retryAbort.projUserNote },
      ],
    },
  }
}

export const PI_AGENT_SETTLED_COPY: Record<SiteLocale, PiAgentSettledLabCopy> = {
  en: {
    presetsAria: 'Lifecycle quick scenarios',
    whatIfLabel: 'What if…?',
    presetRetry529: '529 auto-retry',
    presetOverflowCompact: 'Overflow triggers compaction retry',
    presetRetryAbort: 'User aborts during backoff',
    presetReset: 'Reset to Fig. 3.8',
    selectScenarioLabel: 'Select run scenario',
    stageControlsAria: 'Stage step controls',
    prevStage: 'Previous stage',
    nextStage: 'Next stage',
    waterfallCardAria: 'Multi-run execution waterfall',
    waterfallHeading: '_runAgentPrompt execution spans (click any stage to sync timeline below)',
    waterfallAria: '_runAgentPrompt run and recovery stages waterfall',
    colStage: 'Stage',
    colStatus: 'Status',
    colTimelineAria: 'Timeline',
    currentStagePrefix: 'Current stage: ',
    timelineCardAria: 'AgentSessionEvent synchronous event timeline',
    timelineHeading: 'AgentSessionEvent emission order',
    timelineAria: 'AgentSessionEvent synchronous event timeline',
    storageCardAria: 'Disk persistence vs. model projection comparison',
    storageHeading: 'Disk JSONL vs. Model Projection',
    storageTabsAria: 'Switch between disk JSONL and model projection views',
    tabDisk: 'Disk JSONL (keeps failed runs)',
    tabProjection: 'Model projection (after context_edit)',
    formatBarLabel: (label, start, duration) => `${label}, starts at ${start}, duration ${duration}`,
    scenarios: buildScenarios({
      singleSettledBadge: 'Single agent_settled',
      single: {
        label: 'Normal single run',
        invariant: 'With no retries, compaction, or extension injections, one prompt() executes runLoop once: one agent_end(willRetry=false), immediately followed by one agent_settled.',
        spanRun1Summary: 'A single model request returns stopReason="stop"; both _handlePostAgentRun() and _runBeforeSettleBoundary() return false.',
        spanSettleSummary: 'The finally block flushes buffered bash/custom messages and emits the single agent_settled to listeners.',
        ev1Detail: 'Underlying agent.prompt(messages) starts the first run.',
        ev2Detail: 'Assistant finishes normally and appends the reply to the session JSONL.',
        ev3Detail: 'No follow-up retry for this run; the driver sees empty queues and no continuation from before_settle.',
        ev4Detail: 'All automated work for prompt() is complete; clients can safely treat the session as idle.',
        diskUser: 'Summarize the tree structure of session-manager.ts',
        diskAssistant: 'stopReason="stop" · Normal response',
        projUser: 'Summarize the tree structure of session-manager.ts',
        projAssistant: 'Normal response (matches disk entry for entry)',
      },
      retry529: {
        label: '529 auto-retry succeeds',
        invariant: 'Fig. 3.8 golden path: one prompt() triggers 2 runs, 2 agent_end events (first with willRetry=true), and 1 agent_settled; auto_retry_end fires before Run 2 agent_end (:1163).',
        spanRun1Summary: 'Provider returns 529 Overloaded with stopReason="error"; isRetryableAssistantError marks it retryable and agent_end carries willRetry=true.',
        spanRecoverySummary: '_prepareRetry emits auto_retry_start, appends context_edit(replacement: null) to omit the failed attempt, then awaits a 2000ms abortable backoff.',
        spanRun2Summary: 'Rebuilds clean context from projection and retries successfully; assistant message_end fires auto_retry_end(success=true) first, then agent_end(willRetry=false).',
        spanSettleSummary: 'Driver exits the loop into finally and emits the sole agent_settled for the entire prompt().',
        ev1Detail: 'Failed message is still persisted to JSONL (disk never erases history).',
        ev2Detail: 'Tells clients: Run 1 ended, but an auto-retry is pending—do not treat the session as idle!',
        ev3Detail: '_prepareRetry (:3747) schedules exponential backoff attempt 1 (2s → 4s → 8s).',
        ev4Detail: '_omitRecoveryAttempt uses context_edit(null) to hide the failed 529 attempt from the model projection.',
        ev5Detail: 'Triggered by Run 2 assistant message_end (:1163), so it precedes Run 2 agent_end!',
        ev5Badge: 'Before agent_end',
        ev6Detail: 'Run 2 finishes cleanly with no further automatic retries.',
        ev7Detail: 'The entire session.prompt() converges and emits agent_settled strictly once.',
        diskUser: 'Explain Pi retry backoff policy',
        diskErrNote: 'Failed attempt stays intact in disk JSONL!',
        diskEditNote: '_omitRecoveryAttempt appends an override entry',
        diskAssistant: 'stopReason="stop" · Full retry response',
        projUser: 'Explain Pi retry backoff policy',
        projAssistant: 'Full retry response (a1 hidden by context_edit(null))',
        projAssistantNote: 'Model never sees the failed 529 message',
      },
      overflowCompact: {
        label: 'Context overflow → compaction retry',
        invariant: 'Context overflow bypasses normal auto-retry; step 2 of _handlePostAgentRun triggers _checkCompaction and calls agent.continue(), still emitting only 1 agent_settled.',
        spanRun1Label: 'Run 1 · Overflow error',
        spanRun1Summary: 'Model returns prompt_too_long; isRetryableAssistantError excludes overflow and hands it to compaction.',
        spanRecoverySummary: 'Emits compaction_start(overflow), summarizes older history into a compaction entry + omits the overflow error, then emits compaction_end(willRetry=true).',
        spanRun2Summary: 'Resends the request with the compaction summary + kept tail and succeeds with stop.',
        spanSettleSummary: 'Overflow recovery loop completes and emits the single agent_settled.',
        ev1Detail: 'Overflow error message is appended to JSONL as usual.',
        ev2Detail: 'Even without auto_retry, compaction will continue with another attempt, so Run 1 has not settled.',
        ev3Detail: '_checkCompaction begins summarizing older history entries.',
        ev4Detail: 'Appends the compaction entry and masks the overflow error via context_edit(null).',
        ev5Detail: 'Post-compaction Run 2 finishes normally.',
        ev6Detail: 'Full lifecycle completes with a single agent_settled.',
        diskOldKind: 'message(user · older turns)',
        diskOldText: '40 earlier long-context messages…',
        diskErrNote: 'Disk preserves all raw messages and the overflow error',
        diskAssistant: 'stopReason="stop" · Succeeded after compaction',
        projSummary: 'Compacted summary of the 40 earlier messages',
        projUser: 'Current user prompt',
        projAssistant: 'Succeeded after compaction (overflow error ov1 omitted)',
      },
      agentEndFollowup: {
        label: 'agent_end listener queues follow-up',
        invariant: 'Step 3 of _handlePostAgentRun catches the case where runLoop drained both queues, yet an agent_end listener enqueued a new message: the driver calls agent.continue() and defers agent_settled.',
        spanRun1Label: 'Run 1 · Normal end',
        spanRun1Summary: 'runLoop drains queues and emits agent_end(willRetry=false); an extension listener calls session.followUp() inside its agent_end callback!',
        spanRecoveryLabel: 'PostRun · New queue item detected',
        spanRecoverySummary: 'Step 3 of _handlePostAgentRun detects a non-empty queue, returns true, and drives an extra agent.continue().',
        spanRun2Summary: 'Consumes the listener-injected follow-up message, produces a supplemental reply, and emits a second agent_end.',
        spanSettleSummary: 'Queues are fully drained with no further continuation requests; emits the single agent_settled.',
        ev1Detail: 'Run 1 itself has no retry, but an extension enqueued a follow-up while agent_end listeners ran.',
        ev2Payload: 'followUp: ["Also verify type declarations"]',
        ev2Detail: 'Listener appends a message to the session queue, caught by step 3 of _handlePostAgentRun.',
        ev2Badge: 'Queue continuation',
        ev3Detail: 'Driver automatically starts a second underlying run; clients have not received agent_settled yet.',
        ev4Detail: 'Run 2 finishes the supplemental task.',
        ev5Detail: 'Only after both underlying runs complete is the single agent_settled emitted.',
        diskUser1: 'Update the exported function signature',
        diskAssistant1: 'Run 1 completed the update',
        diskFollowUp: 'Also verify type declarations (queued in agent_end listener)',
        diskAssistant2: 'Run 2 verified type declarations',
        projUser1: 'Update the exported function signature',
        projAssistant1: 'Run 1 completed the update',
        projFollowUp: 'Also verify type declarations',
        projAssistant2: 'Run 2 verified type declarations',
      },
      beforeSettle: {
        label: 'agent_before_settle requests continuation',
        invariant: 'Even when _handlePostAgentRun returns false, _runBeforeSettleBoundary (:1879) lets extensions append entries and request continuation, provided projected context has runnable messages.',
        spanRun1Summary: 'Run 1 finishes normally with no retry, no compaction, and empty queues.',
        spanRecoverySummary: 'An extension appends a verification message at the agent_before_settle boundary and requests continuation; the driver verifies runnable projected context before proceeding.',
        spanRun2Summary: 'Runs the boundary-injected turn and produces the final answer.',
        spanSettleSummary: 'After Run 2 the boundary no longer requests continuation; emits the single agent_settled.',
        ev1Detail: 'Run 1 ends; all three checks in _handlePostAgentRun return false.',
        ev2Detail: 'At the final pre-settle gate, the extension appends a runnable entry and requests continuation (omitting a valid message throws without runnable model context).',
        ev2Badge: 'Pre-settle continuation',
        ev3Detail: 'Driver enters the next turn to continue execution.',
        ev4Detail: 'Run 2 finishes and the boundary now allows settlement.',
        ev5Detail: 'Pre-settle boundary passes and emits the single agent_settled.',
        diskUser: 'Draft the release notes',
        diskAssistant1: 'Run 1 generated the initial draft',
        diskCustom: 'Compliance extension: add a breaking-changes section',
        diskAssistant2: 'Run 2 added breaking changes and finalized the notes',
        projUser: 'Draft the release notes',
        projAssistant1: 'Run 1 generated the initial draft',
        projCustom: 'Compliance extension: add a breaking-changes section',
        projAssistant2: 'Run 2 added breaking changes and finalized the notes',
      },
      retryAbort: {
        label: 'User aborts mid-retry',
        invariant: 'Aborting during backoff breaks out of the _runAgentPrompt while loop straight into finally: _finishCancelledRetry (:3739) emits finalError="Retry cancelled", still followed by the single agent_settled.',
        spanRun1Label: 'Run 1 · 529 failure',
        spanRun1Summary: 'Run 1 hits a retryable 529 error and emits agent_end(willRetry=true).',
        spanRecoveryLabel: 'Recovery · Wait aborted',
        spanRecoverySummary: 'At ~920ms into the 2000ms backoff wait, the user triggers abort; _agentRunAbortRequested becomes true and Run 2 never starts.',
        spanSettleLabel: 'finally · Cancel retry + settle',
        spanSettleSummary: 'finally calls _finishCancelledRetry() to emit auto_retry_end(success=false, finalError="Retry cancelled"), then emits agent_settled.',
        ev1Detail: 'Failed message is still recorded in JSONL.',
        ev2Detail: 'At this point the runtime was preparing to retry.',
        ev3Detail: 'Writes context_edit(null) and enters the abortable backoff timer; the user cancels mid-wait.',
        ev4Detail: '_finishCancelledRetry (:3739) in finally explicitly closes out the retry sequence.',
        ev5Detail: 'Even when aborted during retry wait, finally still guarantees the single agent_settled!',
        diskUser: 'Analyze slow query logs',
        diskErrNote: 'Disk faithfully retains the failed attempt',
        diskEditNote: '_prepareRetry already appended the omit entry',
        projUser: 'Analyze slow query logs',
        projUserNote: 'On the next turn, the cancelled 529 attempt is invisible to the model',
      },
    }),
  },
  'zh-CN': {
    presetsAria: '生命周期快捷情景',
    whatIfLabel: '如果……会怎样？',
    presetRetry529: '遇到 529 自动重试',
    presetOverflowCompact: '溢出触发压缩重试',
    presetRetryAbort: '退避等待中途用户中止',
    presetReset: '重置至图 3.8',
    selectScenarioLabel: '选择运行场景',
    stageControlsAria: '阶段步进控制',
    prevStage: '上一阶段',
    nextStage: '下一阶段',
    waterfallCardAria: '多轮执行瀑布图',
    waterfallHeading: '_runAgentPrompt 执行跨度（点击任意阶段联动下方事件轴）',
    waterfallAria: '_runAgentPrompt 运行与恢复阶段瀑布图',
    colStage: '阶段',
    colStatus: '状态',
    colTimelineAria: '时间轴',
    currentStagePrefix: '当前阶段：',
    timelineCardAria: 'AgentSessionEvent 同步事件时间轴',
    timelineHeading: 'AgentSessionEvent 发射顺序',
    timelineAria: 'AgentSessionEvent 同步事件时间轴',
    storageCardAria: '磁盘持久化与模型投影对比',
    storageHeading: '磁盘 JSONL vs 模型投影',
    storageTabsAria: '切换磁盘 JSONL 与模型投影视图',
    tabDisk: '磁盘 JSONL（保留失败轮）',
    tabProjection: '模型投影（context_edit 后）',
    formatBarLabel: (label, start, duration) => `${label}，起始 ${start}，持续 ${duration}`,
    scenarios: buildScenarios({
      singleSettledBadge: '唯一 agent_settled',
      single: {
        label: '正常单轮',
        invariant: '无重试、无压缩、无扩展追加时，一次 prompt() 仅跑 1 次 runLoop：1 个 agent_end(willRetry=false)，紧跟 1 个 agent_settled。',
        spanRun1Summary: '单次模型请求返回 stopReason="stop"，_handlePostAgentRun() 与 _runBeforeSettleBoundary() 均返回 false。',
        spanSettleSummary: 'finally 块刷新暂存 bash/custom 消息并向监听方发出唯一的 agent_settled。',
        ev1Detail: '底层 agent.prompt(messages) 启动第一轮。',
        ev2Detail: '助手正常完成回复并追加写入会话 JSONL。',
        ev3Detail: '本次运行无后续自动重试，驱动器检查队列与 before_settle 均无续跑请求。',
        ev4Detail: 'prompt() 所有自动工作彻底结束，客户端可安全视为空闲。',
        diskUser: '总结 session-manager.ts 的树结构',
        diskAssistant: 'stopReason="stop" · 正常回答',
        projUser: '总结 session-manager.ts 的树结构',
        projAssistant: '正常回答（与磁盘逐条一致）',
      },
      retry529: {
        label: '529 自动重试成功',
        invariant: '图 3.8 黄金路径：1 次 prompt() 触发 2 次运行、2 个 agent_end（首次 willRetry=true）和 1 个 agent_settled；auto_retry_end 早于 Run 2 的 agent_end (:1163)。',
        spanRun1Summary: '提供商返回 529 Overloaded，stopReason="error"，isRetryableAssistantError 判定可重试，agent_end 携带 willRetry=true。',
        spanRecoverySummary: '_prepareRetry 发出 auto_retry_start，追加 context_edit(replacement: null) 隐藏失败尝试，再执行 2000ms 可中止退避等待。',
        spanRun2Summary: '从投影重建干净上下文后重试成功；assistant message_end 先触发 auto_retry_end(success=true)，随后发出 agent_end(willRetry=false)。',
        spanSettleSummary: '驱动循环退出进入 finally，发出整次 prompt() 唯一的 agent_settled。',
        ev1Detail: '失败消息落盘写入 JSONL（磁盘绝不抹除历史）。',
        ev2Detail: '告知客户端：Run 1 结束了，但后方还有自动重试，切勿当作空闲！',
        ev3Detail: '_prepareRetry (:3747) 安排第 1 次指数退避（2s → 4s → 8s）。',
        ev4Detail: '_omitRecoveryAttempt 通过 context_edit(null) 将 529 失败尝试从模型投影中隐藏。',
        ev5Detail: '由 Run 2 助手消息的 message_end (:1163) 触发，因此早于 Run 2 的 agent_end！',
        ev5Badge: '早于 agent_end',
        ev6Detail: 'Run 2 正常结束，无更多自动重试。',
        ev7Detail: '整次 session.prompt() 最终收敛，全过程只发一次。',
        diskUser: '解释 Pi 的重试退避策略',
        diskErrNote: '失败尝试完整保留在磁盘 JSONL！',
        diskEditNote: '_omitRecoveryAttempt 追加覆盖条目',
        diskAssistant: 'stopReason="stop" · 完整重试回答',
        projUser: '解释 Pi 的重试退避策略',
        projAssistant: '完整重试回答（a1 已被 context_edit(null) 隐藏）',
        projAssistantNote: '模型从未看见 529 失败消息',
      },
      overflowCompact: {
        label: '上下文溢出 → 压缩重试',
        invariant: '上下文溢出不走普通自动重试，而是由 _handlePostAgentRun 步骤 2 触发 _checkCompaction 压缩后调用 agent.continue()，最终仍只发 1 个 agent_settled。',
        spanRun1Label: 'Run 1 · 溢出报错',
        spanRun1Summary: '模型返回 prompt_too_long 错误；isRetryableAssistantError 排除溢出，交由压缩机制处理。',
        spanRecoverySummary: '发出 compaction_start(overflow)，摘要旧历史并写入 compaction 条目 + 隐藏溢出错误，发出 compaction_end(willRetry=true)。',
        spanRun2Summary: '基于压缩摘要 + 保留尾部重新发送请求，成功返回 stop。',
        spanSettleSummary: '溢出恢复闭环完成，发出唯一 agent_settled。',
        ev1Detail: '溢出失败消息照常追加到 JSONL。',
        ev2Detail: '虽未触发 auto_retry，但因压缩后将继续重试，Run 1 尚未真正收敛。',
        ev3Detail: '_checkCompaction 开始把较早历史压缩为摘要。',
        ev4Detail: '追加 compaction 条目并由 context_edit(null) 遮蔽溢出报错。',
        ev5Detail: '压缩后的 Run 2 正常结束。',
        ev6Detail: '全流程结束，发出唯一 agent_settled。',
        diskOldKind: 'message(user · 旧轮次)',
        diskOldText: '此前 40 条长上下文历史……',
        diskErrNote: '磁盘保留全部原始消息与溢出错误',
        diskAssistant: 'stopReason="stop" · 压缩后成功回答',
        projSummary: '早期 40 条历史的压缩摘要',
        projUser: '当前用户提问',
        projAssistant: '压缩后成功回答（溢出错误 ov1 不可见）',
      },
      agentEndFollowup: {
        label: 'agent_end 监听塞入 follow-up',
        invariant: '_handlePostAgentRun 步骤 3 专门捕获「循环已排空双队列，但 agent_end 监听器又塞入新消息」的情形：驱动器再调 agent.continue()，延后 agent_settled。',
        spanRun1Label: 'Run 1 · 正常结束',
        spanRun1Summary: 'runLoop 排空队列发出 agent_end(willRetry=false)；某扩展监听器在 agent_end 回调中调用 session.followUp()！',
        spanRecoveryLabel: 'PostRun · 检出新队列项',
        spanRecoverySummary: '_handlePostAgentRun 第 3 步发现队列非空，返回 true，触发外层驱动再次调用 agent.continue()。',
        spanRun2Summary: '消费监听器注入的 follow-up 消息并生成补充回答，发出第二个 agent_end。',
        spanSettleSummary: '队列彻底清空且无更多续跑请求，发出唯一 agent_settled。',
        ev1Detail: 'Run 1 自身并无重试，但在监听回调执行期间扩展塞入了一条 follow-up。',
        ev2Payload: 'followUp: ["请同时校验类型声明"]',
        ev2Detail: '监听器向会话队列追加新消息，被 _handlePostAgentRun 第 3 步捕获。',
        ev2Badge: '队列续跑',
        ev3Detail: '驱动器自动启动第二次底层运行，客户端尚未收到 agent_settled。',
        ev4Detail: 'Run 2 完成补充任务。',
        ev5Detail: '两次底层运行全部完成后，才发出唯一的 agent_settled。',
        diskUser1: '修改导出函数签名',
        diskAssistant1: 'Run 1 修改完毕',
        diskFollowUp: '请同时校验类型声明（agent_end 监听塞入）',
        diskAssistant2: 'Run 2 类型校验通过',
        projUser1: '修改导出函数签名',
        projAssistant1: 'Run 1 修改完毕',
        projFollowUp: '请同时校验类型声明',
        projAssistant2: 'Run 2 类型校验通过',
      },
      beforeSettle: {
        label: 'agent_before_settle 请求继续',
        invariant: '即使 _handlePostAgentRun 返回 false，_runBeforeSettleBoundary (:1879) 仍允许扩展追加条目并请求继续；前提是投影后的上下文具备可继续运行的消息。',
        spanRun1Summary: 'Run 1 正常结束，无重试、无压缩、双队列为空。',
        spanRecoverySummary: '扩展在 agent_before_settle 边界追加验证任务消息并请求继续；驱动器校验投影上下文可继续后放行。',
        spanRun2Summary: '执行扩展在结算边界注入的后续轮次，产出最终回答。',
        spanSettleSummary: '第二轮后边界不再请求继续，发出唯一 agent_settled。',
        ev1Detail: 'Run 1 结束；_handlePostAgentRun 三项检查均返回 false。',
        ev2Detail: '扩展在结算前最后关口追加可运行上下文条目并请求续跑（若未追加有效消息会报错 without runnable model context）。',
        ev2Badge: '结算边界续跑',
        ev3Detail: '驱动器进入下一轮继续执行。',
        ev4Detail: 'Run 2 结束，此次边界允许结算。',
        ev5Detail: '结算前边界通过，发出唯一 agent_settled。',
        diskUser: '生成发布说明草稿',
        diskAssistant1: 'Run 1 产出初稿',
        diskCustom: '合规检查扩展：请补充破坏性变更小节',
        diskAssistant2: 'Run 2 补充破坏性变更后定稿',
        projUser: '生成发布说明草稿',
        projAssistant1: 'Run 1 产出初稿',
        projCustom: '合规检查扩展：请补充破坏性变更小节',
        projAssistant2: 'Run 2 补充破坏性变更后定稿',
      },
      retryAbort: {
        label: '重试中途用户中止',
        invariant: '在退避等待期间中止后，_runAgentPrompt 立即跳出 while 进入 finally：_finishCancelledRetry (:3739) 发出 finalError="Retry cancelled"，随后仍保证发出唯一的 agent_settled。',
        spanRun1Label: 'Run 1 · 529 失败',
        spanRun1Summary: 'Run 1 遇到可重试 529 错误，发出 agent_end(willRetry=true)。',
        spanRecoveryLabel: 'Recovery · 等待被中止',
        spanRecoverySummary: '退避 2000ms 等待进行到 ~920ms 时用户触发 abort，_agentRunAbortRequested 置 true，绝不启动 Run 2。',
        spanSettleLabel: 'finally · 取消重试 + settle',
        spanSettleSummary: 'finally 调用 _finishCancelledRetry() 发出 auto_retry_end(success=false, finalError="Retry cancelled")，再发 agent_settled。',
        ev1Detail: '失败消息仍记录在 JSONL 上。',
        ev2Detail: '此时系统原本准备重试。',
        ev3Detail: '写入 context_edit(null) 并进入可中止退避计时器；用户于中途按下取消。',
        ev4Detail: 'finally 中 _finishCancelledRetry (:3739) 明确终结重试序列。',
        ev5Detail: '即便在重试等待中被中止，finally 仍保证发出唯一的 agent_settled！',
        diskUser: '分析慢查询日志',
        diskErrNote: '磁盘如实保存失败尝试',
        diskEditNote: '_prepareRetry 已写入遮蔽条目',
        projUser: '分析慢查询日志',
        projUserNote: '下次继续对话时，被取消的 529 尝试已对模型不可见',
      },
    }),
  },
  ja: {
    presetsAria: 'ライフサイクルのクイックシナリオ',
    whatIfLabel: 'もし……が起きたら？',
    presetRetry529: '529 自動リトライ',
    presetOverflowCompact: 'オーバーフローで圧縮リトライ',
    presetRetryAbort: 'バックオフ待機中にユーザーが中断',
    presetReset: '図 3.8 にリセット',
    selectScenarioLabel: '実行シナリオを選択',
    stageControlsAria: 'フェーズステップ操作',
    prevStage: '前のフェーズ',
    nextStage: '次のフェーズ',
    waterfallCardAria: '複数ラン実行ウォーターフォール',
    waterfallHeading: '_runAgentPrompt 実行スパン（任意のフェーズをクリックして下のイベント軸と連動）',
    waterfallAria: '_runAgentPrompt 実行・復旧フェーズのウォーターフォール',
    colStage: 'フェーズ',
    colStatus: '状態',
    colTimelineAria: 'タイムライン',
    currentStagePrefix: '現在のフェーズ：',
    timelineCardAria: 'AgentSessionEvent 同期イベントタイムライン',
    timelineHeading: 'AgentSessionEvent 発火順序',
    timelineAria: 'AgentSessionEvent 同期イベントタイムライン',
    storageCardAria: 'ディスク永続化とモデル投影の比較',
    storageHeading: 'ディスク JSONL vs モデル投影',
    storageTabsAria: 'ディスク JSONL とモデル投影のビューを切替',
    tabDisk: 'ディスク JSONL（失敗ランも保持）',
    tabProjection: 'モデル投影（context_edit 後）',
    formatBarLabel: (label, start, duration) => `${label}、開始 ${start}、所要 ${duration}`,
    scenarios: buildScenarios({
      singleSettledBadge: '単一の agent_settled',
      single: {
        label: '通常の単一ラン',
        invariant: 'リトライ・圧縮・拡張からの追加がない場合、1 回の prompt() は runLoop を 1 回だけ実行し、agent_end(willRetry=false) の直後に agent_settled を 1 回発火します。',
        spanRun1Summary: '単一のモデル要求が stopReason="stop" で完了し、_handlePostAgentRun() と _runBeforeSettleBoundary() の両方が false を返します。',
        spanSettleSummary: 'finally ブロックが保留中の bash/custom メッセージをフラッシュし、リスナーへ単一の agent_settled を発火します。',
        ev1Detail: '下層の agent.prompt(messages) が 1 回目のランを開始します。',
        ev2Detail: 'アシスタントが正常に応答を完了し、セッション JSONL に追記します。',
        ev3Detail: 'このランに後続リトライはなく、キューと before_settle のどちらからも継続要求はありません。',
        ev4Detail: 'prompt() に伴うすべての自動処理が完了し、クライアントは安全にアイドル状態とみなせます。',
        diskUser: 'session-manager.ts のツリー構造を要約して',
        diskAssistant: 'stopReason="stop" · 通常の応答',
        projUser: 'session-manager.ts のツリー構造を要約して',
        projAssistant: '通常の応答（ディスク内容と 1 対 1 で一致）',
      },
      retry529: {
        label: '529 自動リトライ成功',
        invariant: '図 3.8 の黄金パス：1 回の prompt() で 2 回のラン、2 回の agent_end（初回は willRetry=true）、1 回の agent_settled が発火します。auto_retry_end は Run 2 の agent_end より先に発火します (:1163)。',
        spanRun1Summary: 'プロバイダーが 529 Overloaded（stopReason="error"）を返し、isRetryableAssistantError が再試行可能と判定して agent_end に willRetry=true を付与します。',
        spanRecoverySummary: '_prepareRetry が auto_retry_start を発火し、context_edit(replacement: null) で失敗試行を非表示にしてから 2000ms の中断可能なバックオフ待機を行います。',
        spanRun2Summary: '投影からクリーンなコンテキストを再構築して再試行に成功します。アシスタントの message_end が先に auto_retry_end(success=true) を発火し、続いて agent_end(willRetry=false) が流れます。',
        spanSettleSummary: 'ドライバーループが終了して finally に入り、prompt() 全体で唯一の agent_settled を発火します。',
        ev1Detail: '失敗メッセージもそのまま JSONL に永続化されます（ディスク履歴は決して削除しません）。',
        ev2Detail: 'クライアントへ通知：Run 1 は終わりましたが自動リトライが控えているため、まだアイドルとみなしてはいけません。',
        ev3Detail: '_prepareRetry (:3747) が 1 回目の指数バックオフ（2s → 4s → 8s）をスケジュールします。',
        ev4Detail: '_omitRecoveryAttempt が context_edit(null) で 529 失敗試行をモデル投影から隠します。',
        ev5Detail: 'Run 2 のアシスタント message_end (:1163) から発火するため、Run 2 の agent_end より先になります。',
        ev5Badge: 'agent_end より先',
        ev6Detail: 'Run 2 が正常に終了し、追加の自動リトライはありません。',
        ev7Detail: 'session.prompt() 全体が収束し、全工程を通じて 1 回だけ発火します。',
        diskUser: 'Pi のリトライ・バックオフ戦略を説明して',
        diskErrNote: '失敗試行もディスク JSONL にそのまま保持されます',
        diskEditNote: '_omitRecoveryAttempt が上書きエントリを追記',
        diskAssistant: 'stopReason="stop" · リトライ成功後の完全な応答',
        projUser: 'Pi のリトライ・バックオフ戦略を説明して',
        projAssistant: 'リトライ成功後の完全な応答（a1 は context_edit(null) で非表示）',
        projAssistantNote: 'モデルは 529 失敗メッセージを一切目にしません',
      },
      overflowCompact: {
        label: 'コンテキスト溢れ → 圧縮リトライ',
        invariant: 'コンテキスト超過は通常の自動リトライではなく、_handlePostAgentRun のステップ 2 が _checkCompaction による圧縮後に agent.continue() を呼び出します。最終的な agent_settled はやはり 1 回だけです。',
        spanRun1Label: 'Run 1 · オーバーフローエラー',
        spanRun1Summary: 'モデルが prompt_too_long エラーを返します。isRetryableAssistantError は超過を除外し、圧縮機構へ委ねます。',
        spanRecoverySummary: 'compaction_start(overflow) を発火し、古い履歴を要約して compaction エントリを追記＋超過エラーを非表示にし、compaction_end(willRetry=true) を発火します。',
        spanRun2Summary: '圧縮要約と保持した末尾メッセージで再送信し、stop で正常完了します。',
        spanSettleSummary: 'オーバーフロー復旧サイクルが完了し、単一の agent_settled を発火します。',
        ev1Detail: '超過エラーのメッセージも通常どおり JSONL に追記されます。',
        ev2Detail: 'auto_retry は発動しませんが圧縮後に再試行が続くため、Run 1 時点ではまだ収束していません。',
        ev3Detail: '_checkCompaction が古い履歴を要約へ圧縮し始めます。',
        ev4Detail: 'compaction エントリを追記し、context_edit(null) で超過エラーを隠します。',
        ev5Detail: '圧縮後の Run 2 が正常に完了します。',
        ev6Detail: '全フローが完了し、単一の agent_settled を発火します。',
        diskOldKind: 'message(user · 古いターン)',
        diskOldText: '過去の長いコンテキスト履歴 40 件……',
        diskErrNote: 'ディスクは元の全メッセージと超過エラーをそのまま保持します',
        diskAssistant: 'stopReason="stop" · 圧縮後に正常応答',
        projSummary: '過去 40 件の履歴をまとめた圧縮要約',
        projUser: '現在のユーザー質問',
        projAssistant: '圧縮後に正常応答（超過エラー ov1 は非表示）',
      },
      agentEndFollowup: {
        label: 'agent_end リスナーが follow-up を投入',
        invariant: '_handlePostAgentRun のステップ 3 は「ループが両キューを空にした直後に agent_end リスナーが新規メッセージを投入した」状況を捕捉し、agent.continue() を再実行して agent_settled を後ろ倒しします。',
        spanRun1Label: 'Run 1 · 正常終了',
        spanRun1Summary: 'runLoop がキューを空にして agent_end(willRetry=false) を発火した際、ある拡張リスナーが agent_end コールバック内で session.followUp() を呼び出します。',
        spanRecoveryLabel: 'PostRun · 新規キュー項目を検出',
        spanRecoverySummary: '_handlePostAgentRun のステップ 3 がキューに未処理項目を検出して true を返し、外側ドライバーが再び agent.continue() を起動します。',
        spanRun2Summary: 'リスナーが投入した follow-up メッセージを消費して補足応答を生成し、2 回目の agent_end を発火します。',
        spanSettleSummary: 'キューが完全に空になり追加の継続要求もないため、単一の agent_settled を発火します。',
        ev1Detail: 'Run 1 自体にリトライはありませんが、リスナー実行中に拡張が follow-up を 1 件投入しました。',
        ev2Payload: 'followUp: ["型宣言もあわせて検証して"]',
        ev2Detail: 'リスナーがセッションキューへ追加したメッセージを _handlePostAgentRun のステップ 3 が捕捉します。',
        ev2Badge: 'キュー継続',
        ev3Detail: 'ドライバーが 2 回目の下層ランを自動開始します。クライアントはまだ agent_settled を受け取っていません。',
        ev4Detail: 'Run 2 が補足タスクを完了します。',
        ev5Detail: '2 回のランがすべて完了してから、初めて単一の agent_settled が発火します。',
        diskUser1: 'エクスポート関数のシグネチャを変更して',
        diskAssistant1: 'Run 1 で変更完了',
        diskFollowUp: '型宣言もあわせて検証して（agent_end リスナーが投入）',
        diskAssistant2: 'Run 2 で型検証に合格',
        projUser1: 'エクスポート関数のシグネチャを変更して',
        projAssistant1: 'Run 1 で変更完了',
        projFollowUp: '型宣言もあわせて検証して',
        projAssistant2: 'Run 2 で型検証に合格',
      },
      beforeSettle: {
        label: 'agent_before_settle が継続を要求',
        invariant: '_handlePostAgentRun が false を返しても、_runBeforeSettleBoundary (:1879) は拡張によるエントリ追記と継続要求を許可します。ただし投影後コンテキストに実行可能なメッセージが必要です。',
        spanRun1Summary: 'Run 1 はリトライ・圧縮なし、両キュー空のまま正常終了します。',
        spanRecoverySummary: '拡張が agent_before_settle 境界で検証タスクを追記して継続を要求し、ドライバーが実行可能な投影コンテキストを確認して許可します。',
        spanRun2Summary: 'セトル前境界で注入された後続ターンを実行し、最終応答を生成します。',
        spanSettleSummary: '2 回目のラン後は境界が継続を要求しないため、単一の agent_settled を発火します。',
        ev1Detail: 'Run 1 が終了し、_handlePostAgentRun の 3 つの検査はいずれも false を返します。',
        ev2Detail: 'セトル直前の最終関門で拡張が実行可能なエントリを追記して継続を要求します（有効なメッセージがない場合は without runnable model context エラー）。',
        ev2Badge: 'セトル境界で継続',
        ev3Detail: 'ドライバーが次のターンへ進み実行を継続します。',
        ev4Detail: 'Run 2 が終了し、今回は境界がセトルを許可します。',
        ev5Detail: 'セトル前境界を通過し、単一の agent_settled を発火します。',
        diskUser: 'リリースノートの草案を作成して',
        diskAssistant1: 'Run 1 で初稿を作成',
        diskCustom: 'コンプライアンス拡張：破壊的変更の節を追記してください',
        diskAssistant2: 'Run 2 で破壊的変更を追記して確定',
        projUser: 'リリースノートの草案を作成して',
        projAssistant1: 'Run 1 で初稿を作成',
        projCustom: 'コンプライアンス拡張：破壊的変更の節を追記してください',
        projAssistant2: 'Run 2 で破壊的変更を追記して確定',
      },
      retryAbort: {
        label: 'リトライ待機中にユーザーが中断',
        invariant: 'バックオフ待機中に中断されると _runAgentPrompt は while を抜けて直ちに finally へ進み、_finishCancelledRetry (:3739) が finalError="Retry cancelled" を発火したうえで単一の agent_settled を必ず届けます。',
        spanRun1Label: 'Run 1 · 529 失敗',
        spanRun1Summary: 'Run 1 が再試行可能な 529 エラーに遭遇し、agent_end(willRetry=true) を発火します。',
        spanRecoveryLabel: 'Recovery · 待機が中断',
        spanRecoverySummary: '2000ms のバックオフ待機の約 920ms 時点でユーザーが abort を発動し、_agentRunAbortRequested が true となって Run 2 は起動されません。',
        spanSettleLabel: 'finally · リトライ取消 + settle',
        spanSettleSummary: 'finally が _finishCancelledRetry() を呼んで auto_retry_end(success=false, finalError="Retry cancelled") を出し、続けて agent_settled を発火します。',
        ev1Detail: '失敗メッセージは JSONL にそのまま記録されています。',
        ev2Detail: 'この時点ではシステムが再試行へ進む予定でした。',
        ev3Detail: 'context_edit(null) を書いて中断可能なバックオフタイマーへ入りますが、途中でユーザーがキャンセルします。',
        ev4Detail: 'finally 内の _finishCancelledRetry (:3739) がリトライ列を明示的に終了させます。',
        ev5Detail: 'リトライ待機中に中断されても、finally は単一の agent_settled 発火を必ず保証します。',
        diskUser: 'スロークエリログを分析して',
        diskErrNote: 'ディスクは失敗試行をありのまま保存します',
        diskEditNote: '_prepareRetry が非表示エントリを追記済み',
        projUser: 'スロークエリログを分析して',
        projUserNote: '次回会話の継続時、取り消された 529 試行はモデルから見えません',
      },
    }),
  },
  ko: {
    presetsAria: '생명주기 빠른 시나리오',
    whatIfLabel: '만약 ……라면?',
    presetRetry529: '529 자동 재시도',
    presetOverflowCompact: '오버플로로 압축 재시도',
    presetRetryAbort: '백오프 대기 중 사용자 중단',
    presetReset: '그림 3.8로 초기화',
    selectScenarioLabel: '실행 시나리오 선택',
    stageControlsAria: '단계 이동 제어',
    prevStage: '이전 단계',
    nextStage: '다음 단계',
    waterfallCardAria: '다중 실행 워터폴',
    waterfallHeading: '_runAgentPrompt 실행 스팬 (단계를 클릭해 아래 이벤트 타임라인과 연동)',
    waterfallAria: '_runAgentPrompt 실행 및 복구 단계 워터폴',
    colStage: '단계',
    colStatus: '상태',
    colTimelineAria: '타임라인',
    currentStagePrefix: '현재 단계: ',
    timelineCardAria: 'AgentSessionEvent 동기 이벤트 타임라인',
    timelineHeading: 'AgentSessionEvent 발행 순서',
    timelineAria: 'AgentSessionEvent 동기 이벤트 타임라인',
    storageCardAria: '디스크 영속화와 모델 투영 비교',
    storageHeading: '디스크 JSONL vs 모델 투영',
    storageTabsAria: '디스크 JSONL 및 모델 투영 뷰 전환',
    tabDisk: '디스크 JSONL (실패 실행 보존)',
    tabProjection: '모델 투영 (context_edit 이후)',
    formatBarLabel: (label, start, duration) => `${label}, 시작 ${start}, 소요 ${duration}`,
    scenarios: buildScenarios({
      singleSettledBadge: '단일 agent_settled',
      single: {
        label: '정상 단일 실행',
        invariant: '재시도·압축·확장 주입이 없으면 prompt() 한 번당 runLoop가 1회만 실행되며, agent_end(willRetry=false) 1개 직후에 agent_settled 1개가 발행됩니다.',
        spanRun1Summary: '단일 모델 요청이 stopReason="stop"을 반환하고 _handlePostAgentRun()과 _runBeforeSettleBoundary() 모두 false를 반환합니다.',
        spanSettleSummary: 'finally 블록이 보류된 bash/custom 메시지를 플러시하고 리스너에 유일한 agent_settled를 발행합니다.',
        ev1Detail: '하위 agent.prompt(messages)가 첫 번째 실행을 시작합니다.',
        ev2Detail: '어시스턴트가 응답을 정상 완료하고 세션 JSONL에 기록합니다.',
        ev3Detail: '후속 자동 재시도가 없으며, 드라이버 확인 결과 큐와 before_settle 모두 계속 실행 요청이 없습니다.',
        ev4Detail: 'prompt()의 모든 자동 작업이 완전히 끝나 클라이언트가 안전하게 유휴 상태로 간주할 수 있습니다.',
        diskUser: 'session-manager.ts의 트리 구조를 요약해 줘',
        diskAssistant: 'stopReason="stop" · 정상 응답',
        projUser: 'session-manager.ts의 트리 구조를 요약해 줘',
        projAssistant: '정상 응답 (디스크 항목과 1:1 일치)',
      },
      retry529: {
        label: '529 자동 재시도 성공',
        invariant: '그림 3.8 황금 경로: prompt() 1회가 실행 2회, agent_end 2개(첫 번째는 willRetry=true), agent_settled 1개를 발생시키며 auto_retry_end는 Run 2의 agent_end보다 먼저 발행됩니다 (:1163).',
        spanRun1Summary: '프로바이더가 529 Overloaded와 stopReason="error"를 반환하고 isRetryableAssistantError가 재시도 가능으로 판정해 agent_end에 willRetry=true가 실립니다.',
        spanRecoverySummary: '_prepareRetry가 auto_retry_start를 발행하고 context_edit(replacement: null)로 실패 시도를 숨긴 뒤 2000ms 중단 가능 백오프 대기를 수행합니다.',
        spanRun2Summary: '투영에서 깨끗한 컨텍스트를 재구성해 재시도에 성공합니다. 어시스턴트 message_end가 먼저 auto_retry_end(success=true)를 발생시키고 이어서 agent_end(willRetry=false)를 발행합니다.',
        spanSettleSummary: '드라이버 루프가 종료되어 finally로 진입하며 전체 prompt()에서 유일한 agent_settled를 발행합니다.',
        ev1Detail: '실패 메시지도 그대로 JSONL에 영속화됩니다(디스크는 이력을 절대 지우지 않음).',
        ev2Detail: '클라이언트에 알림: Run 1은 끝났지만 뒤에 자동 재시도가 남아 있으므로 유휴 상태로 판단하면 안 됩니다!',
        ev3Detail: '_prepareRetry (:3747)가 1차 지수 백오프(2s → 4s → 8s)를 예약합니다.',
        ev4Detail: '_omitRecoveryAttempt가 context_edit(null)로 529 실패 시도를 모델 투영에서 숨깁니다.',
        ev5Detail: 'Run 2 어시스턴트 메시지의 message_end (:1163)에서 트리거되므로 Run 2의 agent_end보다 먼저 발행됩니다!',
        ev5Badge: 'agent_end 이전',
        ev6Detail: 'Run 2가 정상 종료되었으며 추가 자동 재시도가 없습니다.',
        ev7Detail: '전체 session.prompt()가 최종 수렴하며 전 과정에서 단 한 번만 발행됩니다.',
        diskUser: 'Pi의 재시도 백오프 정책을 설명해 줘',
        diskErrNote: '실패 시도가 디스크 JSONL에 온전히 보존됩니다!',
        diskEditNote: '_omitRecoveryAttempt가 덮어쓰기 항목 추가',
        diskAssistant: 'stopReason="stop" · 재시도 성공 전체 응답',
        projUser: 'Pi의 재시도 백오프 정책을 설명해 줘',
        projAssistant: '재시도 성공 전체 응답 (a1은 context_edit(null)로 숨김)',
        projAssistantNote: '모델은 529 실패 메시지를 전혀 보지 못함',
      },
      overflowCompact: {
        label: '컨텍스트 오버플로 → 압축 재시도',
        invariant: '컨텍스트 오버플로는 일반 자동 재시도를 타지 않고 _handlePostAgentRun 2단계에서 _checkCompaction 압축 후 agent.continue()를 호출하며, 최종적으로도 agent_settled는 1개만 발행됩니다.',
        spanRun1Label: 'Run 1 · 오버플로 오류',
        spanRun1Summary: '모델이 prompt_too_long 오류를 반환합니다. isRetryableAssistantError는 오버플로를 제외하고 압축 메커니즘에 넘깁니다.',
        spanRecoverySummary: 'compaction_start(overflow)를 발행해 오래된 이력을 요약하고 compaction 항목 기록 + 오버플로 오류 숨김 후 compaction_end(willRetry=true)를 발행합니다.',
        spanRun2Summary: '압축 요약과 보존된 최근 꼬리 문맥으로 요청을 다시 보내 stop으로 성공합니다.',
        spanSettleSummary: '오버플로 복구 사이클이 완료되어 유일한 agent_settled를 발행합니다.',
        ev1Detail: '오버플로 실패 메시지도 평소처럼 JSONL에 추가됩니다.',
        ev2Detail: 'auto_retry는 아니지만 압축 후 재시도가 이어지므로 Run 1 시점에는 아직 수렴하지 않았습니다.',
        ev3Detail: '_checkCompaction이 이전 이력을 요약으로 압축하기 시작합니다.',
        ev4Detail: 'compaction 항목을 추가하고 context_edit(null)로 오버플로 오류를 가립니다.',
        ev5Detail: '압축 이후 Run 2가 정상 종료됩니다.',
        ev6Detail: '전체 흐름이 끝나며 유일한 agent_settled를 발행합니다.',
        diskOldKind: 'message(user · 이전 턴)',
        diskOldText: '이전 40개의 긴 컨텍스트 대화 이력……',
        diskErrNote: '디스크는 원본 메시지와 오버플로 오류를 모두 보존합니다',
        diskAssistant: 'stopReason="stop" · 압축 후 성공 응답',
        projSummary: '초기 40개 메시지의 압축 요약',
        projUser: '현재 사용자 질문',
        projAssistant: '압축 후 성공 응답 (오버플로 오류 ov1 비노출)',
      },
      agentEndFollowup: {
        label: 'agent_end 리스너가 follow-up 주입',
        invariant: '_handlePostAgentRun 3단계는 “루프가 두 큐를 모두 비웠는데 agent_end 리스너가 새 메시지를 넣은” 경우를 포착해 agent.continue()를 다시 호출하고 agent_settled를 미룹니다.',
        spanRun1Label: 'Run 1 · 정상 종료',
        spanRun1Summary: 'runLoop가 큐를 비우고 agent_end(willRetry=false)를 발행했지만, 확장 리스너가 agent_end 콜백 안에서 session.followUp()을 호출했습니다!',
        spanRecoveryLabel: 'PostRun · 새 큐 항목 감지',
        spanRecoverySummary: '_handlePostAgentRun 3단계가 비어 있지 않은 큐를 발견해 true를 반환하고, 상위 드라이버가 다시 agent.continue()를 호출합니다.',
        spanRun2Summary: '리스너가 주입한 follow-up 메시지를 소비해 보충 응답을 생성하고 두 번째 agent_end를 발행합니다.',
        spanSettleSummary: '큐가 완전히 비었고 추가 계속 실행 요청도 없어 유일한 agent_settled를 발행합니다.',
        ev1Detail: 'Run 1 자체에는 재시도가 없었지만 리스너 콜백 도중 확장이 follow-up을 하나 넣었습니다.',
        ev2Payload: 'followUp: ["타입 선언도 함께 검증해 줘"]',
        ev2Detail: '리스너가 세션 큐에 새 메시지를 추가했고 _handlePostAgentRun 3단계가 이를 포착했습니다.',
        ev2Badge: '큐 계속 실행',
        ev3Detail: '드라이버가 두 번째 하위 실행을 자동으로 시작하며 클라이언트는 아직 agent_settled를 받지 못했습니다.',
        ev4Detail: 'Run 2가 보충 작업을 완료합니다.',
        ev5Detail: '두 번의 하위 실행이 모두 끝난 뒤에야 유일한 agent_settled가 발행됩니다.',
        diskUser1: '내보낸 함수 시그니처를 수정해 줘',
        diskAssistant1: 'Run 1 수정 완료',
        diskFollowUp: '타입 선언도 함께 검증해 줘 (agent_end 리스너 주입)',
        diskAssistant2: 'Run 2 타입 검증 통과',
        projUser1: '내보낸 함수 시그니처를 수정해 줘',
        projAssistant1: 'Run 1 수정 완료',
        projFollowUp: '타입 선언도 함께 검증해 줘',
        projAssistant2: 'Run 2 타입 검증 통과',
      },
      beforeSettle: {
        label: 'agent_before_settle 계속 실행 요청',
        invariant: '_handlePostAgentRun이 false를 반환해도 _runBeforeSettleBoundary (:1879)는 확장이 항목을 추가하고 계속 실행을 요청할 수 있게 합니다. 단, 투영된 컨텍스트에 실행 가능한 메시지가 있어야 합니다.',
        spanRun1Summary: 'Run 1이 재시도·압축 없이, 두 큐가 모두 빈 상태로 정상 종료됩니다.',
        spanRecoverySummary: '확장이 agent_before_settle 경계에서 검증 작업 메시지를 추가하고 계속 실행을 요청하며, 드라이버가 실행 가능한 투영 컨텍스트를 검증한 뒤 허용합니다.',
        spanRun2Summary: '정산 경계에서 주입된 후속 턴을 실행해 최종 응답을 생성합니다.',
        spanSettleSummary: '2차 실행 뒤에는 경계가 계속 실행을 요청하지 않아 유일한 agent_settled를 발행합니다.',
        ev1Detail: 'Run 1 종료; _handlePostAgentRun의 세 가지 검사가 모두 false를 반환했습니다.',
        ev2Detail: '정산 직전 마지막 관문에서 확장이 실행 가능한 컨텍스트 항목을 추가하고 계속 실행을 요청합니다(유효한 메시지가 없으면 without runnable model context 오류 발생).',
        ev2Badge: '정산 경계 계속 실행',
        ev3Detail: '드라이버가 다음 턴으로 진입해 실행을 이어 갑니다.',
        ev4Detail: 'Run 2가 끝나고 이번에는 경계가 정산을 허용합니다.',
        ev5Detail: '정산 전 경계를 통과해 유일한 agent_settled를 발행합니다.',
        diskUser: '릴리스 노트 초안을 작성해 줘',
        diskAssistant1: 'Run 1 초안 생성',
        diskCustom: '컴플라이언스 확장: 호환성 깨지는 변경(breaking changes) 절을 추가해 주세요',
        diskAssistant2: 'Run 2에서 변경 절을 보강해 최종 확정',
        projUser: '릴리스 노트 초안을 작성해 줘',
        projAssistant1: 'Run 1 초안 생성',
        projCustom: '컴플라이언스 확장: 호환성 깨지는 변경(breaking changes) 절을 추가해 주세요',
        projAssistant2: 'Run 2에서 변경 절을 보강해 최종 확정',
      },
      retryAbort: {
        label: '재시도 도중 사용자 중단',
        invariant: '백오프 대기 중 중단하면 _runAgentPrompt가 while 루프를 즉시 빠져나와 finally로 진입하며, _finishCancelledRetry (:3739)가 finalError="Retry cancelled"를 발행한 뒤에도 유일한 agent_settled를 보장합니다.',
        spanRun1Label: 'Run 1 · 529 실패',
        spanRun1Summary: 'Run 1이 재시도 가능한 529 오류를 만나 agent_end(willRetry=true)를 발행합니다.',
        spanRecoveryLabel: 'Recovery · 대기 중단됨',
        spanRecoverySummary: '2000ms 백오프 대기 중 약 920ms 시점에 사용자가 abort를 호출해 _agentRunAbortRequested가 true가 되며 Run 2는 절대 시작되지 않습니다.',
        spanSettleLabel: 'finally · 재시도 취소 + settle',
        spanSettleSummary: 'finally가 _finishCancelledRetry()를 호출해 auto_retry_end(success=false, finalError="Retry cancelled")를 발행한 뒤 agent_settled를 발행합니다.',
        ev1Detail: '실패 메시지는 여전히 JSONL에 기록됩니다.',
        ev2Detail: '이 시점에는 런타임이 재시도를 준비하고 있었습니다.',
        ev3Detail: 'context_edit(null)을 기록하고 중단 가능 백오프 타이머에 진입했으나 사용자가 도중에 취소했습니다.',
        ev4Detail: 'finally의 _finishCancelledRetry (:3739)가 재시도 시퀀스를 명시적으로 종료합니다.',
        ev5Detail: '재시도 대기 중 중단되더라도 finally는 유일한 agent_settled 발행을 보장합니다!',
        diskUser: '슬로우 쿼리 로그를 분석해 줘',
        diskErrNote: '디스크는 실패 시도를 사실대로 보존합니다',
        diskEditNote: '_prepareRetry가 이미 숨김 항목을 기록함',
        projUser: '슬로우 쿼리 로그를 분석해 줘',
        projUserNote: '다음 대화를 이어 갈 때 취소된 529 시도는 모델에 보이지 않습니다',
      },
    }),
  },
}
