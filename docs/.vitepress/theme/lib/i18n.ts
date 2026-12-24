import { computed, type ComputedRef } from 'vue'
import { useData } from 'vitepress'
import { mapRouteToLocale } from './locale-routes'

export type SiteLocale = 'en' | 'zh-CN' | 'ja' | 'ko'

export function normalizeLocale(lang?: string): SiteLocale {
  const lower = (lang || 'en').toLowerCase()
  if (lower.startsWith('zh')) return 'zh-CN'
  if (lower.startsWith('ja')) return 'ja'
  if (lower.startsWith('ko')) return 'ko'
  return 'en'
}

export function localePrefix(locale: SiteLocale): string {
  return locale === 'en' ? '' : `/${locale}`
}

export interface UiStrings {
  readonly localeLabel: string
  readonly eyebrow: string
  readonly heroTitle: string
  readonly heroSubtitle: string
  readonly heroCaption: string
  readonly zthSectionEyebrow: string
  readonly zthSectionTitle: string
  readonly zthSectionLead: string
  readonly enterReading: string
  readonly libraryStats: string
  readonly librarySourceNote: string
  readonly searchTrigger: string
  readonly searchAria: string
  readonly searchTitle: string
  readonly searchDesc: string
  readonly searchPlaceholder: string
  readonly searchEmpty: string
  readonly searchGroupLabs: string
  readonly searchGroupGlossary: string
  readonly searchGroupSections: string
  readonly searchGroupFigures: string
  readonly close: string
  readonly agentTrigger: string
  readonly agentAria: string
  readonly agentTitle: string
  readonly agentDescPrefix: string
  readonly agentDescSuffix: string
  readonly agentRefresh: string
  readonly agentCopy: string
  readonly agentCopied: string
  readonly hideSidebar: string
  readonly showSidebar: string
  readonly toggleSidebarAria: string
  readonly hideOutline: string
  readonly showOutline: string
  readonly toggleOutlineAria: string
  readonly labModeInteractive: string
  readonly labModeStatic: string
  readonly fullWidthOn: string
  readonly fullWidthOff: string
  readonly readSourceText: string
  readonly sourcesLabel: string
  readonly tableDefaultTitle: string
  readonly tableControlsAria: string
  readonly tableReset: string
  readonly tableExpand: string
  readonly tableRestore: string
  readonly tableRowsUnit: string
  readonly tableInstruction: string
  readonly tableShowAllPrefix: string
  readonly tableShowAllSuffix: string
  readonly tableCollapse: string
  readonly tableColumnPrefix: string
  readonly tableColumnSuffix: string
  readonly tableResizeAriaPrefix: string
  readonly tableResizeAriaSuffix: string
  readonly tableResizeHint: string
  readonly tableAnnounceWidthPrefix: string
  readonly tableAnnounceWidthMid: string
  readonly tableAnnounceWidthSuffix: string
  readonly tableAnnounceReset: string
  readonly tableAnnounceExpanded: string
  readonly tableAnnounceRestored: string
  readonly figureSelectHint: string
  readonly figureSelectHintShort: string
  readonly figureZoomToggleAria: string
  readonly figureZoomFit: string
  readonly figureZoomNative: string
  readonly figureVectorAriaSuffix: string
  readonly figureLoadVector: string
  readonly figureMissingPrefix: string
  readonly figureMissingSuffix: string
  readonly figureCrashBefore: string
  readonly figureCrashLine: string
  readonly figureCrashAfter: string
  readonly labMissingPrefix: string
  readonly labMissingSuffix: string
  readonly supplementOverflowAria: string
  readonly glossaryHeader: string
  readonly glossarySourceLabel: string
  readonly book1Title: string
  readonly book1Subtitle: string
  readonly book1Desc: string
  readonly book1Status: string
  readonly book2Title: string
  readonly book2Subtitle: string
  readonly book2Desc: string
  readonly book2Status: string
  readonly book3Title: string
  readonly book3Subtitle: string
  readonly book3Desc: string
  readonly book3Status: string
  readonly coverFooterLeft: string
  readonly coverFooterRight: string
  readonly changelogLink: string
  readonly contributingLink: string
}

