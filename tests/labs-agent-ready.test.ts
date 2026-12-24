import { mount } from '@vue/test-utils'
import { createAgent } from '@ui-sdk/vue/agent'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, h, nextTick, ref, type Component } from 'vue'
import { renderToString } from 'vue/server-renderer'

const currentLang = ref('en-US')

vi.mock('vitepress', () => ({
  withBase: (p: string) => p,
  useRoute: () => ({ path: '/' }),
  useRouter: () => ({ go: vi.fn() }),
  useData: () => ({ lang: currentLang, page: ref({ relativePath: 'index.md' }) }),
}))

import ZeroToHeroEvolutionLab from '../docs/.vitepress/theme/labs/ZeroToHeroEvolutionLab.vue'

import PiAgentSettledLab from '../docs/.vitepress/theme/labs/pi104/PiAgentSettledLab.vue'
import PiCodemodeBoundaryLab from '../docs/.vitepress/theme/labs/pi104/PiCodemodeBoundaryLab.vue'
import PiExtensionFailClosedLab from '../docs/.vitepress/theme/labs/pi104/PiExtensionFailClosedLab.vue'
import PiLoopSim from '../docs/.vitepress/theme/labs/pi104/PiLoopSim.vue'
import PiOverflowCostLab from '../docs/.vitepress/theme/labs/pi104/PiOverflowCostLab.vue'
import PiParallelBatchLab from '../docs/.vitepress/theme/labs/pi104/PiParallelBatchLab.vue'
import PiPromptGatesLab from '../docs/.vitepress/theme/labs/pi104/PiPromptGatesLab.vue'
import PiStreamingAuthLab from '../docs/.vitepress/theme/labs/pi104/PiStreamingAuthLab.vue'
import PiTransformMessagesLab from '../docs/.vitepress/theme/labs/pi104/PiTransformMessagesLab.vue'
import PiTrustLadderLab from '../docs/.vitepress/theme/labs/pi104/PiTrustLadderLab.vue'
import PiTuiDiffLab from '../docs/.vitepress/theme/labs/pi104/PiTuiDiffLab.vue'

import DurableAgentResolutionLab from '../docs/.vitepress/theme/labs/durable/DurableAgentResolutionLab.vue'
import DurableCompactionRaceLab from '../docs/.vitepress/theme/labs/durable/DurableCompactionRaceLab.vue'
import DurableConcurrencyAbortLab from '../docs/.vitepress/theme/labs/durable/DurableConcurrencyAbortLab.vue'
import DurableContextRulesLab from '../docs/.vitepress/theme/labs/durable/DurableContextRulesLab.vue'
import DurableCrashReplayLab from '../docs/.vitepress/theme/labs/durable/DurableCrashReplayLab.vue'
import DurableDocHistoryLab from '../docs/.vitepress/theme/labs/durable/DurableDocHistoryLab.vue'
import DurableInboxLiveLab from '../docs/.vitepress/theme/labs/durable/DurableInboxLiveLab.vue'
import DurableJsonlCrashLab from '../docs/.vitepress/theme/labs/durable/DurableJsonlCrashLab.vue'
import DurableMutationQueueLab from '../docs/.vitepress/theme/labs/durable/DurableMutationQueueLab.vue'
import DurableObserverCoalesceLab from '../docs/.vitepress/theme/labs/durable/DurableObserverCoalesceLab.vue'
import DurableTaskStepCheckLab from '../docs/.vitepress/theme/labs/durable/DurableTaskStepCheckLab.vue'
import DurableTurnScrubberLab from '../docs/.vitepress/theme/labs/durable/DurableTurnScrubberLab.vue'

import RoamChordReloadLab from '../docs/.vitepress/theme/labs/roam/RoamChordReloadLab.vue'
import RoamHarnessCodemodeLab from '../docs/.vitepress/theme/labs/roam/RoamHarnessCodemodeLab.vue'
import RoamMultiProcessLab from '../docs/.vitepress/theme/labs/roam/RoamMultiProcessLab.vue'
import RoamWorldAccessLab from '../docs/.vitepress/theme/labs/roam/RoamWorldAccessLab.vue'

