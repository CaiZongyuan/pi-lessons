import type { SiteLocale } from './i18n'

const LOCALE_PREFIX_RE = /^\/(?:zh-CN|ja|ko)(?=\/|$)/

const EN_TO_ZH_ROUTE: Record<string, string> = {
  '/pi-agent/ch01/monorepo': '/pi-agent/ch01/monorepo',
  '/pi-agent/ch02/streaming-and-wire-apis': '/pi-agent/ch02/wire-apis',
  '/pi-agent/ch02/auth-cost-retries': '/pi-agent/ch02/auth-cost-retries',
  '/pi-agent/ch03/agent-loop': '/pi-agent/ch03/agent-loop',
  '/pi-agent/ch04/coding-agent-core': '/pi-agent/system-prompt',
  '/pi-agent/ch05/config-trust-extensions': '/pi-agent/ch05/configuration-models-auth',
  '/pi-agent/ch06/mcp-codemode-tui': '/pi-agent/ch06/mcp',
  '/pi-agent/ch07/security-telemetry': '/pi-agent/ch07/security',
  '/pi-agent/ch08/v111-pi-schema-gondolin': '/pi-agent/ch08/evolution-104-to-111',
  '/pi-durable/ch01/atomic-commit-gate': '/pi-durable/ch01/section-01',
  '/pi-durable/ch02/mutation-queue-failures': '/pi-durable/ch02/section-01',
  '/pi-durable/ch03/conversations-context': '/pi-durable/ch03/section-01',
  '/pi-durable/ch04/documents-revisions': '/pi-durable/ch04/section-01',
  '/pi-durable/ch05/tasks-sleeping-signals': '/pi-durable/ch05/section-01',
  '/pi-durable/ch06/runs-replay-compaction': '/pi-durable/ch06/section-01',
  '/pi-durable/ch07/extensions-agents-subagents': '/pi-durable/ch07/section-01',
  '/pi-durable/ch08/observation-transcript': '/pi-durable/ch08/section-01',
  '/pi-durable/ch09/storage-backends': '/pi-durable/ch09/section-01',
  '/pi-durable/ch11/chord-and-pi-env': '/pi-durable/ch11/section-01',
  '/pi-roam/ch01/chord-runtime': '/pi-roam/ch01/chord-kernel',
  '/pi-roam/ch02/topology-security-radius': '/pi-roam/ch02/process-topology',
  '/pi-roam/ch03/things-and-world': '/pi-roam/ch03/things-model',
  '/pi-roam/ch04/sessions-harness-codemode': '/pi-roam/ch04/sessions-workers',
  '/pi-roam/ch05/plugins-and-apply': '/pi-roam/ch05/plugin-architecture',
  '/pi-roam/ch06/apps-widgets-terminals': '/pi-roam/ch06/page-apps-extensions',
  '/pi-roam/reference/cli-plugins-budgets': '/pi-roam/reference/cli-and-paths',
}

