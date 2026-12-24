import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitepress'
import { manualMarkdown } from './manual-markdown'
import navigation from './navigation.json'
import durableNavigation from './durable-navigation.json'
import roamNavigation from './roam-navigation.json'

function buildChapterGroups(
  rows: Array<{ chapter: string; chapterTitle: string; number?: string; title: string; link: string }>,
  prefix = '',
  order?: string[],
) {
  const chapters = order || [...new Set(rows.map((r) => r.chapter))]
  return chapters.map((chapter) => {
    const items = rows.filter((r) => r.chapter === chapter)
    return {
      text: `${chapter === 'R' ? 'R' : chapter.padStart(2, '0')} · ${items[0].chapterTitle}`,
      collapsed: chapter !== '1',
      items: items.map((r, i) => ({
        text: `${r.number || `${chapter}.${i + 1}`} ${r.title}`,
        link: `${prefix}${r.link}`,
      })),
    }
  })
}

const zhAgentGroups = buildChapterGroups(navigation, '/zh-CN', ['1', '2', '3', '4', '5', '6', '7', '8', 'R'])
const zhDurableGroups = buildChapterGroups(durableNavigation, '/zh-CN')
const zhRoamGroups = buildChapterGroups(roamNavigation, '/zh-CN')

// PI_PAGES_BASE lets GitHub Pages host the site under /pi-lessons/ while local
// dev keeps the root base. Raw HTML anchors in Markdown carry site-absolute hrefs.
const base = process.env.PI_PAGES_BASE || '/'
const joinBase = (p: string) => (base.endsWith('/') ? base : base + '/') + p.replace(/^\//, '')
const customLangsPath = fileURLToPath(new URL('./theme/lib/vitepress-langs.ts', import.meta.url))

export default defineConfig({
  outDir: process.env.PI_BUILD_DIR || undefined,
  base,
  title: 'Pi · Technical Library',
  description: 'Interactive Zero-to-Hero manuals for Pi Agent, Pi Durable, and Pi Roam (v1.11.0).',
  appearance: false,
  cleanUrls: true,
  head: [['link', { rel: 'icon', type: 'image/svg+xml', href: joinBase('favicon.svg') }]],
  vite: {
    resolve: {
      alias: [
        {
          find: /^.*\/composables\/langs$/,
          replacement: customLangsPath,
        },
      ],
    },
  },
  markdown: {
    theme: 'github-light',
    config(md) {
      md.set({ breaks: false })
      md.core.ruler.push('pi_site_base', (state) => {
        const prefix = base.endsWith('/') ? base : base + '/'
        const fix = (tokens: any[]) => {
          for (const t of tokens) {
            if ((t.type === 'html_block' || t.type === 'html_inline') && /="\/(?!\/)/.test(t.content)) {
              t.content = t.content.replace(/(href|src)="\/(?!\/)/g, `$1="${prefix}`)
            }
            if (t.children) fix(t.children)
          }
        }
        fix(state.tokens)
      })
      manualMarkdown(md)
    },
  },
  themeConfig: {
    logo: '/favicon.svg',
  },
  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      title: 'Pi · Technical Library',
      description: 'Interactive Zero-to-Hero technical manuals for Pi Agent, Pi Durable, and Pi Roam (v1.11.0).',
      themeConfig: {
        siteTitle: 'Pi / Library',
        langMenuLabel: 'Change language',
        nav: [
          { text: 'Library', link: '/' },
          { text: 'Pi Agent', link: '/pi-agent/' },
          { text: 'Pi Durable', link: '/pi-durable/' },
          { text: 'Pi Roam', link: '/pi-roam/' },
          { text: 'Changelog', link: '/changelog' },
          { text: 'Contributing', link: '/contributing' },
        ],
        sidebar: {
          '/pi-agent/': [
            {
              text: 'PI AGENT · v1.11.0',
              items: [
                { text: 'Book Overview', link: '/pi-agent/' },
                { text: '00 · Zero to Hero (60-Line Mini-Pi)', link: '/pi-agent/zero-to-hero' },
              ],
            },
            {
              text: 'Core Architecture',
              items: [
                { text: '01 · Monorepo & Prompt Lifecycle', link: '/pi-agent/ch01/monorepo' },
                { text: '02.1 · Streaming & Cross-Provider Wire APIs', link: '/pi-agent/ch02/streaming-and-wire-apis' },
                { text: '02.2 · Auth, Cost, Retries & Overflow', link: '/pi-agent/ch02/auth-cost-retries' },
                { text: '03 · Nested runLoop & agent_settled', link: '/pi-agent/ch03/agent-loop' },
                { text: '04 · System Prompt, Tools, JSONL & Compaction', link: '/pi-agent/ch04/coding-agent-core' },
              ],
            },
            {
              text: 'Extensions, Sandboxes & v1.11',
              items: [
                { text: '05 · Config, Project Trust & Extensions', link: '/pi-agent/ch05/config-trust-extensions' },
                { text: '06 · MCP, Codemode & pi-tui', link: '/pi-agent/ch06/mcp-codemode-tui' },
                { text: '07 · Security, Telemetry & Evals', link: '/pi-agent/ch07/security-telemetry' },
                { text: '08 · pi-schema & Gondolin Isolation', link: '/pi-agent/ch08/v111-pi-schema-gondolin' },
              ],
            },
          ],
          '/pi-durable/': [
            {
              text: 'PI DURABLE · v1.11.0',
              items: [
                { text: 'Book Overview', link: '/pi-durable/' },
                { text: '00 · Zero to Hero (Surviving SIGKILL)', link: '/pi-durable/zero-to-hero' },
              ],
            },
            {
              text: 'Durable Core Engine',
              items: [
                { text: '01 · Atomic Commit Gate & 17-Commit Turn', link: '/pi-durable/ch01/atomic-commit-gate' },
                { text: '02 · Mutation Queue, Group Commit & Failures', link: '/pi-durable/ch02/mutation-queue-failures' },
                { text: '03 · Transcript & 10 Context Rules', link: '/pi-durable/ch03/conversations-context' },
                { text: '04 · Documents, Base+Delta & Fork asOf', link: '/pi-durable/ch04/documents-revisions' },
                { text: '05 · 6-State Tasks, sleeping & Signals', link: '/pi-durable/ch05/tasks-sleeping-signals' },
                { text: '06 · Runs, Dual Replay & Compaction', link: '/pi-durable/ch06/runs-replay-compaction' },
              ],
            },
            {
              text: 'Extensions, Storage & Remote Execution',
              items: [
                { text: '07 · Extensions, Agents & Subagents', link: '/pi-durable/ch07/extensions-agents-subagents' },
                { text: '08 · Observation, Transcript & Coalescing', link: '/pi-durable/ch08/observation-transcript' },
                { text: '09 · SQLite, JSONL & StoreStorage', link: '/pi-durable/ch09/storage-backends' },
                { text: '11 · Chord v2 Seams & Rust pi-env Daemon', link: '/pi-durable/ch11/chord-and-pi-env' },
              ],
            },
          ],
          '/pi-roam/': [
            {
              text: 'PI ROAM · v1.11.0',
              items: [
                { text: 'Book Overview', link: '/pi-roam/' },
                { text: '00 · Zero to Hero (One Pi per Person)', link: '/pi-roam/zero-to-hero' },
              ],
            },
            {
              text: 'Agentic OS Architecture',
              items: [
                { text: '01 · Chord v2, Wire v5 K=2 & Hot Reload', link: '/pi-roam/ch01/chord-runtime' },
                { text: '02 · 55 MiB Workers, Zero-Cookie & Radius', link: '/pi-roam/ch02/topology-security-radius' },
                { text: '03 · Things, World Engine & Rule (c)', link: '/pi-roam/ch03/things-and-world' },
                { text: '04 · Sessions, Harness & Code Mode', link: '/pi-roam/ch04/sessions-harness-codemode' },
                { text: '05 · 3-Facet Plugins & Apply Loop', link: '/pi-roam/ch05/plugins-and-apply' },
                { text: '06 · Page Host, HTML Widgets & Terminals', link: '/pi-roam/ch06/apps-widgets-terminals' },
                { text: 'R · CLI, 44 Built-In Plugins & Budgets', link: '/pi-roam/reference/cli-plugins-budgets' },
              ],
            },
          ],
        },
        outline: { level: 2, label: 'On this page' },
        docFooter: { prev: 'Previous', next: 'Next' },
        sidebarMenuLabel: 'Book Menu',
        returnToTopLabel: 'Back to top',
        footer: {
          message: 'PI / TECHNICAL LIBRARY',
          copyright: 'Zero-to-Hero Interactive Edition · Pi Agent · Pi Durable · Pi Roam (v1.11.0)',
        },
      },
    },
    'zh-CN': {
      label: '简体中文',
      lang: 'zh-CN',
      link: '/zh-CN/',
      title: 'Pi · 技术文库',
      description: 'Pi 技术手册简体中文完整版（Pi Agent / Pi Durable / Pi Roam v1.11.0）',
      themeConfig: {
        siteTitle: 'Pi / 技术文库',
        langMenuLabel: '切换语言',
        nav: [
          { text: '全部书籍', link: '/zh-CN/' },
          { text: 'Pi Agent', link: '/zh-CN/pi-agent/' },
          { text: 'Pi Durable', link: '/zh-CN/pi-durable/' },
          { text: 'Pi Roam', link: '/zh-CN/pi-roam/' },
          { text: '更新日志', link: '/zh-CN/changelog' },
          { text: '参与共建', link: '/zh-CN/contributing' },
        ],
        sidebar: {
          '/zh-CN/pi-agent/': [
            {
              text: 'PI AGENT · v1.11.0',
              items: [
                { text: '本书目录', link: '/zh-CN/pi-agent/' },
                { text: '00 · Zero to Hero 起步课', link: '/zh-CN/pi-agent/zero-to-hero' },
                { text: '如何阅读本书', link: '/zh-CN/pi-agent/preface' },
              ],
            },
            ...zhAgentGroups,
          ],
          '/zh-CN/pi-durable/': [
            {
              text: 'PI DURABLE · v1.11.0',
              items: [
                { text: '本书目录', link: '/zh-CN/pi-durable/' },
                { text: '00 · Zero to Hero 起步课', link: '/zh-CN/pi-durable/zero-to-hero' },
                { text: '如何阅读本书', link: '/zh-CN/pi-durable/preface' },
              ],
            },
            ...zhDurableGroups,
          ],
          '/zh-CN/pi-roam/': [
            {
              text: 'PI ROAM · v1.11.0',
              items: [
                { text: '本书目录', link: '/zh-CN/pi-roam/' },
                { text: '00 · Zero to Hero 起步课', link: '/zh-CN/pi-roam/zero-to-hero' },
                { text: '如何阅读本书', link: '/zh-CN/pi-roam/preface' },
              ],
            },
            ...zhRoamGroups,
          ],
        },
        outline: { level: 2, label: '本页目录' },
        docFooter: { prev: '上一节', next: '下一节' },
        sidebarMenuLabel: '书籍目录',
        returnToTopLabel: '返回顶部',
        footer: {
          message: 'PI / TECHNICAL LIBRARY',
          copyright: '简体中文完整版 · Pi Agent · Pi Durable · Pi Roam (v1.11.0)',
        },
      },
    },
    ja: {
      label: '日本語',
      lang: 'ja-JP',
      link: '/ja/',
      title: 'Pi · 技術ライブラリ',
      description: 'Pi Agent / Pi Durable / Pi Roam (v1.11.0) のインタラクティブ Zero-to-Hero 技術ガイド。',
      themeConfig: {
        siteTitle: 'Pi / 技術ライブラリ',
        langMenuLabel: '言語を変更',
        nav: [
          { text: 'ライブラリ', link: '/ja/' },
          { text: 'Pi Agent', link: '/ja/pi-agent/' },
          { text: 'Pi Durable', link: '/ja/pi-durable/' },
          { text: 'Pi Roam', link: '/ja/pi-roam/' },
          { text: '変更履歴', link: '/ja/changelog' },
          { text: 'コントリビュート', link: '/ja/contributing' },
        ],
        sidebar: {
          '/ja/pi-agent/': [
            {
              text: 'PI AGENT · v1.11.0',
              items: [
                { text: '書籍概要', link: '/ja/pi-agent/' },
                { text: '00 · Zero to Hero（60 行 Mini-Pi）', link: '/ja/pi-agent/zero-to-hero' },
              ],
            },
            {
              text: 'コアアーキテクチャ',
              items: [
                { text: '01 · モノレポとプロンプトのライフサイクル', link: '/ja/pi-agent/ch01/monorepo' },
                { text: '02.1 · ストリーミングとプロバイダ横断 Wire API', link: '/ja/pi-agent/ch02/streaming-and-wire-apis' },
                { text: '02.2 · 認証・コスト・リトライ・オーバーフロー', link: '/ja/pi-agent/ch02/auth-cost-retries' },
                { text: '03 · ネスト runLoop と agent_settled', link: '/ja/pi-agent/ch03/agent-loop' },
                { text: '04 · システムプロンプト・ツール・JSONL・圧縮', link: '/ja/pi-agent/ch04/coding-agent-core' },
              ],
            },
            {
              text: '拡張・サンドボックス・v1.11',
              items: [
                { text: '05 · 設定・プロジェクト信頼・拡張機能', link: '/ja/pi-agent/ch05/config-trust-extensions' },
                { text: '06 · MCP・Codemode・pi-tui', link: '/ja/pi-agent/ch06/mcp-codemode-tui' },
                { text: '07 · セキュリティ・テレメトリ・評価', link: '/ja/pi-agent/ch07/security-telemetry' },
                { text: '08 · pi-schema と Gondolin 隔離', link: '/ja/pi-agent/ch08/v111-pi-schema-gondolin' },
              ],
            },
          ],
          '/ja/pi-durable/': [
            {
              text: 'PI DURABLE · v1.11.0',
              items: [
                { text: '書籍概要', link: '/ja/pi-durable/' },
                { text: '00 · Zero to Hero（SIGKILL を生き延びる）', link: '/ja/pi-durable/zero-to-hero' },
              ],
            },
            {
              text: 'Durable コアエンジン',
              items: [
                { text: '01 · 原子コミットゲートと 17 コミットターン', link: '/ja/pi-durable/ch01/atomic-commit-gate' },
                { text: '02 · 変更キュー・グループコミット・障害処理', link: '/ja/pi-durable/ch02/mutation-queue-failures' },
                { text: '03 · Transcript と 10 個のコンテキスト規則', link: '/ja/pi-durable/ch03/conversations-context' },
                { text: '04 · ドキュメント・Base+Delta・Fork asOf', link: '/ja/pi-durable/ch04/documents-revisions' },
                { text: '05 · 6 状態タスク・sleeping・シグナル', link: '/ja/pi-durable/ch05/tasks-sleeping-signals' },
                { text: '06 · 実行・二重リプレイ・圧縮', link: '/ja/pi-durable/ch06/runs-replay-compaction' },
              ],
            },
            {
              text: '拡張・ストレージ・遠隔実行',
              items: [
                { text: '07 · 拡張・エージェント・サブエージェント', link: '/ja/pi-durable/ch07/extensions-agents-subagents' },
                { text: '08 · 観測・Transcript・イベント畳み込み', link: '/ja/pi-durable/ch08/observation-transcript' },
                { text: '09 · SQLite・JSONL・StoreStorage', link: '/ja/pi-durable/ch09/storage-backends' },
                { text: '11 · Chord v2 統合と Rust pi-env デーモン', link: '/ja/pi-durable/ch11/chord-and-pi-env' },
              ],
            },
          ],
          '/ja/pi-roam/': [
            {
              text: 'PI ROAM · v1.11.0',
              items: [
                { text: '書籍概要', link: '/ja/pi-roam/' },
                { text: '00 · Zero to Hero（一人一台の Pi）', link: '/ja/pi-roam/zero-to-hero' },
              ],
            },
            {
              text: 'Agentic OS アーキテクチャ',
              items: [
                { text: '01 · Chord v2・Wire v5 K=2・ホットリロード', link: '/ja/pi-roam/ch01/chord-runtime' },
                { text: '02 · 55 MiB Worker・ゼロ Cookie・Radius', link: '/ja/pi-roam/ch02/topology-security-radius' },
                { text: '03 · Things・World エンジン・Rule (c)', link: '/ja/pi-roam/ch03/things-and-world' },
                { text: '04 · セッション・Harness・Code Mode', link: '/ja/pi-roam/ch04/sessions-harness-codemode' },
                { text: '05 · 3 Facet プラグインと Apply ループ', link: '/ja/pi-roam/ch05/plugins-and-apply' },
                { text: '06 · Page ホスト・HTML ウィジェット・端末', link: '/ja/pi-roam/ch06/apps-widgets-terminals' },
                { text: 'R · CLI・44 内蔵プラグイン・性能予算', link: '/ja/pi-roam/reference/cli-plugins-budgets' },
              ],
            },
          ],
        },
        outline: { level: 2, label: 'このページの見出し' },
        docFooter: { prev: '前へ', next: '次へ' },
        sidebarMenuLabel: '書籍メニュー',
        returnToTopLabel: 'トップへ戻る',
        footer: {
          message: 'PI / TECHNICAL LIBRARY',
          copyright: '日本語完全版 · Pi Agent · Pi Durable · Pi Roam (v1.11.0)',
        },
      },
    },
    ko: {
      label: '한국어',
      lang: 'ko-KR',
      link: '/ko/',
      title: 'Pi · 기술 라이브러리',
      description: 'Pi Agent / Pi Durable / Pi Roam (v1.11.0) 인터랙티브 Zero-to-Hero 기술 가이드.',
      themeConfig: {
        siteTitle: 'Pi / 기술 라이브러리',
        langMenuLabel: '언어 변경',
        nav: [
          { text: '라이브러리', link: '/ko/' },
          { text: 'Pi Agent', link: '/ko/pi-agent/' },
          { text: 'Pi Durable', link: '/ko/pi-durable/' },
          { text: 'Pi Roam', link: '/ko/pi-roam/' },
          { text: '변경 이력', link: '/ko/changelog' },
          { text: '기여 가이드', link: '/ko/contributing' },
        ],
        sidebar: {
          '/ko/pi-agent/': [
            {
              text: 'PI AGENT · v1.11.0',
              items: [
                { text: '도서 개요', link: '/ko/pi-agent/' },
                { text: '00 · Zero to Hero (60줄 Mini-Pi)', link: '/ko/pi-agent/zero-to-hero' },
              ],
            },
            {
              text: '핵심 아키텍처',
              items: [
                { text: '01 · 모노레포와 프롬프트 수명 주기', link: '/ko/pi-agent/ch01/monorepo' },
                { text: '02.1 · 스트리밍과 크로스 프로바이더 Wire API', link: '/ko/pi-agent/ch02/streaming-and-wire-apis' },
                { text: '02.2 · 인증, 비용, 재시도 및 오버플로', link: '/ko/pi-agent/ch02/auth-cost-retries' },
                { text: '03 · 중첩 runLoop과 agent_settled', link: '/ko/pi-agent/ch03/agent-loop' },
                { text: '04 · 시스템 프롬프트, 도구, JSONL 및 압축', link: '/ko/pi-agent/ch04/coding-agent-core' },
              ],
            },
            {
              text: '확장, 샌드박스 및 v1.11',
              items: [
                { text: '05 · 설정, 프로젝트 신뢰 및 확장 기능', link: '/ko/pi-agent/ch05/config-trust-extensions' },
                { text: '06 · MCP, Codemode 및 pi-tui', link: '/ko/pi-agent/ch06/mcp-codemode-tui' },
                { text: '07 · 보안, 텔레메트리 및 평가', link: '/ko/pi-agent/ch07/security-telemetry' },
                { text: '08 · pi-schema와 Gondolin 격리', link: '/ko/pi-agent/ch08/v111-pi-schema-gondolin' },
              ],
            },
          ],
          '/ko/pi-durable/': [
            {
              text: 'PI DURABLE · v1.11.0',
              items: [
                { text: '도서 개요', link: '/ko/pi-durable/' },
                { text: '00 · Zero to Hero (SIGKILL 생존기)', link: '/ko/pi-durable/zero-to-hero' },
              ],
            },
            {
              text: 'Durable 코어 엔진',
              items: [
                { text: '01 · 원자 커밋 게이트와 17-커밋 턴', link: '/ko/pi-durable/ch01/atomic-commit-gate' },
                { text: '02 · 변경 큐, 그룹 커밋 및 장애 처리', link: '/ko/pi-durable/ch02/mutation-queue-failures' },
                { text: '03 · Transcript와 10가지 컨텍스트 규칙', link: '/ko/pi-durable/ch03/conversations-context' },
                { text: '04 · 문서, Base+Delta 및 Fork asOf', link: '/ko/pi-durable/ch04/documents-revisions' },
                { text: '05 · 6상태 태스크, sleeping 및 시그널', link: '/ko/pi-durable/ch05/tasks-sleeping-signals' },
                { text: '06 · 실행, 이중 리플레이 및 압축', link: '/ko/pi-durable/ch06/runs-replay-compaction' },
              ],
            },
            {
              text: '확장, 스토리지 및 원격 실행',
              items: [
                { text: '07 · 확장, 에이전트 및 서브에이전트', link: '/ko/pi-durable/ch07/extensions-agents-subagents' },
                { text: '08 · 관측, Transcript 및 이벤트 병합', link: '/ko/pi-durable/ch08/observation-transcript' },
                { text: '09 · SQLite, JSONL 및 StoreStorage', link: '/ko/pi-durable/ch09/storage-backends' },
                { text: '11 · Chord v2 통합과 Rust pi-env 데몬', link: '/ko/pi-durable/ch11/chord-and-pi-env' },
              ],
            },
          ],
          '/ko/pi-roam/': [
            {
              text: 'PI ROAM · v1.11.0',
              items: [
                { text: '도서 개요', link: '/ko/pi-roam/' },
                { text: '00 · Zero to Hero (1인 1 Pi)', link: '/ko/pi-roam/zero-to-hero' },
              ],
            },
            {
              text: 'Agentic OS 아키텍처',
              items: [
                { text: '01 · Chord v2, Wire v5 K=2 및 핫 리로드', link: '/ko/pi-roam/ch01/chord-runtime' },
                { text: '02 · 55 MiB 워커, 제로 쿠키 및 Radius', link: '/ko/pi-roam/ch02/topology-security-radius' },
                { text: '03 · Things, World 엔진 및 Rule (c)', link: '/ko/pi-roam/ch03/things-and-world' },
                { text: '04 · 세션, 하네스 및 Code Mode', link: '/ko/pi-roam/ch04/sessions-harness-codemode' },
                { text: '05 · 3-Facet 플러그인과 Apply 루프', link: '/ko/pi-roam/ch05/plugins-and-apply' },
                { text: '06 · 페이지 호스트, HTML 위젯 및 터미널', link: '/ko/pi-roam/ch06/apps-widgets-terminals' },
                { text: 'R · CLI, 44개 내장 플러그인 및 성능 예산', link: '/ko/pi-roam/reference/cli-plugins-budgets' },
              ],
            },
          ],
        },
        outline: { level: 2, label: '이 페이지 목차' },
        docFooter: { prev: '이전', next: '다음' },
        sidebarMenuLabel: '도서 메뉴',
        returnToTopLabel: '맨 위로',
        footer: {
          message: 'PI / TECHNICAL LIBRARY',
          copyright: '한국어 완역판 · Pi Agent · Pi Durable · Pi Roam (v1.11.0)',
        },
      },
    },
  },
})
