import { createAgent, registerTools } from '@ui-sdk/vue/agent'

type LibraryAgent = ReturnType<typeof createAgent>

interface ActiveBridge {
  readonly agent: LibraryAgent
  readonly unregister: () => void
}

let bridge: ActiveBridge | null = null

export function mountWebMcpBridge(): LibraryAgent | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return null
  }
  if (bridge !== null) return bridge.agent
  const agent = createAgent({
    allow: (step) => !step.confirm,
  })
  const unregister = registerTools(agent, {
    allow: () => true,
  })
  bridge = { agent, unregister }
  return agent
}

export function getWebMcpAgent(): LibraryAgent | null {
  return bridge?.agent ?? mountWebMcpBridge()
}