const ZH_TO_EN_RULES: ReadonlyArray<[RegExp, string]> = [
  [/^\/pi-agent\/preface$/, '/pi-agent/'],
  [/^\/pi-agent\/ch01\//, '/pi-agent/ch01/monorepo'],
  [/^\/pi-agent\/ch02\/auth-cost-retries$/, '/pi-agent/ch02/auth-cost-retries'],
  [/^\/pi-agent\/ch02\//, '/pi-agent/ch02/streaming-and-wire-apis'],
  [/^\/pi-agent\/ch03\//, '/pi-agent/ch03/agent-loop'],
  [/^\/pi-agent\/(?:system-prompt|tools|sessions|compaction)$/, '/pi-agent/ch04/coding-agent-core'],
  [/^\/pi-agent\/ch05\//, '/pi-agent/ch05/config-trust-extensions'],
  [/^\/pi-agent\/ch06\//, '/pi-agent/ch06/mcp-codemode-tui'],
  [/^\/pi-agent\/ch07\//, '/pi-agent/ch07/security-telemetry'],
  [/^\/pi-agent\/ch08\//, '/pi-agent/ch08/v111-pi-schema-gondolin'],
  [/^\/pi-agent\/reference\//, '/pi-agent/'],
  [/^\/pi-durable\/preface$/, '/pi-durable/'],
  [/^\/pi-durable\/ch01\//, '/pi-durable/ch01/atomic-commit-gate'],
  [/^\/pi-durable\/ch02\//, '/pi-durable/ch02/mutation-queue-failures'],
  [/^\/pi-durable\/ch03\//, '/pi-durable/ch03/conversations-context'],
  [/^\/pi-durable\/ch04\//, '/pi-durable/ch04/documents-revisions'],
  [/^\/pi-durable\/ch05\//, '/pi-durable/ch05/tasks-sleeping-signals'],
  [/^\/pi-durable\/ch06\//, '/pi-durable/ch06/runs-replay-compaction'],
  [/^\/pi-durable\/ch07\//, '/pi-durable/ch07/extensions-agents-subagents'],
  [/^\/pi-durable\/ch08\//, '/pi-durable/ch08/observation-transcript'],
  [/^\/pi-durable\/ch(?:09|10)\//, '/pi-durable/ch09/storage-backends'],
  [/^\/pi-durable\/ch11\//, '/pi-durable/ch11/chord-and-pi-env'],
  [/^\/pi-durable\/reference\//, '/pi-durable/'],
  [/^\/pi-roam\/preface$/, '/pi-roam/'],
  [/^\/pi-roam\/ch01\//, '/pi-roam/ch01/chord-runtime'],
  [/^\/pi-roam\/ch02\//, '/pi-roam/ch02/topology-security-radius'],
  [/^\/pi-roam\/ch03\//, '/pi-roam/ch03/things-and-world'],
  [/^\/pi-roam\/ch04\//, '/pi-roam/ch04/sessions-harness-codemode'],
  [/^\/pi-roam\/ch05\//, '/pi-roam/ch05/plugins-and-apply'],
  [/^\/pi-roam\/ch06\//, '/pi-roam/ch06/apps-widgets-terminals'],
  [/^\/pi-roam\/reference\//, '/pi-roam/reference/cli-plugins-budgets'],
]

export function normalizeRoutePath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] || '/'
  const withoutQuery = withoutHash.split('?')[0] || '/'
  let clean = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`
  clean = clean.replace(/(^|\/)index(?:\.html|\.md)?$/, '$1')
  clean = clean.replace(/\.(?:html|md)$/, '')
  if (clean.length > 1 && clean.endsWith('/')) {
    if (!/^\/(?:zh-CN|ja|ko|pi-agent|pi-durable|pi-roam)\/$/.test(clean) && !/^\/(?:zh-CN|ja|ko)\/(?:pi-agent|pi-durable|pi-roam)\/$/.test(clean)) {
      clean = clean.slice(0, -1)
    }
  }
  return clean || '/'
}

export function stripLocalePrefix(path: string): string {
  const clean = normalizeRoutePath(path)
  const stripped = clean.replace(LOCALE_PREFIX_RE, '')
  return stripped || '/'
}

export function withLocalePrefix(locale: SiteLocale, barePath: string): string {
  const clean = barePath.startsWith('/') ? barePath : `/${barePath}`
  if (locale === 'en') return clean
  return clean === '/' ? `/${locale}/` : `/${locale}${clean}`
}

export function mapRouteToLocale(currentPath: string, targetLocale: SiteLocale): string {
  const clean = normalizeRoutePath(currentPath)
  const isFromZh = clean === '/zh-CN' || clean === '/zh-CN/' || clean.startsWith('/zh-CN/')
  const bare = stripLocalePrefix(clean)

  if (targetLocale === 'zh-CN') {
    if (isFromZh) return withLocalePrefix('zh-CN', bare)
    const mapped = EN_TO_ZH_ROUTE[bare] || bare
    return withLocalePrefix('zh-CN', mapped)
  }

  if (isFromZh) {
    for (const [pattern, enTarget] of ZH_TO_EN_RULES) {
      if (pattern.test(bare)) {
        return withLocalePrefix(targetLocale, enTarget)
      }
    }
  }

  return withLocalePrefix(targetLocale, bare)
}