const ALL_LABS: Array<{ name: string; component: Component; props?: Record<string, unknown> }> = [
  { name: 'ZeroToHeroEvolutionLab (Z.0)', component: ZeroToHeroEvolutionLab },
  { name: 'PiLoopSim (3.1)', component: PiLoopSim },
  { name: 'PiAgentSettledLab (3.8)', component: PiAgentSettledLab },
  { name: 'PiTransformMessagesLab (2.5)', component: PiTransformMessagesLab },
  { name: 'PiParallelBatchLab (3.2)', component: PiParallelBatchLab },
  { name: 'PiStreamingAuthLab (2.3/2.4)', component: PiStreamingAuthLab },
  { name: 'PiTrustLadderLab (5.6/7.5)', component: PiTrustLadderLab },
  { name: 'PiPromptGatesLab (3.7)', component: PiPromptGatesLab },
  { name: 'PiOverflowCostLab (ch02)', component: PiOverflowCostLab },
  { name: 'PiExtensionFailClosedLab (5.9)', component: PiExtensionFailClosedLab },
  { name: 'PiCodemodeBoundaryLab (6.4)', component: PiCodemodeBoundaryLab },
  { name: 'PiTuiDiffLab (6.6)', component: PiTuiDiffLab },
  { name: 'DurableTurnScrubberLab (D.1.4)', component: DurableTurnScrubberLab },
  { name: 'DurableCrashReplayLab (D.5.3 sandwich)', component: DurableCrashReplayLab, props: { mode: 'sandwich' } },
  { name: 'DurableCrashReplayLab (D.6.5 tool-replay)', component: DurableCrashReplayLab, props: { mode: 'tool-replay' } },
  { name: 'DurableMutationQueueLab (D.2.4)', component: DurableMutationQueueLab },
  { name: 'DurableContextRulesLab (D.3.2)', component: DurableContextRulesLab },
  { name: 'DurableConcurrencyAbortLab (D.5.7)', component: DurableConcurrencyAbortLab },
  { name: 'DurableDocHistoryLab (D.4.5)', component: DurableDocHistoryLab },
  { name: 'DurableInboxLiveLab (D.6.2)', component: DurableInboxLiveLab },
  { name: 'DurableJsonlCrashLab (D.9.5)', component: DurableJsonlCrashLab },
  { name: 'DurableCompactionRaceLab (D.6.6)', component: DurableCompactionRaceLab },
  { name: 'DurableTaskStepCheckLab (D.5.2)', component: DurableTaskStepCheckLab },
  { name: 'DurableAgentResolutionLab (D.7.3)', component: DurableAgentResolutionLab },
  { name: 'DurableObserverCoalesceLab (D.8.4)', component: DurableObserverCoalesceLab },
  { name: 'RoamChordReloadLab (R.1)', component: RoamChordReloadLab },
  { name: 'RoamWorldAccessLab (R.2)', component: RoamWorldAccessLab },
  { name: 'RoamMultiProcessLab (R.3)', component: RoamMultiProcessLab },
  { name: 'RoamHarnessCodemodeLab (R.4)', component: RoamHarnessCodemodeLab },
]

const HANZI_RE = /[\u4e00-\u9fff]/
const KANA_RE = /[\u3040-\u30ff]/
const HANGUL_RE = /[\uac00-\ud7af]/

const agent = createAgent()
const mounted: Array<{ unmount: () => void }> = []

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount()
  currentLang.value = 'en-US'
})

function activeControls() {
  return agent
    .snapshot()
    .filter((entry) => !entry.offPage && entry.component !== 'more' && entry.component !== 'closed')
}

describe('All 28 Pi Agent, Pi Durable & Pi Roam interactive labs: SSR, 4-locale i18n & WebMCP compliance', () => {
  for (const lab of ALL_LABS) {
    it(`${lab.name} renders cleanly under SSR, localizes across 4 locales, and exposes named agent controls`, async () => {
      for (const lang of ['en-US', 'zh-CN', 'ja-JP', 'ko-KR'] as const) {
        currentLang.value = lang
        const html = await renderToString(createSSRApp({ render: () => h(lab.component, lab.props) }))
        expect(html.length).toBeGreaterThan(100)

        const wrapper = mount(lab.component, {
          attachTo: document.body,
          props: lab.props,
        })
        mounted.push(wrapper)
        await nextTick()

        const text = wrapper.text()
        const controls = activeControls()
        expect(controls.length, `${lab.name} (${lang}) should register at least 1 ui-sdk control`).toBeGreaterThan(0)
        for (const entry of controls) {
          expect(entry.label, `${lab.name} (${lang}): ${entry.component} (${entry.ref}) is missing a label`).toBeTruthy()
          if (lang === 'en-US' || lang === 'ko-KR') {
            expect(
              HANZI_RE.test(entry.label ?? ''),
              `${lab.name} (${lang}) control label leaked Chinese: ${entry.label}`,
            ).toBe(false)
          }
        }

        if (lang === 'en-US') {
          expect(HANZI_RE.test(text), `${lab.name} (en-US) rendered text leaked Chinese`).toBe(false)
        } else if (lang === 'zh-CN') {
          expect(HANZI_RE.test(text), `${lab.name} (zh-CN) should render Chinese text`).toBe(true)
        } else if (lang === 'ja-JP') {
          expect(KANA_RE.test(text), `${lab.name} (ja-JP) should render Japanese kana`).toBe(true)
        } else if (lang === 'ko-KR') {
          expect(HANGUL_RE.test(text), `${lab.name} (ko-KR) should render Korean Hangul`).toBe(true)
          expect(HANZI_RE.test(text), `${lab.name} (ko-KR) rendered text leaked Chinese`).toBe(false)
        }

        wrapper.unmount()
        mounted.pop()
      }
    })
  }

  it('agent can step PiLoopSim and trigger DurableCrashReplayLab recovery via act()', async () => {
    currentLang.value = 'en-US'
    const loopWrapper = mount(PiLoopSim, { attachTo: document.body })
    mounted.push(loopWrapper)
    await nextTick()
    const loopSnap = activeControls()
    const presetBtn = loopSnap.find((c) => /length/i.test(c.label ?? '') && c.component === 'button')
    expect(presetBtn).toBeTruthy()
    const stepRes = await agent.act({
      steps: [{ ref: presetBtn!.ref, action: 'press' }],
    })
    expect(stepRes.ok, stepRes.error?.message).toBe(true)
    loopWrapper.unmount()
    mounted.pop()

    const crashWrapper = mount(DurableCrashReplayLab, {
      attachTo: document.body,
      props: { mode: 'tool-replay' },
    })
    mounted.push(crashWrapper)
    await nextTick()
    const crashSnap = activeControls()
    const resumeBtn = crashSnap.find((c) => /resume/i.test(c.label ?? ''))
    expect(resumeBtn).toBeTruthy()
    const crashRes = await agent.act({
      steps: [{ ref: resumeBtn!.ref, action: 'press' }],
    })
    expect(crashRes.ok, crashRes.error?.message).toBe(true)
  })
})