const MESSAGES: Record<SiteLocale, UiStrings> = {
  en: {
    localeLabel: 'English',
    eyebrow: 'PI / TECHNICAL LIBRARY · v1.11.0 · ZERO TO HERO',
    heroTitle: 'Pi Technical Library',
    heroSubtitle: 'Understand coding agents from first principles — from a 15-line stream to a personal agentic OS.',
    heroCaption: 'Choose a book below or walk the 6-stage Zero-to-Hero evolution lab. Press Ctrl/⌘ + K to jump to any lesson, interactive lab, or concept.',
    zthSectionEyebrow: 'ZERO TO HERO · BUILD-IT-YOURSELF EVOLUTION',
    zthSectionTitle: 'From 15 Lines of Streaming to One Pi per Person',
    zthSectionLead: 'Start with the simplest working code, inject a real production failure, and watch the exact Pi v1.11.0 mechanism that fixes it.',
    enterReading: 'Start reading',
    libraryStats: '03 Books · 28 Interactive Labs · 4 Languages',
    librarySourceNote: 'Source-verified against Pi Monorepo v1.11.0 (a6f957f)',
    searchTrigger: 'Search',
    searchAria: 'Search all books, chapters, figures, and interactive labs',
    searchTitle: 'Pi Technical Library Search',
    searchDesc: 'Jump across Pi Agent, Pi Durable, and Pi Roam chapters, interactive labs, diagrams, and core terms.',
    searchPlaceholder: 'Search lessons, labs (3.1 / D.5.3 / R.1 / Z.0), runLoop, Chord, pi-env, pi-schema…',
    searchEmpty: 'No matching lessons, figures, or terms found.',
    searchGroupLabs: 'Interactive Labs',
    searchGroupGlossary: 'Core Glossary',
    searchGroupSections: 'Chapters & Lessons',
    searchGroupFigures: 'Figure Index',
    close: 'Close',
    agentTrigger: 'Agent View',
    agentAria: 'Open WebMCP Agent Snapshot Drawer',
    agentTitle: 'WebMCP Agent View (snapshot)',
    agentDescPrefix: 'Structured controls exposed on this page to browser agents (',
    agentDescSuffix: ' active controls), operable via snapshot / query / act.',
    agentRefresh: 'Refresh Snapshot',
    agentCopy: 'Copy JSON',
    agentCopied: 'Copied JSON',
    hideSidebar: 'Hide Menu',
    showSidebar: 'Show Menu',
    toggleSidebarAria: 'Toggle left book navigation sidebar',
    hideOutline: 'Hide Outline',
    showOutline: 'Show Outline',
    toggleOutlineAria: 'Toggle right page outline',
    labModeInteractive: 'Interactive Lab',
    labModeStatic: 'Static Diagram',
    fullWidthOn: 'Restore Sidebars',
    fullWidthOff: 'Full Width',
    readSourceText: 'Read diagram text',
    sourcesLabel: 'Sources & References',
    tableDefaultTitle: 'Data table',
    tableControlsAria: 'controls',
    tableReset: 'Reset widths',
    tableExpand: 'Expand table',
    tableRestore: 'Restore view',
    tableRowsUnit: 'rows',
    tableInstruction: 'Columns fit the viewport automatically; drag column borders or focus and use ← / → to resize.',
    tableShowAllPrefix: 'Show all ',
    tableShowAllSuffix: ' rows',
    tableCollapse: 'Collapse table',
    tableColumnPrefix: 'Column ',
    tableColumnSuffix: '',
    tableResizeAriaPrefix: 'Resize column “',
    tableResizeAriaSuffix: '”',
    tableResizeHint: 'Drag to resize column; arrow keys to fine-tune; Home/End for min/max width',
    tableAnnounceWidthPrefix: 'Column ',
    tableAnnounceWidthMid: ' width ',
    tableAnnounceWidthSuffix: ' px',
    tableAnnounceReset: 'Column widths reset to automatic fit',
    tableAnnounceExpanded: 'Table expanded to wide view',
    tableAnnounceRestored: 'Table restored to standard view',
    figureSelectHint: 'Select a node to inspect details · Use arrow keys to switch',
    figureSelectHintShort: 'Structure matches the original manual. Select a node to inspect or switch with arrow keys.',
    figureZoomToggleAria: 'Toggle native 1:1 scale',
    figureZoomFit: 'Fit page width',
    figureZoomNative: '1:1 Native',
    figureVectorAriaSuffix: ', vector diagram',
    figureLoadVector: 'Load vector structure diagram',
    figureMissingPrefix: 'Figure ',
    figureMissingSuffix: ' is not loaded yet.',
    figureCrashBefore: 'deploy executed steps 1–6 / 10 with committed progress; fetch_report (replay: "safe") is running concurrently.',
    figureCrashLine: 'SIGKILL / Process killed',
    figureCrashAfter: 'New process reads persisted checkpoints: deploy (unsafe) keeps 6 committed lines and synthesizes interrupted; fetch_report (safe) safely reruns from scratch with zero conversation loss.',
    labMissingPrefix: 'Interactive lab ',
    labMissingSuffix: ' is not registered.',
    supplementOverflowAria: 'Interactive Lab: Failure Triage & Tiered Pricing Cliff',
    glossaryHeader: 'Core Concepts (hover or focus to inspect)',
    glossarySourceLabel: 'Source:',
    book1Title: 'Pi Agent',
    book1Subtitle: 'ZERO TO HERO · v1.11.0',
    book1Desc: 'Build a coding agent from scratch: streaming APIs, runLoop, steering queues, JSONL trees, compaction, pi-schema, MCP, Codemode, and Gondolin.',
    book1Status: 'Zero-to-Hero Lesson 0 + 8 Chapters · 11 Interactive Labs',
    book2Title: 'Pi Durable',
    book2Subtitle: 'CRASH-SAFE ENGINE · v1.11.0',
    book2Desc: 'Survive any SIGKILL: atomic commit gates, 6-state sleeping/signal tasks, side-effect sandwiches, group/deferred commits, Chord StoreStorage, and pi-env.',
    book2Status: 'Zero-to-Hero Lesson 0 + 11 Chapters · 12 Interactive Labs',
    book3Title: 'Pi Roam',
    book3Subtitle: 'AGENTIC OS · v1.11.0',
    book3Desc: 'One Pi per person: Chord v2 4-phase hot reload, 55 MiB isolated workers, zero-cookie auth, Things/World engine, sandboxed HTML widgets, and persistent PTYs.',
    book3Status: 'Zero-to-Hero Lesson 0 + 6 Chapters · 4 Interactive Labs',
    coverFooterLeft: 'SYSTEMS · INTERFACES · CODE',
    coverFooterRight: 'English Edition',
    changelogLink: 'Changelog',
    contributingLink: 'Contribute & Translate',
  },
  'zh-CN': {
    localeLabel: '简体中文',
    eyebrow: 'PI / 技术文库 · v1.11.0 · ZERO TO HERO',
    heroTitle: '技术文库',
    heroSubtitle: '从零到精通，沿着真实源码读懂现代智能体系统。',
    heroCaption: '先体验下方 Zero-to-Hero 六阶段演进实验，或选择一本书开始深入；按 Ctrl/⌘ + K 可跨三本书直达章节与交互实验室。',
    zthSectionEyebrow: 'ZERO TO HERO · 从零手搓渐进路线',
    zthSectionTitle: '从 15 行流式请求到“一人一台 Pi”',
    zthSectionLead: '从最简单的可运行代码出发，亲手注入真实生产故障，再看 Pi v1.11.0 用哪一个最小原语根治它。',
    enterReading: '进入阅读',
    libraryStats: '03 本书籍 · 28 个交互实验室 · 4 种语言',
    librarySourceNote: '源码全面对齐 Pi Monorepo v1.11.0（a6f957f）',
    searchTrigger: '检索文库',
    searchAria: '检索全站章节、图解与交互实验室',
    searchTitle: 'Pi 技术文库全局检索',
    searchDesc: '跨 Pi Agent、Pi Durable、Pi Roam 快速定位章节、交互实验室、原书图解编号与核心术语。',
    searchPlaceholder: '搜索章节、实验室（3.1 / D.5.3 / R.1 / Z.0）、runLoop、Chord、pi-env、pi-schema…',
    searchEmpty: '未找到匹配的章节、图解或术语。',
    searchGroupLabs: '交互实验室',
    searchGroupGlossary: '核心术语速查',
    searchGroupSections: '全书章节',
    searchGroupFigures: '原书图解索引',
    close: '关闭',
    agentTrigger: 'Agent 视图',
    agentAria: '打开 WebMCP Agent 视图透视抽屉',
    agentTitle: 'WebMCP Agent 视图（snapshot）',
    agentDescPrefix: '当前页面向浏览器 Agent 暴露的结构化控件树（',
    agentDescSuffix: ' 个活跃组件），可通过 snapshot / query / act 操控。',
    agentRefresh: '刷新快照',
    agentCopy: '复制快照 JSON',
    agentCopied: '已复制 JSON',
    hideSidebar: '收起目录',
    showSidebar: '显示目录',
    toggleSidebarAria: '切换左侧书籍目录',
    hideOutline: '收起大纲',
    showOutline: '显示大纲',
    toggleOutlineAria: '切换右侧本页大纲',
    labModeInteractive: '交互实验室',
    labModeStatic: '静态原图结构',
    fullWidthOn: '恢复侧栏',
    fullWidthOff: '全宽阅读',
    readSourceText: '读取图中文字',
    sourcesLabel: '来源与源码出处',
    tableDefaultTitle: '数据表',
    tableControlsAria: '表格控制',
    tableReset: '重置列宽',
    tableExpand: '展开表格',
    tableRestore: '恢复视图',
    tableRowsUnit: '行',
    tableInstruction: '列宽随窗口自适应；拖动表头边线或聚焦后按 ← / → 可手动微调。',
    tableShowAllPrefix: '显示全部 ',
    tableShowAllSuffix: ' 行',
    tableCollapse: '收起长表',
    tableColumnPrefix: '第',
    tableColumnSuffix: '列',
    tableResizeAriaPrefix: '调整“',
    tableResizeAriaSuffix: '”列宽',
    tableResizeHint: '拖动调整列宽；方向键微调；Home/End 最窄/最宽',
    tableAnnounceWidthPrefix: '第 ',
    tableAnnounceWidthMid: ' 列宽度 ',
    tableAnnounceWidthSuffix: ' 像素',
    tableAnnounceReset: '已重置为自适应列宽',
    tableAnnounceExpanded: '表格已拓展至宽视图',
    tableAnnounceRestored: '表格已恢复常规视图',
    figureSelectHint: '选择图中节点查看说明 · 方向键切换',
    figureSelectHintShort: '图中结构与原书对应。选择节点可逐项阅读，方向键可快速切换。',
    figureZoomToggleAria: '切换原比例缩放',
    figureZoomFit: '适应页面宽度',
    figureZoomNative: '1:1 原比例',
    figureVectorAriaSuffix: '，矢量结构图',
    figureLoadVector: '加载原书矢量结构图',
    figureMissingPrefix: '图示 ',
    figureMissingSuffix: ' 尚未加载。',
    figureCrashBefore: 'deploy 工具已执行第 1–6 / 10 步并分批提交进度日志；fetch_report（replay: "safe"）同步运行中。',
    figureCrashLine: 'SIGKILL / 进程强杀',
    figureCrashAfter: '新进程读取持久化检查点：deploy（unsafe）保留 6 行输出并合成 interrupted；fetch_report（safe）安全从头重跑，对话零丢失。',
    labMissingPrefix: '交互实验室 ',
    labMissingSuffix: ' 尚未注册。',
    supplementOverflowAria: '交互实验室：故障分诊与阶梯计费悬崖',
    glossaryHeader: '核心概念速览（悬停或聚焦预览）',
    glossarySourceLabel: '源码位置：',
    book1Title: 'Pi Agent',
    book1Subtitle: 'ZERO TO HERO · v1.11.0',
    book1Desc: '从 60 行工具循环到完整编码智能体：流式协议、双队列、JSONL 树、压缩、pi-schema、MCP、Codemode 与 Gondolin。',
    book1Status: 'Zero-to-Hero 起步课 + 8 章完整手册 · 11 个交互实验室',
    book2Title: 'Pi Durable',
    book2Subtitle: 'CRASH-SAFE ENGINE · v1.11.0',
    book2Desc: '经受任意 SIGKILL：原子提交闸门、6 态休眠与信号、副作用三明治、组提交/延迟提交、Chord 集成与 pi-env 远程守护。',
    book2Status: 'Zero-to-Hero 起步课 + 11 章完整手册 · 12 个交互实验室',
    book3Title: 'Pi Roam',
    book3Subtitle: 'AGENTIC OS · v1.11.0',
    book3Desc: '一人一台 Pi：Chord 四阶段热重载、55 MiB 隔离 Worker、零 Cookie 认证、Things/World 权限引擎、沙箱 Widgets 与持久终端。',
    book3Status: 'Zero-to-Hero 起步课 + 6 章完整手册 · 4 个交互实验室',
    coverFooterLeft: '系统 · 接口 · 实践',
    coverFooterRight: '简体中文完整版',
    changelogLink: '更新日志',
    contributingLink: '参与翻译与共建',
  },
  ja: {
    localeLabel: '日本語',
    eyebrow: 'PI / 技術ライブラリ · v1.11.0 · ZERO TO HERO',
    heroTitle: 'Pi 技術ライブラリ',
    heroSubtitle: '15 行のストリーム呼び出しから個人用エージェント OS まで、ソースコードで仕組みを掴む。',
    heroCaption: '下の Zero-to-Hero 6 段階ラボで設計の必然性を体験するか、3 冊のガイドから学び始めてください（Ctrl/⌘ + K で横断検索）。',
    zthSectionEyebrow: 'ZERO TO HERO · 段階的ビルドアップ',
    zthSectionTitle: '15 行の最小コードから「一人一台の Pi」へ',
    zthSectionLead: '最小実装から始めて実運用の障害を注入し、Pi v1.11.0 がどの仕組みで解決するかを一歩ずつ確認します。',
    enterReading: '読み始める',
    libraryStats: '全 3 冊 · 28 個の対話ラボ · 4 言語対応',
    librarySourceNote: 'Pi Monorepo v1.11.0 (a6f957f) ソース準拠',
    searchTrigger: '検索',
    searchAria: 'すべての章・図解・対話ラボを検索',
    searchTitle: 'Pi 技術ライブラリ横断検索',
    searchDesc: 'Pi Agent / Pi Durable / Pi Roam のレッスン、対話ラボ、用語を素早く検索できます。',
    searchPlaceholder: 'レッスン・ラボ（3.1 / D.5.3 / R.1 / Z.0）・Chord・pi-env を検索…',
    searchEmpty: '一致するページや用語が見つかりません。',
    searchGroupLabs: '対話ラボ',
    searchGroupGlossary: '主要用語',
    searchGroupSections: '章・レッスン',
    searchGroupFigures: '図解インデックス',
    close: '閉じる',
    agentTrigger: 'Agent ビュー',
    agentAria: 'WebMCP Agent スナップショットドロワーを開く',
    agentTitle: 'WebMCP Agent ビュー (snapshot)',
    agentDescPrefix: 'このページがブラウザ Agent に公開している構造化コントロール（',
    agentDescSuffix: ' 件）を snapshot / query / act で確認できます。',
    agentRefresh: '再取得',
    agentCopy: 'JSON をコピー',
    agentCopied: 'コピー済み',
    hideSidebar: '目次を隠す',
    showSidebar: '目次を表示',
    toggleSidebarAria: '左側の書籍サイドバーを切り替え',
    hideOutline: '見出しを隠す',
    showOutline: '見出しを表示',
    toggleOutlineAria: '右側のページ見出しを切り替え',
    labModeInteractive: '対話ラボ',
    labModeStatic: '静的図解',
    fullWidthOn: 'サイドバー復帰',
    fullWidthOff: '全幅表示',
    readSourceText: '図中テキストを表示',
    sourcesLabel: 'ソース・出典',
    tableDefaultTitle: 'データ表',
    tableControlsAria: '表の操作',
    tableReset: '列幅をリセット',
    tableExpand: '表を広げる',
    tableRestore: '元の幅に戻す',
    tableRowsUnit: '行',
    tableInstruction: '列幅は画面幅に自動調整されます。境界ドラッグまたは ← / → キーで微調整できます。',
    tableShowAllPrefix: '全 ',
    tableShowAllSuffix: ' 行を表示',
    tableCollapse: '折りたたむ',
    tableColumnPrefix: '第 ',
    tableColumnSuffix: ' 列',
    tableResizeAriaPrefix: '列「',
    tableResizeAriaSuffix: '」の幅を調整',
    tableResizeHint: 'ドラッグで列幅調整・矢印キーで微調整・Home/End で最小/最大幅',
    tableAnnounceWidthPrefix: '第 ',
    tableAnnounceWidthMid: ' 列の幅 ',
    tableAnnounceWidthSuffix: ' px',
    tableAnnounceReset: '列幅を自動調整にリセットしました',
    tableAnnounceExpanded: '表をワイド表示に広げました',
    tableAnnounceRestored: '表を標準表示に戻しました',
    figureSelectHint: 'ノードを選択して詳細を確認 · 矢印キーで切替',
    figureSelectHintShort: '原書の構造に対応しています。ノードを選択するか矢印キーで順に表示できます。',
    figureZoomToggleAria: '1:1 原寸表示を切り替え',
    figureZoomFit: 'ページ幅に合わせる',
    figureZoomNative: '1:1 原寸',
    figureVectorAriaSuffix: '、ベクター構造図',
    figureLoadVector: '原書ベクター構造図を読み込む',
    figureMissingPrefix: '図解 ',
    figureMissingSuffix: ' はまだ読み込まれていません。',
    figureCrashBefore: 'deploy は 1〜6 / 10 ステップの進捗を永続化済み、fetch_report（replay: "safe"）が並行実行中です。',
    figureCrashLine: 'SIGKILL / プロセス強制終了',
    figureCrashAfter: '再起動後にチェックポイントを読み込み、deploy（unsafe）は確定済み 6 行を保持して interrupted を合成、fetch_report（safe）は安全に再実行します。',
    labMissingPrefix: '対話ラボ ',
    labMissingSuffix: ' は登録されていません。',
    supplementOverflowAria: '対話ラボ：障害分類と段階課金クリフ',
    glossaryHeader: '主要コンセプト（ホバーまたはフォーカスで確認）',
    glossarySourceLabel: 'ソース：',
    book1Title: 'Pi Agent',
    book1Subtitle: 'ZERO TO HERO · v1.11.0',
    book1Desc: '60 行のツールループから完全なコーディングエージェントへ：ストリーム API、キュー制御、JSONL ツリー、圧縮、pi-schema、MCP、Gondolin。',
    book1Status: 'Zero-to-Hero 入門 + 全 8 章ガイド · 11 個の対話ラボ',
    book2Title: 'Pi Durable',
    book2Subtitle: 'CRASH-SAFE ENGINE · v1.11.0',
    book2Desc: '任意の SIGKILL から無損失復旧：原子コミット、6 状態 sleeping/Signal、副作用サンドイッチ、グループコミット、Chord 統合、pi-env。',
    book2Status: 'Zero-to-Hero 入門 + 全 11 章ガイド · 12 個の対話ラボ',
    book3Title: 'Pi Roam',
    book3Subtitle: 'AGENTIC OS · v1.11.0',
    book3Desc: '一人一台の Pi：Chord 4 段階ホットリロード、55 MiB 分離 Worker、ゼロ Cookie 認証、Things/World 権限、HTML ウィジェット、永続 PTY。',
    book3Status: 'Zero-to-Hero 入門 + 全 6 章ガイド · 4 個の対話ラボ',
    coverFooterLeft: '設計 · 契約 · 実装',
    coverFooterRight: '日本語完全版',
    changelogLink: '変更履歴',
    contributingLink: '翻訳・コントリビュート',
  },
  ko: {
    localeLabel: '한국어',
    eyebrow: 'PI / 기술 라이브러리 · v1.11.0 · ZERO TO HERO',
    heroTitle: 'Pi 기술 라이브러리',
    heroSubtitle: '15줄 스트리밍 호출에서 개인용 에이전트 OS까지, 실제 소스 코드로 원리를 이해합니다.',
    heroCaption: '아래 Zero-to-Hero 6단계 진화 랩을 먼저 체험하거나 원하는 책을 선택하세요 (Ctrl/⌘ + K 통합 검색).',
    zthSectionEyebrow: 'ZERO TO HERO · 바닥부터 쌓아 올리는 아키텍처',
    zthSectionTitle: '15줄 코드에서 “1인 1 Pi” 플랫폼까지',
    zthSectionLead: '가장 단순한 코드로 시작해 실제 장애를 주입하고, Pi v1.11.0의 정확한 해결 메커니즘을 단계별로 확인합니다.',
    enterReading: '읽기 시작',
    libraryStats: '총 3권 · 28개 인터랙티브 랩 · 4개 언어',
    librarySourceNote: 'Pi Monorepo v1.11.0 (a6f957f) 소스 기준 검증',
    searchTrigger: '검색',
    searchAria: '전체 챕터, 다이어그램, 인터랙티브 랩 검색',
    searchTitle: 'Pi 기술 라이브러리 통합 검색',
    searchDesc: 'Pi Agent, Pi Durable, Pi Roam의 레슨, 인터랙티브 랩, 핵심 용어로 바로 이동합니다.',
    searchPlaceholder: '레슨, 랩 (3.1 / D.5.3 / R.1 / Z.0), runLoop, Chord, pi-env 검색…',
    searchEmpty: '일치하는 레슨이나 용어가 없습니다.',
    searchGroupLabs: '인터랙티브 랩',
    searchGroupGlossary: '핵심 용어',
    searchGroupSections: '챕터 및 레슨',
    searchGroupFigures: '도해 인덱스',
    close: '닫기',
    agentTrigger: 'Agent 뷰',
    agentAria: 'WebMCP Agent 스냅샷 드로어 열기',
    agentTitle: 'WebMCP Agent 뷰 (snapshot)',
    agentDescPrefix: '현재 페이지가 브라우저 Agent에 노출하는 구조화 컨트롤(',
    agentDescSuffix: '개)을 snapshot / query / act로 탐색할 수 있습니다.',
    agentRefresh: '새로고침',
    agentCopy: 'JSON 복사',
    agentCopied: '복사됨',
    hideSidebar: '목차 숨기기',
    showSidebar: '목차 표시',
    toggleSidebarAria: '왼쪽 도서 목차 사이드바 전환',
    hideOutline: '개요 숨기기',
    showOutline: '개요 표시',
    toggleOutlineAria: '오른쪽 페이지 개요 전환',
    labModeInteractive: '인터랙티브 랩',
    labModeStatic: '정적 다이어그램',
    fullWidthOn: '사이드바 복원',
    fullWidthOff: '전체 너비',
    readSourceText: '도해 텍스트 보기',
    sourcesLabel: '소스 및 출처',
    tableDefaultTitle: '데이터 표',
    tableControlsAria: '표 제어',
    tableReset: '열 너비 초기화',
    tableExpand: '표 넓히기',
    tableRestore: '기본 보기',
    tableRowsUnit: '행',
    tableInstruction: '열 너비가 화면에 맞게 자동 조정됩니다. 경계를 드래그하거나 ← / → 키로 조절할 수 있습니다.',
    tableShowAllPrefix: '전체 ',
    tableShowAllSuffix: '행 보기',
    tableCollapse: '표 접기',
    tableColumnPrefix: '',
    tableColumnSuffix: '번 열',
    tableResizeAriaPrefix: '“',
    tableResizeAriaSuffix: '” 열 너비 조절',
    tableResizeHint: '드래그하여 열 너비 조절 · 방향키로 미세 조정 · Home/End 최소/최대 너비',
    tableAnnounceWidthPrefix: '',
    tableAnnounceWidthMid: '번 열 너비 ',
    tableAnnounceWidthSuffix: 'px',
    tableAnnounceReset: '열 너비를 자동 맞춤으로 초기화했습니다',
    tableAnnounceExpanded: '표를 넓게 펼쳤습니다',
    tableAnnounceRestored: '표를 기본 너비로 복원했습니다',
    figureSelectHint: '노드를 선택해 설명 보기 · 방향키로 이동',
    figureSelectHintShort: '원본 매뉴얼 구조와 일치합니다. 노드를 선택하거나 방향키로 항목을 전환하세요.',
    figureZoomToggleAria: '1:1 원본 비율 전환',
    figureZoomFit: '페이지 너비 맞춤',
    figureZoomNative: '1:1 원본 비율',
    figureVectorAriaSuffix: ', 벡터 다이어그램',
    figureLoadVector: '원본 벡터 구조도 불러오기',
    figureMissingPrefix: '도해 ',
    figureMissingSuffix: '이(가) 아직 로드되지 않았습니다.',
    figureCrashBefore: 'deploy 도구가 1–6 / 10단계 진행 로그를 커밋했고, fetch_report(replay: "safe")가 병렬 실행 중입니다.',
    figureCrashLine: 'SIGKILL / 프로세스 강제 종료',
    figureCrashAfter: '새 프로세스가 영구 체크포인트를 읽어 deploy(unsafe)는 커밋된 6줄을 보존하며 interrupted를 합성하고, fetch_report(safe)는 처음부터 안전하게 재실행합니다.',
    labMissingPrefix: '인터랙티브 랩 ',
    labMissingSuffix: '이(가) 등록되지 않았습니다.',
    supplementOverflowAria: '인터랙티브 랩: 장애 분류 및 계단식 요금 절벽',
    glossaryHeader: '핵심 개념 빠른 보기 (마우스 오버 또는 포커스)',
    glossarySourceLabel: '소스:',
    book1Title: 'Pi Agent',
    book1Subtitle: 'ZERO TO HERO · v1.11.0',
    book1Desc: '60줄 도구 루프에서 완성형 코딩 에이전트까지: 스트리밍 API, 큐 제어, JSONL 트리, 압축, pi-schema, MCP, Codemode, Gondolin.',
    book1Status: 'Zero-to-Hero 입문 + 전 8장 가이드 · 11개 인터랙티브 랩',
    book2Title: 'Pi Durable',
    book2Subtitle: 'CRASH-SAFE ENGINE · v1.11.0',
    book2Desc: '임의의 SIGKILL에서도 무손실 복구: 원자 커밋, 6상태 sleeping/시그널, 부수효과 샌드위치, 그룹 커밋, Chord 통합, pi-env.',
    book2Status: 'Zero-to-Hero 입문 + 전 11장 가이드 · 12개 인터랙티브 랩',
    book3Title: 'Pi Roam',
    book3Subtitle: 'AGENTIC OS · v1.11.0',
    book3Desc: '1인 1 Pi: Chord 4단계 핫 리로드, 55 MiB 격리 Worker, 제로 쿠키 인증, Things/World 권한 엔진, 샌드박스 위젯, 영구 PTY.',
    book3Status: 'Zero-to-Hero 입문 + 전 6장 가이드 · 4개 인터랙티브 랩',
    coverFooterLeft: '시스템 · 인터페이스 · 구현',
    coverFooterRight: '한국어 완역판',
    changelogLink: '변경 이력',
    contributingLink: '번역 및 기여 가이드',
  },
}

export function useLocalizedCopy<T>(dict: Record<SiteLocale, T>): ComputedRef<T> {
  const { lang } = useData()
  return computed(() => dict[normalizeLocale(lang.value)])
}

export function useI18n() {
  const { lang } = useData()
  const locale = computed<SiteLocale>(() => normalizeLocale(lang.value))
  const t = computed<UiStrings>(() => MESSAGES[locale.value])
  const prefix = computed(() => localePrefix(locale.value))

  function localizePath(path: string): string {
    return mapRouteToLocale(path, locale.value)
  }

  return { locale, t, prefix, localizePath }
}
