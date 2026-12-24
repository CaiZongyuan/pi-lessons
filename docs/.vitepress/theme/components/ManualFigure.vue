<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Checkbox, CheckboxIndicator } from '@ui-sdk/vue/checkbox'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/vue/collapsible'
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/vue/segmented-control'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Toolbar, ToolbarButton } from '@ui-sdk/vue/toolbar'
import { cutEntries, getManualFigures, getPromptSections } from './figures'
import { safeFigureId } from '../lib/figure-loader'
import { useI18n, useLocalizedCopy, type SiteLocale } from '../lib/i18n'

type EditPresetKey = 'ok' | 'missing' | 'fuzzy-dup' | 'overlap' | 'noop'

interface ManualFigureCopy {
  supplementBadge: string
  customPreamble: string
  skillToolsAvailable: string
  promptRow1: string
  promptRow2: string
  notBuilt: string
  noReadBash: string
  builtOrderLabel: string
  seqScrollAria: string
  seqReturnNote: string
  editTestLabel: string
  editGroupAria: string
  editPresets: Record<EditPresetKey, { label: string; stopAt: number; verdict: string; tone: 'teal' | 'rose' | 'amber' }>
  onlyWritePath: string
  failReturn: string
  flowScrollAria: string
  treeLeafAria: string
  treeRunBranch: string
  treeReopen: string
  treeCurrentLeaf: string
  treeScrollAria: string
  treeHeaderNotInTree: string
  treeHeaderNotRoot: string
  treeSelectedEntry: string
  treeHeaderDetail: string
  treeRootSuffix: string
  treeLbExtra: string
  treeBsExtra: string
  treeBranchNote: string
  treeReopenNote: string
  cutSliderLabel: string
  cutThumbPrefix: string
  cutThumbMid: string
  cutThumbSuffix: string
  cutLegend: string
  cutKeptShort: string
  cutPrefixShort: string
  cutSummaryShort: string
  cutSummarySub: string
  cutPrefixSub: string
  cutKeptSub: string
  cutAlignedMsg: string
  cutValidPrefix: string
  cutSplitDetail: string
  cutUserStartDetail: string
  cutKeepTokensNote: string
  cardCustomLabel: string
  cardUntagged: string
  cardOptional: string
  cardTagged: string
  patchActionAria: string
  patchReplace: string
  patchRemove: string
  supportsMidConvo: string
  patchStep1: string
  patchStep2: string
  patchStep3: string
  patchUnchanged: string
  patchFullTextHint: string
  patchNullHint: string
  patchRemovedResult: string
  patchMidTrueHead: string
  patchMidFalseHead: string
  patchMidTrueBody: string
  patchMidFalseBody: string
  conversation: ReadonlyArray<readonly [string, string]>
  expPrevSummaryHead: string
  expPrevSummaryBody: string
  expMidHistoryHead: string
  expToSumHead: string
  expToSumBody: string
  expTurnPrefixHead: string
  expTurnPrefixBody: string
  expCutRule: string
  expKeptHead: string
  expKeptBody: string
  expGenHistHead: string
  expGenHistBody: string
  expGenPrefixHead: string
  expGenPrefixBody: string
  expAppendHead: string
  expAppendBody: string
  expSysSnapHead: string
  expSysSnapBody: string
  expNewSumHead: string
  expNewSumBody: string
  expLatestHead: string
  unitSection: string
  unitStep: string
  stepNavSuffix: string
  prevStep: string
  nextStep: string
  missingPrefix: string
  missingSuffix: string
}

const COPY: Record<SiteLocale, ManualFigureCopy> = {
  'zh-CN': {
    supplementBadge: '补充图解',
    customPreamble: '使用自定义 preamble',
    skillToolsAvailable: 'read 或 bash 可用',
    promptRow1: '1–4 · 默认提示词，或仅一个自定义 preamble',
    promptRow2: '5–9 · 始终考虑；为空时省略',
    notBuilt: '不构建',
    noReadBash: '无 read / bash，不加入',
    builtOrderLabel: '本例构建顺序',
    seqScrollAria: '六步时序图，可横向滚动',
    seqReturnNote: '← replayed sections · 后续同名分节覆盖之前的值',
    editTestLabel: '测试 edit 场景',
    editGroupAria: 'edit 工具 6 闸门测试场景',
    editPresets: {
      ok: { label: '正常精确替换', stopAt: 5, verdict: '通过全部 6 道闸门：精确命中唯一片段，无重叠，原样写入磁盘并返回统一 diff。', tone: 'teal' },
      missing: { label: '文件不存在 / 权限失败', stopAt: 0, verdict: '在闸门 1 提前终止：读取文件或权限检查失败，不会尝试匹配或写盘。', tone: 'rose' },
      'fuzzy-dup': { label: '精确唯一但模糊重复', stopAt: 3, verdict: '反直觉陷阱（闸门 4）：直引号 exact 只命中 1 次，但全文模糊规范化后与弯引号双胞胎冲突（命中 2 次），edit 拒绝写入！', tone: 'rose' },
      overlap: { label: '多段 edits 区间重叠', stopAt: 4, verdict: '在闸门 5 拦截：多个 edit 按位置排序后相邻区间重叠，报错引用的是排序后索引 edits[1] and edits[0]。', tone: 'rose' },
      noop: { label: '替换后内容零变化', stopAt: 4, verdict: '在闸门 5/6 拦截：应用替换后内容与原文件逐字节相同，返回无改动错误且不触碰文件 mtime。', tone: 'amber' },
    },
    onlyWritePath: '唯一写入路径',
    failReturn: '失败则返回',
    flowScrollAria: '流程图，可横向滚动',
    treeLeafAria: '树的叶指针状态',
    treeRunBranch: '执行 branch(u1)',
    treeReopen: '重新打开会话',
    treeCurrentLeaf: '当前叶节点：',
    treeScrollAria: '会话树，可横向滚动',
    treeHeaderNotInTree: '文件头，不属于树',
    treeHeaderNotRoot: '文件头 ≠ 树根',
    treeSelectedEntry: '所选条目：',
    treeHeaderDetail: '文件头不参与 parentId 链；首个 model_change 条目才是根。',
    treeRootSuffix: 'null（根节点）',
    treeLbExtra: '；targetId = a1。目标引用与父子关系是两回事。',
    treeBsExtra: '；fromId = lb。它从标签 lb 所在的分支离开，追加在 a2 之后。',
    treeBranchNote: 'branch(u1) 只移动内存中的叶指针，没有追加文件条目。此时退出，再打开仍会回到文件最后追加的 bs。',
    treeReopenNote: '重开时按文件顺序取最后一个条目作为叶节点，因此是第 10 行 bs。高亮显示 mc → u1 → a1 → u2 → a2 → bs。',
    cutSliderLabel: '选择候选切分条目（教学示意，不按实际 token 计量）',
    cutThumbPrefix: '候选切分条目（第 ',
    cutThumbMid: ' 项 ',
    cutThumbSuffix: '）',
    cutLegend: 'OLDEST → NEWEST · U 用户 · A 助手 · T 工具结果',
    cutKeptShort: '逐字保留',
    cutPrefixShort: '轮次前缀摘要',
    cutSummaryShort: '合并历史摘要',
    cutSummarySub: '合并入历史摘要',
    cutPrefixSub: '单独总结轮次开头',
    cutKeptSub: '从 firstKeptEntryId 起逐字保留',
    cutAlignedMsg: '候选是 toolResult，向后对齐到下一个有效条目。',
    cutValidPrefix: '有效切分点：#',
    cutSplitDetail: '切在轮次中途：从最近 user 到切分点之前的消息单独成为 turnPrefixMessages。调用和对应结果留在同一侧。',
    cutUserStartDetail: '切在 user 开始处：没有拆分轮次，turnPrefixMessages 为空。',
    cutKeepTokensNote: '实际算法先倒数估算 keepRecentTokens，再寻找有效切分点。',
    cardCustomLabel: '自定义分节',
    cardUntagged: '无标签',
    cardOptional: '可选',
    cardTagged: '带标签',
    patchActionAria: '系统分节补丁动作',
    patchReplace: '修改分节',
    patchRemove: '移除分节',
    supportsMidConvo: '模型支持中途系统消息',
    patchStep1: '① N 轮 · 原始消息保持不变',
    patchStep2: '② N+1 轮 · 在末尾追加补丁系统消息',
    patchStep3: '③ 重放后 · 同名分节后出现的覆盖先出现的',
    patchUnchanged: '原样，未重写',
    patchFullTextHint: '完整新文本，不是新增字符 “7”',
    patchNullHint: 'null 表示移除整个具名分节',
    patchRemovedResult: 'system 分节已移除',
    patchMidTrueHead: '支持中途系统消息：保留原位补丁',
    patchMidFalseHead: '默认 false：合并系统消息到开头',
    patchMidTrueBody: '原消息前缀逐字节不变，提供商已缓存的前缀仍然有效；末尾新增系统补丁。',
    patchMidFalseBody: 'collapseSystemMessages 把系统消息合并为开头一条。前缀发生变化，从本次请求起失去先前缓存前缀。',
    conversation: [
      ['用户', '实现一个排序函数'], ['助手', '好的 + 调用编辑工具'], ['工具结果', '编辑执行成功'], ['助手', '排序函数写好了'],
      ['用户', '再加个测试吧'], ['助手', '好的 + 调用 bash'], ['工具结果', 'bash 测试输出'], ['助手', '测试通过了'],
      ['用户', '部署一下'], ['助手', '好的 + 调用 bash'], ['工具结果', 'bash 部署输出'], ['助手', '部署完成'],
    ],
    expPrevSummaryHead: '之前压缩的摘要 · C prev',
    expPrevSummaryBody: '更早的历史已总结成摘要；模型看到的是摘要，而非原始消息。',
    expMidHistoryHead: '中间的历史消息',
    expToSumHead: 'messagesToSummarize · 合并入历史摘要',
    expToSumBody: '实现排序函数 → 编辑工具 → 排序函数写好了',
    expTurnPrefixHead: 'turnPrefixMessages · 被拆轮次的开头',
    expTurnPrefixBody: '再加个测试吧 → 助手调用 bash → 测试输出',
    expCutRule: '切分点：assistant “测试通过了”',
    expKeptHead: 'kept verbatim · 逐字保留',
    expKeptBody: '测试通过了 → 部署一下 → bash 部署 → 部署完成',
    expGenHistHead: '生成历史摘要',
    expGenHistBody: '把灰色部分并入上一份摘要，previousSummary 被替换。',
    expGenPrefixHead: '生成轮次前缀摘要',
    expGenPrefixBody: '把琥珀色部分按原始请求、目前进展、继续工作所需上下文单独总结。',
    expAppendHead: '追加新的压缩条目',
    expAppendBody: '摘要 + firstKeptEntryId + systemMessage 完整快照。原始 JSONL 一行都不改。',
    expSysSnapHead: '系统消息：完整提示词快照',
    expSysSnapBody: '所有分节、所有工具。由压缩条目携带快照，替代此前的原始系统消息。',
    expNewSumHead: '用户消息：新的 compactionSummary',
    expNewSumBody: '更新后的历史摘要 + 轮次前缀摘要。',
    expLatestHead: '最新消息：逐字保留',
    unitSection: '分节',
    unitStep: '步骤',
    stepNavSuffix: '步进导航',
    prevStep: '上一步',
    nextStep: '下一步',
    missingPrefix: '图解 ',
    missingSuffix: ' 暂无对应数据。',
  },
  en: {
    supplementBadge: 'SUPPLEMENT',
    customPreamble: 'Use custom preamble',
    skillToolsAvailable: 'read or bash available',
    promptRow1: '1–4 · Default prompt, or a single custom preamble',
    promptRow2: '5–9 · Always evaluated; omitted when empty',
    notBuilt: 'Omitted',
    noReadBash: 'No read / bash, skipped',
    builtOrderLabel: 'Built section order',
    seqScrollAria: 'Six-step sequence diagram, horizontally scrollable',
    seqReturnNote: '← replayed sections · later sections with the same name override earlier ones',
    editTestLabel: 'Test edit scenario',
    editGroupAria: 'edit tool 6-gate test scenarios',
    editPresets: {
      ok: { label: 'Clean exact match', stopAt: 5, verdict: 'Passes all 6 gates: unique exact hit, no overlaps, writes verbatim and returns unified diff.', tone: 'teal' },
      missing: { label: 'Missing file / permission error', stopAt: 0, verdict: 'Stops early at Gate 1: file read or permission check fails without matching or writing.', tone: 'rose' },
      'fuzzy-dup': { label: 'Exact-unique but fuzzy-duplicate', stopAt: 3, verdict: 'Counterintuitive trap (Gate 4): straight-quote exact match hits once, but fuzzy normalization collides with curly-quote twin (2 hits) and rejects the write!', tone: 'rose' },
      overlap: { label: 'Overlapping multi-edit spans', stopAt: 4, verdict: 'Blocked at Gate 5: adjacent spans overlap after offset sorting; error cites sorted indices edits[1] and edits[0].', tone: 'rose' },
      noop: { label: 'Zero byte change after replace', stopAt: 4, verdict: 'Blocked at Gate 5/6: post-replacement bytes equal original file; returns no-op error without touching mtime.', tone: 'amber' },
    },
    onlyWritePath: 'Only write path',
    failReturn: 'Fail & return',
    flowScrollAria: 'Flow diagram, horizontally scrollable',
    treeLeafAria: 'Tree leaf pointer state',
    treeRunBranch: 'Run branch(u1)',
    treeReopen: 'Reopen session',
    treeCurrentLeaf: 'Active leaf:',
    treeScrollAria: 'Session tree, horizontally scrollable',
    treeHeaderNotInTree: 'file header, outside tree',
    treeHeaderNotRoot: 'File header ≠ Tree root',
    treeSelectedEntry: 'Selected entry: ',
    treeHeaderDetail: 'The file header does not join the parentId chain; the first model_change entry is the root.',
    treeRootSuffix: 'null (root)',
    treeLbExtra: '; targetId = a1. Target references and parent links are distinct.',
    treeBsExtra: '; fromId = lb. Leaves the branch containing label lb and appends under a2.',
    treeBranchNote: 'branch(u1) only moves the in-memory leaf pointer without appending to disk. Reopening still lands on the last appended entry bs.',
    treeReopenNote: 'Reopening selects the last entry in file order (line 10 bs) as active leaf. Highlighted path: mc → u1 → a1 → u2 → a2 → bs.',
    cutSliderLabel: 'Candidate cut entry (pedagogical illustration, not exact token counts)',
    cutThumbPrefix: 'Candidate cut entry (#',
    cutThumbMid: ' ',
    cutThumbSuffix: ')',
    cutLegend: 'OLDEST → NEWEST · U user · A assistant · T toolResult',
    cutKeptShort: 'kept verbatim',
    cutPrefixShort: 'turn prefix summary',
    cutSummaryShort: 'merged into history summary',
    cutSummarySub: 'Merged into history summary',
    cutPrefixSub: 'Summarized separately as turn prefix',
    cutKeptSub: 'Kept verbatim from firstKeptEntryId',
    cutAlignedMsg: 'Candidate is a toolResult—snapped forward to the next valid cut entry.',
    cutValidPrefix: 'Effective cut point: #',
    cutSplitDetail: 'Mid-turn cut: messages from the latest user to before the cut become turnPrefixMessages. Every toolCall stays paired with its toolResult.',
    cutUserStartDetail: 'Cut at user turn start: no split turn, turnPrefixMessages is empty.',
    cutKeepTokensNote: 'The real algorithm walks backward estimating keepRecentTokens before snapping to a valid cut.',
    cardCustomLabel: 'custom section',
    cardUntagged: 'Untagged',
    cardOptional: 'Optional',
    cardTagged: 'Tagged',
    patchActionAria: 'System section patch action',
    patchReplace: 'Replace section',
    patchRemove: 'Remove section',
    supportsMidConvo: 'Model supports mid-conversation system messages',
    patchStep1: '① Turn N · Original messages stay untouched',
    patchStep2: '② Turn N+1 · Append patch system message at tail',
    patchStep3: '③ After replay · Later section with same name overrides earlier',
    patchUnchanged: 'verbatim, untouched',
    patchFullTextHint: 'Full new text, not appended char "7"',
    patchNullHint: 'null removes the entire named section',
    patchRemovedResult: 'system section removed',
    patchMidTrueHead: 'Mid-convo system messages supported: patch stays in place',
    patchMidFalseHead: 'Default false: collapse system messages to head',
    patchMidTrueBody: 'Prior message prefix stays byte-identical so provider prompt cache remains warm; patch sits at the tail.',
    patchMidFalseBody: 'collapseSystemMessages merges system messages into index 0, shifting the prefix and invalidating the prior prompt cache.',
    conversation: [
      ['User', 'Implement a sort function'], ['Assistant', 'Sure + call edit tool'], ['ToolResult', 'edit succeeded'], ['Assistant', 'Sort function is ready'],
      ['User', 'Add tests too'], ['Assistant', 'Sure + call bash'], ['ToolResult', 'bash test output'], ['Assistant', 'Tests passed'],
      ['User', 'Deploy it'], ['Assistant', 'Sure + call bash'], ['ToolResult', 'bash deploy output'], ['Assistant', 'Deploy complete'],
    ],
    expPrevSummaryHead: 'Previous compaction summary · C prev',
    expPrevSummaryBody: 'Older history is already condensed into a summary; the model sees the summary instead of raw messages.',
    expMidHistoryHead: 'Intermediate conversation messages',
    expToSumHead: 'messagesToSummarize · merged into history summary',
    expToSumBody: 'Implement sort → edit tool → Sort function ready',
    expTurnPrefixHead: 'turnPrefixMessages · start of the split turn',
    expTurnPrefixBody: 'Add tests → Assistant calls bash → Test output',
    expCutRule: 'Cut point: assistant "Tests passed"',
    expKeptHead: 'kept verbatim',
    expKeptBody: 'Tests passed → Deploy it → bash deploy → Deploy complete',
    expGenHistHead: 'Generate history summary',
    expGenHistBody: 'Merges the gray span into the previous summary, replacing previousSummary.',
    expGenPrefixHead: 'Generate turn-prefix summary',
    expGenPrefixBody: 'Summarizes the amber span separately: original request, current progress, and context needed to continue.',
    expAppendHead: 'Append new compaction entry',
    expAppendBody: 'Summary + firstKeptEntryId + full systemMessage snapshot. Original JSONL lines stay untouched.',
    expSysSnapHead: 'System message: complete prompt snapshot',
    expSysSnapBody: 'All sections and tools carried by the compaction entry, replacing earlier raw system messages.',
    expNewSumHead: 'User message: new compactionSummary',
    expNewSumBody: 'Updated history summary + turn-prefix summary.',
    expLatestHead: 'Latest messages: kept verbatim',
    unitSection: 'Section',
    unitStep: 'Step',
    stepNavSuffix: 'step navigation',
    prevStep: 'Previous step',
    nextStep: 'Next step',
    missingPrefix: 'Figure ',
    missingSuffix: ' has no data available.',
  },
  ja: {
    supplementBadge: '補足図解',
    customPreamble: 'カスタム preamble を使用',
    skillToolsAvailable: 'read または bash が利用可能',
    promptRow1: '1–4 · 既定プロンプト、またはカスタム preamble のみ',
    promptRow2: '5–9 · 常に評価；空の場合は省略',
    notBuilt: '構築しない',
    noReadBash: 'read / bash なしのため省略',
    builtOrderLabel: 'この設定での構築順序',
    seqScrollAria: '6 段階シーケンス図（横スクロール可能）',
    seqReturnNote: '← replayed sections · 後出の同名節が前の値を上書き',
    editTestLabel: 'edit シナリオを検証',
    editGroupAria: 'edit ツール 6 ゲート検証シナリオ',
    editPresets: {
      ok: { label: '正常な完全一致置換', stopAt: 5, verdict: '全 6 ゲートを通過：一意な完全一致・重複なしで書き込み、unified diff を返します。', tone: 'teal' },
      missing: { label: 'ファイル不在 / 権限エラー', stopAt: 0, verdict: 'ゲート 1 で即終了：読み込みまたは権限検査に失敗し、照合も書き込みも行いません。', tone: 'rose' },
      'fuzzy-dup': { label: '完全一致は一意だが曖昧一致で重複', stopAt: 3, verdict: '直感に反する罠（ゲート 4）：直線引用符での完全一致は 1 件でも、曖昧正規化で曲がり引用符と衝突（2 件）し書き込みを拒否します！', tone: 'rose' },
      overlap: { label: '複数 edits の区間重複', stopAt: 4, verdict: 'ゲート 5 で遮断：オフセット順に並べた隣接区間が重複し、ソート後インデックス edits[1] and edits[0] を報告します。', tone: 'rose' },
      noop: { label: '置換後の変更ゼロ', stopAt: 4, verdict: 'ゲート 5/6 で遮断：置換後が元ファイルとバイト同一のため変更なしエラーを返し mtime も変えません。', tone: 'amber' },
    },
    onlyWritePath: '唯一の書込経路',
    failReturn: '失敗時は即返却',
    flowScrollAria: 'フロー図（横スクロール可能）',
    treeLeafAria: 'ツリーの葉ポインタ状態',
    treeRunBranch: 'branch(u1) を実行',
    treeReopen: 'セッションを再オープン',
    treeCurrentLeaf: '現在の葉ノード：',
    treeScrollAria: 'セッションツリー（横スクロール可能）',
    treeHeaderNotInTree: 'ファイルヘッダ（ツリー外）',
    treeHeaderNotRoot: 'ファイルヘッダ ≠ ツリーの根',
    treeSelectedEntry: '選択中の項目：',
    treeHeaderDetail: 'ファイルヘッダは parentId 連鎖に含まれません。最初の model_change が根です。',
    treeRootSuffix: 'null（根ノード）',
    treeLbExtra: '；targetId = a1。参照先と親子関係は別概念です。',
    treeBsExtra: '；fromId = lb。ラベル lb のブランチを離れて a2 の下に追記されます。',
    treeBranchNote: 'branch(u1) はメモリ上の葉ポインタのみを動かしディスクへ追記しません。再オープン時は最終行 bs に戻ります。',
    treeReopenNote: '再オープン時はファイル末尾の項目（10 行目 bs）が葉になります。強調パス：mc → u1 → a1 → u2 → a2 → bs。',
    cutSliderLabel: '候補カット項目を選択（教材イメージ・厳密なトークン計算ではありません）',
    cutThumbPrefix: '候補カット項目（#',
    cutThumbMid: ' ',
    cutThumbSuffix: '）',
    cutLegend: 'OLDEST → NEWEST · U ユーザー · A アシスタント · T ツール結果',
    cutKeptShort: '逐語保持',
    cutPrefixShort: 'ターン接頭辞要約',
    cutSummaryShort: '履歴要約へ統合',
    cutSummarySub: '履歴要約に統合',
    cutPrefixSub: 'ターン冒頭を別途要約',
    cutKeptSub: 'firstKeptEntryId 以降を逐語保持',
    cutAlignedMsg: '候補が toolResult のため、次の有効項目へ前方スナップしました。',
    cutValidPrefix: '有効カット点：#',
    cutSplitDetail: 'ターン途中での分割：直近 user からカット点直前までが独立した turnPrefixMessages になります。呼び出しと結果は同じ側に保たれます。',
    cutUserStartDetail: 'user 開始位置でのカット：ターン分割なし、turnPrefixMessages は空です。',
    cutKeepTokensNote: '実アルゴリズムでは末尾から keepRecentTokens を逆算してから有効カット点へ揃えます。',
    cardCustomLabel: 'カスタム節',
    cardUntagged: 'タグなし',
    cardOptional: '任意',
    cardTagged: 'タグ付き',
    patchActionAria: 'システム節パッチ操作',
    patchReplace: '節を変更',
    patchRemove: '節を削除',
    supportsMidConvo: 'モデルが途中システムメッセージに対応',
    patchStep1: '① N ターン · 元のメッセージは不変',
    patchStep2: '② N+1 ターン · 末尾にパッチ用システムメッセージを追記',
    patchStep3: '③ 再生後 · 後出の同名節が先出を上書き',
    patchUnchanged: '不変・書き換えなし',
    patchFullTextHint: '追加文字 "7" ではなく節の完全な新文字列',
    patchNullHint: 'null はその名前付き節全体を削除',
    patchRemovedResult: 'system 節を削除済み',
    patchMidTrueHead: '途中システムメッセージ対応：原位置パッチを保持',
    patchMidFalseHead: '既定 false：システムメッセージを先頭に統合',
    patchMidTrueBody: '既存メッセージ接頭辞がバイト単位で維持されるためプロンプトキャッシュが有効なまま末尾にパッチが付きます。',
    patchMidFalseBody: 'collapseSystemMessages が先頭 1 件へ統合するため接頭辞が変わり、このリクエストからキャッシュ接頭辞が失効します。',
    conversation: [
      ['ユーザー', 'ソート関数を実装して'], ['アシスタント', '了解＋edit ツール実行'], ['ツール結果', 'edit 成功'], ['アシスタント', 'ソート関数を実装しました'],
      ['ユーザー', 'テストも追加して'], ['アシスタント', '了解＋bash 実行'], ['ツール結果', 'bash テスト出力'], ['アシスタント', 'テストが通りました'],
      ['ユーザー', 'デプロイして'], ['アシスタント', '了解＋bash 実行'], ['ツール結果', 'bash デプロイ出力'], ['アシスタント', 'デプロイ完了'],
    ],
    expPrevSummaryHead: '前回の圧縮要約 · C prev',
    expPrevSummaryBody: 'それ以前の履歴はすでに要約済みで、モデルは生メッセージではなく要約を見ます。',
    expMidHistoryHead: '中間の会話メッセージ',
    expToSumHead: 'messagesToSummarize · 履歴要約へ統合',
    expToSumBody: 'ソート関数実装 → edit ツール → 実装完了',
    expTurnPrefixHead: 'turnPrefixMessages · 分割されたターンの冒頭',
    expTurnPrefixBody: 'テスト追加 → アシスタントが bash 実行 → テスト出力',
    expCutRule: 'カット点：assistant「テストが通りました」',
    expKeptHead: 'kept verbatim · 逐語保持',
    expKeptBody: 'テスト通過 → デプロイ指示 → bash デプロイ → 完了',
    expGenHistHead: '履歴要約を生成',
    expGenHistBody: '灰色部分を前回要約へ統合し、previousSummary を更新します。',
    expGenPrefixHead: 'ターン接頭辞要約を生成',
    expGenPrefixBody: '琥珀色部分を元の要求・進捗・続行に必要な文脈として別途要約します。',
    expAppendHead: '新しい圧縮エントリを追記',
    expAppendBody: '要約 + firstKeptEntryId + 完全な systemMessage スナップショット。既存 JSONL は不変です。',
    expSysSnapHead: 'システムメッセージ：完全プロンプトスナップショット',
    expSysSnapBody: '全節・全ツールを含む圧縮スナップショットが以前の元システムメッセージを置き換えます。',
    expNewSumHead: 'ユーザーメッセージ：新しい compactionSummary',
    expNewSumBody: '更新済み履歴要約 + ターン接頭辞要約。',
    expLatestHead: '最新メッセージ：逐語保持',
    unitSection: '節',
    unitStep: 'ステップ',
    stepNavSuffix: 'ステップ操作',
    prevStep: '前のステップ',
    nextStep: '次のステップ',
    missingPrefix: '図解 ',
    missingSuffix: ' のデータがありません。',
  },
  ko: {
    supplementBadge: '보충 도해',
    customPreamble: '사용자 지정 preamble 사용',
    skillToolsAvailable: 'read 또는 bash 사용 가능',
    promptRow1: '1–4 · 기본 프롬프트, 또는 사용자 지정 preamble 하나만',
    promptRow2: '5–9 · 항상 평가되며 비어 있으면 생략',
    notBuilt: '생성 안 함',
    noReadBash: 'read / bash 없음으로 생략',
    builtOrderLabel: '이 설정의 생성 순서',
    seqScrollAria: '6단계 시퀀스 다이어그램 (가로 스크롤 가능)',
    seqReturnNote: '← replayed sections · 뒤에 나온 동명 절이 이전 값을 덮어씀',
    editTestLabel: 'edit 시나리오 테스트',
    editGroupAria: 'edit 도구 6단계 게이트 테스트 시나리오',
    editPresets: {
      ok: { label: '정상 정확 치환', stopAt: 5, verdict: '6개 게이트 모두 통과: 유일한 정확 일치, 겹침 없음, 원본 그대로 기록하고 unified diff를 반환합니다.', tone: 'teal' },
      missing: { label: '파일 없음 / 권한 오류', stopAt: 0, verdict: '게이트 1에서 즉시 중단: 파일 읽기 또는 권한 확인에 실패해 매칭이나 쓰기를 시도하지 않습니다.', tone: 'rose' },
      'fuzzy-dup': { label: '정확 일치는 유일하나 퍼지 중복', stopAt: 3, verdict: '반직관적 함정(게이트 4): 직선 따옴표 정확 일치는 1회지만 퍼지 정규화 시 곡선 따옴표 쌍둥이와 충돌(2회)해 쓰기를 거부합니다!', tone: 'rose' },
      overlap: { label: '다중 edits 구간 겹침', stopAt: 4, verdict: '게이트 5에서 차단: 오프셋 정렬 후 인접 구간이 겹치며 오류는 정렬 후 인덱스 edits[1] and edits[0]을 인용합니다.', tone: 'rose' },
      noop: { label: '치환 후 바이트 변화 없음', stopAt: 4, verdict: '게이트 5/6에서 차단: 치환 결과가 원본과 바이트 단위로 같아 변경 없음 오류를 반환하고 mtime도 건드리지 않습니다.', tone: 'amber' },
    },
    onlyWritePath: '유일한 쓰기 경로',
    failReturn: '실패 시 즉시 반환',
    flowScrollAria: '흐름도 (가로 스크롤 가능)',
    treeLeafAria: '트리 리프 포인터 상태',
    treeRunBranch: 'branch(u1) 실행',
    treeReopen: '세션 다시 열기',
    treeCurrentLeaf: '현재 리프 노드:',
    treeScrollAria: '세션 트리 (가로 스크롤 가능)',
    treeHeaderNotInTree: '파일 헤더 (트리 외부)',
    treeHeaderNotRoot: '파일 헤더 ≠ 트리 루트',
    treeSelectedEntry: '선택된 항목: ',
    treeHeaderDetail: '파일 헤더는 parentId 체인에 참여하지 않으며 첫 model_change 항목이 루트입니다.',
    treeRootSuffix: 'null (루트 노드)',
    treeLbExtra: '; targetId = a1. 대상 참조와 부모-자식 관계는 별개입니다.',
    treeBsExtra: '; fromId = lb. 레이블 lb가 있는 분기를 떠나 a2 아래에 추가됩니다.',
    treeBranchNote: 'branch(u1)은 메모리 리프 포인터만 옮기고 파일에 쓰지 않습니다. 다시 열면 마지막 추가 항목인 bs로 돌아옵니다.',
    treeReopenNote: '다시 열면 파일 순서상 마지막 항목(10행 bs)이 리프가 됩니다. 강조 경로: mc → u1 → a1 → u2 → a2 → bs.',
    cutSliderLabel: '후보 분할 항목 선택 (학습용 예시이며 실제 토큰 계산은 아님)',
    cutThumbPrefix: '후보 분할 항목 (#',
    cutThumbMid: ' ',
    cutThumbSuffix: ')',
    cutLegend: 'OLDEST → NEWEST · U 사용자 · A 어시스턴트 · T 도구 결과',
    cutKeptShort: '원문 유지',
    cutPrefixShort: '턴 접두 요약',
    cutSummaryShort: '이력 요약 병합',
    cutSummarySub: '이력 요약으로 병합',
    cutPrefixSub: '턴 앞부분을 별도 요약',
    cutKeptSub: 'firstKeptEntryId부터 원문 그대로 유지',
    cutAlignedMsg: '후보가 toolResult이므로 다음 유효 분할 항목으로 앞당겨 맞췄습니다.',
    cutValidPrefix: '유효 분할 지점: #',
    cutSplitDetail: '턴 중간 분할: 최근 user부터 분할 지점 직전까지가 별도 turnPrefixMessages가 됩니다. 호출과 결과는 같은 편에 남습니다.',
    cutUserStartDetail: 'user 시작점 분할: 턴이 쪼개지지 않아 turnPrefixMessages가 비어 있습니다.',
    cutKeepTokensNote: '실제 알고리즘은 뒤에서부터 keepRecentTokens를 추정한 뒤 유효 분할 지점으로 맞춥니다.',
    cardCustomLabel: '사용자 지정 절',
    cardUntagged: '태그 없음',
    cardOptional: '선택',
    cardTagged: '태그 포함',
    patchActionAria: '시스템 절 패치 동작',
    patchReplace: '절 수정',
    patchRemove: '절 제거',
    supportsMidConvo: '모델이 대화 중간 시스템 메시지 지원',
    patchStep1: '① N턴 · 기존 메시지는 변경되지 않음',
    patchStep2: '② N+1턴 · 끝에 패치 시스템 메시지 추가',
    patchStep3: '③ 재생 후 · 뒤에 나온 동명 절이 앞 절을 덮어씀',
    patchUnchanged: '원본 유지, 미수정',
    patchFullTextHint: '추가된 문자 "7"이 아니라 절의 전체 새 텍스트',
    patchNullHint: 'null은 해당 이름의 절 전체를 제거',
    patchRemovedResult: 'system 절 제거됨',
    patchMidTrueHead: '중간 시스템 메시지 지원: 제자리 패치 유지',
    patchMidFalseHead: '기본값 false: 시스템 메시지를 맨 앞으로 병합',
    patchMidTrueBody: '이전 메시지 접두사가 바이트 단위로 유지되어 프로바이더 캐시가 살아 있고 끝에 패치가 추가됩니다.',
    patchMidFalseBody: 'collapseSystemMessages가 맨 앞 1개로 병합해 접두사가 달라지며 이번 요청부터 이전 캐시 접두사가 무효화됩니다.',
    conversation: [
      ['사용자', '정렬 함수를 구현해 줘'], ['어시스턴트', '알겠습니다 + edit 도구 호출'], ['도구 결과', 'edit 성공'], ['어시스턴트', '정렬 함수를 작성했습니다'],
      ['사용자', '테스트도 추가해 줘'], ['어시스턴트', '알겠습니다 + bash 호출'], ['도구 결과', 'bash 테스트 출력'], ['어시스턴트', '테스트가 통과했습니다'],
      ['사용자', '배포해 줘'], ['어시스턴트', '알겠습니다 + bash 호출'], ['도구 결과', 'bash 배포 출력'], ['어시스턴트', '배포 완료'],
    ],
    expPrevSummaryHead: '이전 압축 요약 · C prev',
    expPrevSummaryBody: '이전 이력은 이미 요약되어 있으며 모델은 원문 대신 요약을 봅니다.',
    expMidHistoryHead: '중간 대화 메시지',
    expToSumHead: 'messagesToSummarize · 이력 요약으로 병합',
    expToSumBody: '정렬 함수 구현 → edit 도구 → 구현 완료',
    expTurnPrefixHead: 'turnPrefixMessages · 분할된 턴의 앞부분',
    expTurnPrefixBody: '테스트 추가 → 어시스턴트 bash 호출 → 테스트 출력',
    expCutRule: '분할 지점: assistant "테스트가 통과했습니다"',
    expKeptHead: 'kept verbatim · 원문 유지',
    expKeptBody: '테스트 통과 → 배포 요청 → bash 배포 → 배포 완료',
    expGenHistHead: '이력 요약 생성',
    expGenHistBody: '회색 구간을 이전 요약에 병합해 previousSummary를 갱신합니다.',
    expGenPrefixHead: '턴 접두 요약 생성',
    expGenPrefixBody: '호박색 구간을 원래 요청, 현재 진행 상황, 이어갈 맥락으로 별도 요약합니다.',
    expAppendHead: '새 압축 항목 추가',
    expAppendBody: '요약 + firstKeptEntryId + 전체 systemMessage 스냅샷. 원본 JSONL 줄은 건드리지 않습니다.',
    expSysSnapHead: '시스템 메시지: 전체 프롬프트 스냅샷',
    expSysSnapBody: '압축 항목에 담긴 전체 절과 도구 스냅샷이 이전 원본 시스템 메시지를 대체합니다.',
    expNewSumHead: '사용자 메시지: 새 compactionSummary',
    expNewSumBody: '갱신된 이력 요약 + 턴 접두 요약.',
    expLatestHead: '최신 메시지: 원문 그대로 유지',
    unitSection: '절',
    unitStep: '단계',
    stepNavSuffix: '단계 탐색',
    prevStep: '이전 단계',
    nextStep: '다음 단계',
    missingPrefix: '도해 ',
    missingSuffix: '의 데이터가 없습니다.',
  },
}

const props = defineProps<{ id: string }>()
const { locale, t } = useI18n()
const copy = useLocalizedCopy(COPY)
const uid = `manual-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
const anchorId = computed(() => `fig-${safeFigureId(props.id)}`)
const figure = computed(() => getManualFigures(locale.value)[props.id])
const localizedPromptSections = computed(() => getPromptSections(locale.value))

const selected = ref(0)
const customPrompt = ref(false)
const skillTools = ref(true)
const leaf = ref('bs')
const selectedEntry = ref('bs')
const branchMode = ref<'reopen' | 'branch'>('reopen')
const requestedCut = ref(9)
const patchAction = ref<'replace' | 'remove'>('replace')
const supportsMidConvo = ref(false)
const editPreset = ref<EditPresetKey>('ok')

const currentEditPreset = computed(() => copy.value.editPresets[editPreset.value])
const currentStep = computed(() => figure.value?.steps?.[selected.value])
const nodes = computed(() => figure.value?.tree || [])
const treeEntry = computed(() => nodes.value.find((n) => n.id === selectedEntry.value))
const activePath = computed(() => {
  const path = new Set<string>()
  let id: string | null = props.id === '4.5' ? '01f5647e' : leaf.value
  while (id) {
    path.add(id)
    id = nodes.value.find((n) => n.id === id)?.parent || null
  }
  return path
})
const effectiveCut = computed(() => {
  let i = Number(requestedCut.value)
  while (i < cutEntries.length - 1 && cutEntries[i].role === 't') i++
  return i
})
const turnStart = computed(() => {
  let i = effectiveCut.value
  while (i > 0 && cutEntries[i].role !== 'u') i--
  return i
})
const splitTurn = computed(() => cutEntries[effectiveCut.value].role !== 'u')
const visibleSections = computed(() =>
  localizedPromptSections.value.filter(
    (_, i) => !(customPrompt.value && i > 0 && i < 4) && !(i === 6 && !skillTools.value),
  ),
)
const routes = [
  { start: 1, span: 1 },
  { start: 1, span: 3 },
  { start: 1, span: 1 },
  { start: 1, span: 3 },
  { start: 2, span: 2 },
  { start: 3, span: 2 },
]

watch(
  () => props.id,
  () => {
    selected.value = 0
    customPrompt.value = false
    skillTools.value = true
    leaf.value = 'bs'
    selectedEntry.value = props.id === '4.5' ? '2cd13c47' : 'bs'
    branchMode.value = 'reopen'
    requestedCut.value = 9
    patchAction.value = 'replace'
    supportsMidConvo.value = false
    editPreset.value = 'ok'
  },
  { immediate: true },
)

watch(branchMode, (mode) => {
  leaf.value = mode === 'branch' ? 'u1' : 'bs'
  selectedEntry.value = leaf.value
})

watch(editPreset, (preset) => {
  selected.value = copy.value.editPresets[preset]?.stopAt ?? 0
})

function stepKey(event: KeyboardEvent, index: number) {
  const count = figure.value?.steps?.length || 0
  let next = index
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = Math.min(count - 1, index + 1)
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = Math.max(0, index - 1)
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = count - 1
  else return
  event.preventDefault()
  selected.value = next
  const group = (event.currentTarget as HTMLElement).closest('[data-step-group]')
  ;(group?.querySelector(`[data-step="${next}"]`) as HTMLElement | null)?.focus()
}

function cutClass(index: number) {
  if (index >= effectiveCut.value) return 'kept'
  if (splitTurn.value && index >= turnStart.value) return 'turn-prefix'
  return 'summarized'
}

function onCutChange(val: number | number[]) {
  const n = Array.isArray(val) ? val[0] : val
  if (typeof n === 'number') requestedCut.value = n
}
</script>

<template>
  <figure
    v-if="figure"
    :id="anchorId"
    class="manual-figure"
    :class="`kind-${figure.kind}`"
    :aria-labelledby="`${uid}-title`"
  >
    <header class="figure-head">
      <div>
        <span class="figure-index">{{ figure.page ? `FIG. ${figure.id}` : copy.supplementBadge }}</span>
        <span :id="`${uid}-title`" class="figure-title">{{ figure.title }}</span>
      </div>
      <span class="figure-category">{{ figure.category }}</span>
    </header>
    <div class="english-title">{{ figure.english }}</div>

    <template v-if="figure.kind === 'prompt'">
      <div class="pi-lab-controls" style="margin-top: 10px">
        <label class="pi-field-inline">
          <Checkbox
            :checked="customPrompt"
            :aria-label="copy.customPreamble"
            @checked-change="(v) => (customPrompt = v === true)"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          {{ copy.customPreamble }}
        </label>
        <label class="pi-field-inline">
          <Checkbox
            :checked="skillTools"
            :aria-label="copy.skillToolsAvailable"
            @checked-change="(v) => (skillTools = v === true)"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          {{ copy.skillToolsAvailable }}
        </label>
      </div>
      <div class="prompt-order-fluid" data-step-group>
        <div class="row-label">{{ copy.promptRow1 }}</div>
        <div class="prompt-row first-row">
          <button
            v-for="(s, i) in localizedPromptSections.slice(0, 4)"
            :key="s.label"
            type="button"
            :data-step="i"
            class="node prompt-node"
            :class="[`tone-${s.tone}`, { active: selected === i, omitted: customPrompt && i > 0, hatch: !customPrompt && i > 0 }]"
            :aria-pressed="selected === i"
            @click="selected = i"
            @keydown="stepKey($event, i)"
          >
            <code>{{ i === 0 ? s.label : `<${s.label}>` }}</code>
            <span>{{ customPrompt && i > 0 ? copy.notBuilt : customPrompt && i === 0 ? 'SYSTEM.md / --system-prompt' : s.summary }}</span>
          </button>
        </div>
        <div class="row-label">{{ copy.promptRow2 }}</div>
        <div class="prompt-row second-row">
          <button
            v-for="(s, j) in localizedPromptSections.slice(4)"
            :key="s.label"
            type="button"
            :data-step="j + 4"
            class="node prompt-node"
            :class="[`tone-${s.tone}`, { active: selected === j + 4, omitted: j === 2 && !skillTools }]"
            :aria-pressed="selected === j + 4"
            @click="selected = j + 4"
            @keydown="stepKey($event, j + 4)"
          >
            <code>&lt;{{ s.label }}&gt;</code>
            <span>{{ j === 2 && !skillTools ? copy.noReadBash : s.summary }}</span>
          </button>
        </div>
      </div>
      <p class="output-line" aria-live="polite">
        <span class="small-label">{{ copy.builtOrderLabel }}</span>
        <code>{{ visibleSections.map((s) => s.label).join(' → ') }}</code>
      </p>
    </template>

    <template v-else-if="figure.kind === 'sequence'">
      <div class="diagram-scroll" tabindex="0" :aria-label="copy.seqScrollAria">
        <div class="sequence-chart" data-step-group>
          <div class="sequence-head">
            <div class="tone-amber"><strong>SESSION</strong><span>AgentSession</span></div>
            <div class="tone-amber"><strong>LOOP</strong><span>agent-loop</span></div>
            <div class="tone-teal"><strong>TRANSCRIPT</strong><span>messages · JSONL</span></div>
            <div class="tone-purple"><strong>PROVIDER</strong><span>pi-ai api</span></div>
          </div>
          <div v-for="(s, i) in figure.steps" :key="s.label" class="sequence-row" :class="{ active: selected === i }">
            <span class="sequence-number">{{ i + 1 }}</span>
            <div
              class="sequence-route"
              :class="{ self: routes[i].span === 1 }"
              :style="{ gridColumn: `${routes[i].start} / span ${routes[i].span}` }"
            >
              <button type="button" :data-step="i" :aria-pressed="selected === i" @click="selected = i" @keydown="stepKey($event, i)">
                <code>{{ s.title }}</code>
                <span>{{ s.summary }}</span>
              </button>
              <span class="sequence-arrow" aria-hidden="true"></span>
              <span v-if="i === 1" class="sequence-return">{{ copy.seqReturnNote }}</span>
            </div>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="figure.kind === 'decision'">
      <div class="pi-lab-controls" style="margin-top: 10px">
        <span class="pi-lab-label">{{ copy.editTestLabel }}</span>
        <SegmentedControl v-model="editPreset" :aria-label="copy.editGroupAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem v-for="(cfg, key) in copy.editPresets" :key="key" :value="key">
            {{ cfg.label }}
          </SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div class="pi-lab-invariant" :class="`tone-${currentEditPreset.tone}`" style="margin-top: 8px" aria-live="polite">
        {{ currentEditPreset.verdict }}
      </div>
      <div class="decision-list" data-step-group>
        <div
          v-for="(s, i) in figure.steps"
          :key="s.label"
          class="decision-row"
          :class="{
            'gate-passed': i < currentEditPreset.stopAt,
            'gate-stopped': i === currentEditPreset.stopAt,
            'gate-skipped': i > currentEditPreset.stopAt,
          }"
        >
          <button
            type="button"
            class="node tone-green"
            :class="{ active: selected === i }"
            :data-step="i"
            :aria-pressed="selected === i"
            @click="selected = i"
            @keydown="stepKey($event, i)"
          >
            <strong>{{ i + 1 }} · {{ s.title }}</strong>
            <span>{{ s.summary }}</span>
          </button>
          <span class="decision-arrow" aria-hidden="true">→</span>
          <div class="decision-outcome" :class="i === 5 ? 'tone-gray' : 'tone-rose'">
            <span class="outcome-tag">{{ i === 5 ? copy.onlyWritePath : copy.failReturn }}</span>
            <code>{{ s.outcome }}</code>
          </div>
        </div>
      </div>
    </template>

    <template v-else-if="figure.kind === 'flow'">
      <div class="diagram-scroll" tabindex="0" :aria-label="copy.flowScrollAria">
        <div class="flow-track" data-step-group>
          <button
            v-for="(s, i) in figure.steps"
            :key="s.label"
            type="button"
            class="node flow-node"
            :class="[`tone-${s.tone}`, { active: selected === i }]"
            :data-step="i"
            :aria-pressed="selected === i"
            @click="selected = i"
            @keydown="stepKey($event, i)"
          >
            <span class="step-number">{{ i + 1 }}</span>
            <code>{{ s.label }}</code>
            <strong>{{ s.title }}</strong>
            <span>{{ s.summary }}</span>
          </button>
        </div>
      </div>
    </template>

    <template v-else-if="figure.kind === 'tree'">
      <div v-if="figure.id === '4.6'" class="pi-lab-controls" style="margin-top: 10px">
        <SegmentedControl v-model="branchMode" :aria-label="copy.treeLeafAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="branch">{{ copy.treeRunBranch }}</SegmentedControlItem>
          <SegmentedControlItem value="reopen">{{ copy.treeReopen }}</SegmentedControlItem>
        </SegmentedControl>
        <span>{{ copy.treeCurrentLeaf }} <code class="pi-chip rose">{{ leaf }}</code></span>
      </div>
      <div class="diagram-scroll" tabindex="0" :aria-label="copy.treeScrollAria">
        <div class="session-tree">
          <div
            v-for="n in nodes"
            :key="n.id"
            class="tree-line"
            :class="[{ 'on-path': activePath.has(n.id), 'tree-header': n.id === 'header' }, `tone-text-${n.tone}`]"
            :style="{ '--depth': n.depth }"
          >
            <span class="tree-connector" aria-hidden="true">{{ n.prefix }}</span>
            <button
              type="button"
              :aria-label="`${n.label}; ${n.id === 'header' ? copy.treeHeaderNotInTree : `parentId: ${n.parent ?? 'null'}`}; ${n.note}`"
              :aria-pressed="selectedEntry === n.id"
              :class="{ 'selected-entry': selectedEntry === n.id }"
              @click="selectedEntry = n.id"
            >
              <code>{{ n.label }}</code>
            </button>
            <span v-if="n.id === (figure.id === '4.5' ? '01f5647e' : leaf)" class="leaf-marker">leaf</span>
            <span class="tree-note">{{ n.note }}</span>
          </div>
        </div>
      </div>
      <div class="inspection-panel" aria-live="polite">
        <template v-if="treeEntry">
          <strong>{{ treeEntry.id === 'header' ? copy.treeHeaderNotRoot : `${copy.treeSelectedEntry}${treeEntry.id}` }}</strong>
          <p>
            {{ treeEntry.id === 'header' ? copy.treeHeaderDetail : `parentId = ${treeEntry.parent === null ? copy.treeRootSuffix : treeEntry.parent}` }}
            <span v-if="treeEntry.id === 'lb'">{{ copy.treeLbExtra }}</span>
            <span v-if="treeEntry.id === 'bs'">{{ copy.treeBsExtra }}</span>
          </p>
        </template>
        <p v-if="figure.id === '4.6'" class="branch-note">
          {{ branchMode === 'branch' ? copy.treeBranchNote : copy.treeReopenNote }}
        </p>
      </div>
    </template>

    <template v-else-if="figure.kind === 'cut'">
      <div class="pi-lab-controls" style="margin-top: 10px">
        <Slider
          :value="requestedCut"
          :min="6"
          :max="14"
          :step="1"
          @value-change="onCutChange"
        >
          <div style="display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap">
            <span class="pi-lab-label">{{ copy.cutSliderLabel }}</span>
            <SliderValue />
          </div>
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb
                :aria-label="`${copy.cutThumbPrefix}${requestedCut + 1}${copy.cutThumbMid}${cutEntries[requestedCut].label}${copy.cutThumbSuffix}`"
              />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </div>
      <div class="cut-chart-fluid">
        <div class="row-label" style="margin-top: 10px">{{ copy.cutLegend }}</div>
        <div class="cut-track">
          <div
            v-for="(entry, i) in cutEntries"
            :key="i"
            class="cut-entry"
            :class="[`tone-${entry.tone}`, cutClass(i), { boundary: i === effectiveCut, candidate: i === requestedCut }]"
            :aria-label="`#${i + 1} ${entry.label}: ${i >= effectiveCut ? copy.cutKeptShort : splitTurn && i >= turnStart ? copy.cutPrefixShort : copy.cutSummaryShort}`"
          >
            <span>{{ entry.role }}</span>
            <small v-if="i === 0">prev</small>
            <span v-if="i === effectiveCut" class="cut-scissors" aria-hidden="true">✂</span>
          </div>
        </div>
        <div class="cut-groups">
          <div :style="{ flex: splitTurn ? turnStart : effectiveCut }" class="summary-group">
            messagesToSummarize<br /><span>{{ copy.cutSummarySub }}</span>
          </div>
          <div v-if="splitTurn" :style="{ flex: effectiveCut - turnStart }" class="prefix-group">
            turnPrefixMessages<br /><span>{{ copy.cutPrefixSub }}</span>
          </div>
          <div :style="{ flex: cutEntries.length - effectiveCut }" class="kept-group">
            kept verbatim<br /><span>{{ copy.cutKeptSub }}</span>
          </div>
        </div>
      </div>
      <div class="inspection-panel" aria-live="polite">
        <strong>
          {{
            requestedCut !== effectiveCut
              ? copy.cutAlignedMsg
              : `${copy.cutValidPrefix}${effectiveCut + 1} ${cutEntries[effectiveCut].label}`
          }}
        </strong>
        <p>
          {{ splitTurn ? copy.cutSplitDetail : copy.cutUserStartDetail }}
          {{ copy.cutKeepTokensNote }}
        </p>
      </div>
    </template>

    <template v-else-if="figure.kind === 'cards'">
      <div class="section-cards" data-step-group>
        <button
          v-for="(s, i) in figure.steps"
          :key="s.label"
          type="button"
          class="section-card"
          :class="{ active: selected === i }"
          :data-step="i"
          :aria-pressed="selected === i"
          @click="selected = i"
          @keydown="stepKey($event, i)"
        >
          <span class="step-number">{{ i + 1 }}</span>
          <code>{{ s.label === 'custom…' ? copy.cardCustomLabel : s.label }}</code>
          <span class="tag">{{ i === 0 ? copy.cardUntagged : i === 8 ? copy.cardOptional : copy.cardTagged }}</span>
          <p>{{ s.summary }}</p>
        </button>
      </div>
    </template>

    <template v-else-if="figure.kind === 'patch'">
      <div class="pi-lab-controls" style="margin-top: 10px">
        <SegmentedControl v-model="patchAction" :aria-label="copy.patchActionAria">
          <SegmentedControlIndicator />
          <SegmentedControlItem value="replace">{{ copy.patchReplace }}</SegmentedControlItem>
          <SegmentedControlItem value="remove">{{ copy.patchRemove }}</SegmentedControlItem>
        </SegmentedControl>
        <label class="pi-field-inline">
          <Checkbox
            :checked="supportsMidConvo"
            :aria-label="copy.supportsMidConvo"
            @checked-change="(v) => (supportsMidConvo = v === true)"
          >
            <CheckboxIndicator aria-hidden="true">✓</CheckboxIndicator>
          </Checkbox>
          {{ copy.supportsMidConvo }}
        </label>
      </div>
      <div class="patch-stack">
        <section>
          <h4>{{ copy.patchStep1 }}</h4>
          <div class="message-chips">
            <code class="tone-blue">system: 123456</code>
            <code class="tone-gray">other: 789</code>
          </div>
        </section>
        <div class="down-arrow" aria-hidden="true">↓</div>
        <section>
          <h4>{{ copy.patchStep2 }}</h4>
          <div class="message-chips">
            <code class="tone-blue">system: 123456<span>{{ copy.patchUnchanged }}</span></code>
            <code class="tone-gray">other: 789<span>{{ copy.patchUnchanged }}</span></code>
            <code class="tone-green">
              sections: { system: {{ patchAction === 'replace' ? '"1234567"' : 'null' }} }
              <span>{{ patchAction === 'replace' ? copy.patchFullTextHint : copy.patchNullHint }}</span>
            </code>
          </div>
        </section>
        <section>
          <h4>{{ copy.patchStep3 }}</h4>
          <div class="message-chips" aria-live="polite">
            <code :class="patchAction === 'replace' ? 'tone-blue' : 'tone-rose'">
              {{ patchAction === 'replace' ? 'system = 1234567' : copy.patchRemovedResult }}
            </code>
            <code class="tone-gray">other = 789</code>
          </div>
        </section>
        <section class="provider-result" :class="supportsMidConvo ? 'tone-green' : 'tone-amber'" aria-live="polite">
          <h4>④ {{ supportsMidConvo ? copy.patchMidTrueHead : copy.patchMidFalseHead }}</h4>
          <p>{{ supportsMidConvo ? copy.patchMidTrueBody : copy.patchMidFalseBody }}</p>
          <code>supportsMidConvoSystemMessages = {{ supportsMidConvo }}</code>
        </section>
      </div>
    </template>

    <template v-else-if="figure.kind === 'explainer'">
      <div class="explainer-stages" data-step-group>
        <button
          v-for="(s, i) in figure.steps"
          :key="s.label"
          type="button"
          :data-step="i"
          :class="[`tone-${s.tone}`, { active: selected === i }]"
          :aria-pressed="selected === i"
          @click="selected = i"
          @keydown="stepKey($event, i)"
        >
          <span class="step-number">{{ i + 1 }}</span>
          <strong>{{ s.title }}</strong>
          <code>{{ s.label }}</code>
        </button>
      </div>
      <div class="conversation-stage" aria-live="polite">
        <template v-if="selected === 0">
          <div class="conversation-box tone-gray">
            <strong>{{ copy.expPrevSummaryHead }}</strong>
            <p>{{ copy.expPrevSummaryBody }}</p>
          </div>
          <div class="conversation-box">
            <strong>{{ copy.expMidHistoryHead }}</strong>
            <div v-for="(line, i) in copy.conversation" :key="i" class="conversation-line">
              <b>{{ line[0] }}</b><span>{{ line[1] }}</span>
            </div>
          </div>
        </template>
        <template v-else-if="selected === 1">
          <div class="conversation-box tone-gray">
            <strong>{{ copy.expToSumHead }}</strong>
            <p>{{ copy.expToSumBody }}</p>
          </div>
          <div class="conversation-box tone-amber">
            <strong>{{ copy.expTurnPrefixHead }}</strong>
            <p>{{ copy.expTurnPrefixBody }}</p>
          </div>
          <div class="cut-rule">{{ copy.expCutRule }}</div>
          <div class="conversation-box tone-green">
            <strong>{{ copy.expKeptHead }}</strong>
            <p>{{ copy.expKeptBody }}</p>
          </div>
        </template>
        <template v-else-if="selected === 2">
          <div class="summary-pair">
            <div class="conversation-box tone-rose">
              <strong>{{ copy.expGenHistHead }}</strong>
              <p>{{ copy.expGenHistBody }}</p>
            </div>
            <div class="conversation-box tone-amber">
              <strong>{{ copy.expGenPrefixHead }}</strong>
              <p>{{ copy.expGenPrefixBody }}</p>
            </div>
          </div>
          <div class="conversation-box tone-teal">
            <strong>{{ copy.expAppendHead }}</strong>
            <p>{{ copy.expAppendBody }}</p>
          </div>
        </template>
        <template v-else>
          <div class="conversation-box tone-teal">
            <strong>{{ copy.expSysSnapHead }}</strong>
            <p>{{ copy.expSysSnapBody }}</p>
          </div>
          <div class="conversation-box tone-gray">
            <strong>{{ copy.expNewSumHead }}</strong>
            <p>{{ copy.expNewSumBody }}</p>
          </div>
          <div class="conversation-box tone-green">
            <strong>{{ copy.expLatestHead }}</strong>
            <div v-for="(line, i) in copy.conversation.slice(7)" :key="i" class="conversation-line">
              <b>{{ line[0] }}</b><span>{{ line[1] }}</span>
            </div>
          </div>
        </template>
      </div>
    </template>

    <div v-if="currentStep" class="step-inspector">
      <div class="step-detail" aria-live="polite">
        <span class="small-label">{{ figure.kind === 'cards' || figure.kind === 'prompt' ? copy.unitSection : copy.unitStep }} {{ selected + 1 }} / {{ figure.steps?.length }}</span>
        <strong>{{ currentStep.title }}</strong>
        <p>{{ currentStep.detail }}</p>
      </div>
      <Toolbar :aria-label="`${figure.title} ${copy.stepNavSuffix}`">
        <ToolbarButton :disabled="selected === 0" :aria-label="copy.prevStep" @click="selected--">←</ToolbarButton>
        <ToolbarButton :disabled="selected === (figure.steps?.length || 1) - 1" :aria-label="copy.nextStep" @click="selected++">→</ToolbarButton>
      </Toolbar>
    </div>

    <figcaption>
      {{ figure.caption }}
    </figcaption>

    <Collapsible v-if="figure.source" class="source-comparison">
      <CollapsibleTrigger :aria-label="`${figure.title} · ${t.sourcesLabel}`">
        <span>{{ t.sourcesLabel }}</span>
        <span aria-hidden="true">▾</span>
      </CollapsibleTrigger>
      <CollapsiblePanel hidden-until-found>
        <p class="figure-source">
          {{ figure.source }}<template v-if="figure.page"> · P. {{ figure.page }}</template>
        </p>
      </CollapsiblePanel>
    </Collapsible>
  </figure>
  <p v-else class="figure-missing">{{ copy.missingPrefix }}{{ id }}{{ copy.missingSuffix }}</p>
</template>

<style scoped>
.manual-figure { --ink: #232a34; --muted: #505b68; --line: #d6d0c5; --paper: #f4f1ea; --accent: #0f5a61; margin: 30px 0; padding: 18px 20px 10px; border: 1px solid #e1dcd1; border-left: 3px solid #4f9ea4; background: var(--paper); color: var(--ink); font-family: 'Source Sans 3', 'Noto Sans SC', sans-serif; font-size: 14px; line-height: 1.55; overflow: hidden; }
.manual-figure * { box-sizing: border-box; }
.manual-figure code { padding: 0; border-radius: 0; background: transparent; color: inherit; font-family: 'JetBrains Mono', monospace; font-size: 13px; overflow-wrap: anywhere; }
.manual-figure p { margin: 7px 0; line-height: 1.6; }
.figure-head { display: flex; justify-content: space-between; gap: 18px; align-items: flex-start; }
.figure-head > div { display: flex; align-items: baseline; gap: 12px; flex-wrap: wrap; }
.figure-index, .figure-category, .english-title, .row-label, .small-label { font-family: 'JetBrains Mono', monospace; font-size: 12px; letter-spacing: 0.12em; }
.figure-index { color: #161d27; font-weight: 600; white-space: nowrap; }
.figure-title { color: #0f5a61; font-weight: 600; font-size: 16px; }
.figure-category { color: #636e7a; margin-top: 2px; }
.english-title { color: #636e7a; font-size: 12px; margin-top: 5px; text-transform: uppercase; }
.diagram-scroll { overflow-x: auto; padding: 7px 3px 12px; margin: 10px -3px 0; scrollbar-width: thin; overscroll-behavior-x: contain; }
.node { position: relative; text-align: left; border: 1px solid var(--tone-border); background: var(--tone-bg); color: var(--tone-ink) !important; padding: 10px; border-radius: 2px; min-width: 0; cursor: pointer; transition: border-color 160ms ease, box-shadow 160ms ease; }
.node:hover, .section-card:hover { box-shadow: 0 0 0 1px var(--tone-ink, #0f5a61); }
.node.active, .section-card.active, .explainer-stages .active { outline: 2px solid var(--tone-ink, #0f5a61); outline-offset: 2px; }
.node > code, .node > strong, .node > span { display: block; }
.node > code { font-size: 13px; font-weight: 600; }
.node > strong { font-size: 13.5px; font-weight: 600; }
.node > span:not(.step-number) { font-size: 12.5px; line-height: 1.45; margin-top: 4px; }
.tone-teal { --tone-bg: #dfeeef; --tone-border: #4f9ea4; --tone-ink: #0f5a61; }
.tone-blue { --tone-bg: #e3ecf4; --tone-border: #6f9cc4; --tone-ink: #24527a; }
.tone-green { --tone-bg: #e5eddd; --tone-border: #8aa66f; --tone-ink: #345622; }
.tone-purple { --tone-bg: #ebe7f4; --tone-border: #9a8cc6; --tone-ink: #573b78; }
.tone-rose { --tone-bg: #f6e6ea; --tone-border: #cf7f93; --tone-ink: #842843; }
.tone-amber { --tone-bg: #f5ead4; --tone-border: #cda359; --tone-ink: #6e4c14; }
.tone-gray { --tone-bg: #ebe9e4; --tone-border: #aaa69c; --tone-ink: #434d58; }
.prompt-order-fluid { margin-top: 12px; }
.prompt-row { display: grid; gap: 10px; }
.first-row { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.second-row { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.prompt-node { min-height: 68px; }
.row-label { color: #505b68; font-size: 11.5px; margin: 0 0 8px; line-height: 1.5; }
.prompt-row + .row-label { margin-top: 14px; }
.hatch { background: repeating-linear-gradient(135deg, #e5eddd80 0, #e5eddd80 2px, transparent 2px, transparent 6px); }
.omitted { color: #636e7a !important; border-style: dashed; background: repeating-linear-gradient(135deg, transparent 0, transparent 4px, #d6d0c577 4px, #d6d0c577 5px); }
.omitted code { text-decoration: line-through; }
.output-line { border-top: 1px solid var(--line); padding-top: 10px; font-size: 12px; }
.output-line code { display: block; margin-top: 5px; color: #24405e; }
.flow-track { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 16px; min-width: 700px; padding: 4px; }
.flow-node { min-height: 144px; }
.flow-node:not(:last-child)::after { content: '→'; position: absolute; right: -15px; top: 45%; color: #636e7a; font-size: 16px; }
.step-number { display: inline-flex !important; justify-content: center; align-items: center; width: 21px; height: 21px; margin-bottom: 6px; border: 1px solid currentColor; border-radius: 50%; font-family: 'JetBrains Mono', monospace; font-size: 11.5px; }
.flow-node > strong { margin-top: 4px; }
.step-inspector { display: flex; gap: 14px; align-items: center; margin: 14px 0; padding: 12px 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
.step-detail { flex: 1; min-width: 0; }
.small-label { display: block; color: #505b68; font-size: 11.5px; margin-bottom: 4px; }
.step-detail > strong { font-size: 14px; }
.step-detail p { margin-bottom: 0; font-size: 13.5px; color: #434d58; }
.decision-list { padding: 14px 2px 4px; }
.decision-row { display: grid; grid-template-columns: minmax(0, 1.25fr) 22px minmax(0, 1fr); align-items: stretch; margin-bottom: 10px; transition: opacity 0.16s ease; }
.decision-row.gate-skipped { opacity: 0.42; }
.decision-row.gate-stopped .decision-outcome { border-width: 2px; box-shadow: 0 0 0 1px var(--tone-ink); }
.decision-arrow { align-self: center; justify-self: center; color: #636e7a; }
.decision-outcome { padding: 8px 10px; border: 1px solid var(--tone-border); background: var(--tone-bg); color: var(--tone-ink); border-radius: 2px; }
.decision-outcome code { display: block; font-size: 12.5px; }
.outcome-tag { display: block; margin-bottom: 3px; font-size: 11.5px; letter-spacing: 0.04em; }
.sequence-chart { min-width: 700px; padding: 5px 8px 10px 30px; }
.sequence-head { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; }
.sequence-head > div { margin: 0 10px; background: var(--tone-bg); border: 1px solid var(--tone-border); color: var(--tone-ink); text-align: center; padding: 8px; }
.sequence-head strong { display: block; font: 600 12.5px 'JetBrains Mono', monospace; letter-spacing: 0.1em; }
.sequence-head span { font-size: 11.5px; color: #505b68; }
.sequence-row { position: relative; display: grid; grid-template-columns: repeat(4, 1fr); min-height: 70px; padding-top: 12px; background-image: repeating-linear-gradient(to right, transparent 0, transparent calc(12.5% - 1px), #a9b4c280 calc(12.5% - 1px), #a9b4c280 12.5%, transparent 12.5%, transparent 25%); }
.sequence-row:nth-child(3) { min-height: 102px; }
.sequence-number { position: absolute; left: -28px; top: 26px; display: flex; width: 18px; height: 18px; align-items: center; justify-content: center; border: 1px solid #636e7a; border-radius: 50%; color: #505b68; font: 11.5px 'JetBrains Mono', monospace; }
.sequence-route { position: relative; margin-left: calc(50% / 3); margin-right: calc(50% / 3); }
.sequence-route[style*='span 2'] { margin-left: 25%; margin-right: 25%; }
.sequence-route.self { margin-left: 50%; margin-right: 0; min-width: 300px; }
.sequence-route button { display: block; width: 100%; background: transparent; border: none; text-align: center; padding: 4px 2px; cursor: pointer; }
.sequence-route.self button { text-align: left; padding-left: 28px; }
.sequence-route button code { font-size: 12.5px; }
.sequence-route button span { display: block; color: #505b68; font-size: 12px; margin-top: 2px; }
.sequence-arrow { display: block; height: 1px; background: #232a34; position: relative; }
.sequence-arrow::after { content: ''; position: absolute; right: 0; top: -3px; width: 0; height: 0; border-top: 3px solid transparent; border-bottom: 3px solid transparent; border-left: 6px solid currentColor; }
.self .sequence-arrow { position: absolute; top: 16px; left: 0; height: 12px; width: 20px; border: 1px solid; border-left: 0; background: transparent; }
.self .sequence-arrow::after { right: auto; left: 0; top: 8px; transform: rotate(180deg); }
.sequence-return { display: block; font-size: 11.5px; color: #505b68; border-bottom: 1px dashed #878e97; padding-top: 6px; text-align: center; }
.sequence-row.active button code { color: #0f5a61; font-weight: 700; }
.sequence-row.active .sequence-arrow { background: #0f5a61; color: #0f5a61; height: 2px; }
.sequence-row.active .self .sequence-arrow { background: transparent; height: 12px; }
.session-tree { min-width: 520px; padding-bottom: 4px; }
.tree-line { padding-left: calc(var(--depth) * 20px); min-height: 30px; display: flex; align-items: baseline; gap: 7px; white-space: nowrap; }
.tree-connector { font-family: monospace; color: #636e7a; }
.tree-line button { min-height: 30px; border: 1px solid transparent; background: transparent; padding: 2px 4px; text-align: left; color: inherit; cursor: pointer; }
.tree-line button code { font-size: 12.5px; }
.tree-line.on-path button { background: #dfeeef99; }
.tree-line button.selected-entry { border-color: currentColor; }
.tree-note { font-family: 'Source Serif 4', serif; font-size: 12px; font-style: italic; color: #505b68; }
.tone-text-teal { color: #0f5a61; }
.tone-text-blue { color: #24527a; }
.tone-text-green { color: #345622; }
.tone-text-rose { color: #842843; }
.tone-text-gray { color: #505b68; }
.leaf-marker { padding: 1px 5px; border: 1px solid #cf7f93; color: #842843; font: 11.5px 'JetBrains Mono', monospace; }
.inspection-panel { border-top: 1px solid var(--line); padding: 10px 0 2px; margin-top: 8px; font-size: 13.5px; }
.inspection-panel p { color: #434d58; }
.branch-note { border-left: 2px solid #cda359; padding-left: 10px; }
.cut-chart-fluid { margin-top: 6px; }
.cut-track { display: grid; grid-template-columns: repeat(15, minmax(0, 1fr)); gap: 4px; padding: 10px 0 6px; }
.cut-entry { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 42px; border: 1px solid var(--tone-border); background: var(--tone-bg); color: var(--tone-ink); font: 600 12px 'JetBrains Mono', monospace; }
.cut-entry small { font: italic 10px 'Source Serif 4', serif; }
.cut-entry.summarized { background: repeating-linear-gradient(135deg, transparent 0, transparent 4px, #aaa69c44 4px, #aaa69c44 5px); }
.cut-entry.turn-prefix { background: #f5ead4; border-color: #cda359; color: #6e4c14; }
.cut-entry.boundary { background: #842843; border-color: #842843; color: #fff; }
.cut-entry.candidate::after { content: ''; position: absolute; top: -8px; width: 6px; height: 6px; border-radius: 50%; background: #0f5a61; }
.cut-scissors { position: absolute; left: -9px; bottom: -15px; color: #842843; font-size: 14px; }
.cut-groups { display: flex; gap: 8px; margin-top: 14px; font: italic 12px 'Source Serif 4', serif; }
.cut-groups > div { border-top: 2px solid #aaa69c; padding-top: 6px; min-width: 0; overflow-wrap: anywhere; }
.cut-groups span { font: 11.5px 'Source Sans 3', sans-serif; color: #505b68; }
.cut-groups .prefix-group { border-color: #cda359; color: #6e4c14; }
.cut-groups .kept-group { border-color: #4f9ea4; color: #0f5a61; }
.section-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; padding: 14px 2px 4px; }
.section-card { border: 1px solid #d6d0c5; background: #faf7f2; text-align: left; padding: 11px; min-width: 0; cursor: pointer; }
.section-card .step-number { background: #dfeeef; color: #0f5a61; border: none; margin: 0 5px 6px 0; }
.section-card code { color: #24405e; font-size: 12.5px; font-weight: 600; }
.section-card p { margin-bottom: 0; color: #505b68; font-size: 12px; }
.tag { float: right; font-size: 11px; background: #dfeeef; color: #0f5a61; padding: 1px 4px; }
.patch-stack { margin-top: 12px; }
.patch-stack section { background: #faf7f2; padding: 12px 14px; margin-bottom: 10px; border: 1px solid #e1dcd1; }
.manual-figure h4 { margin: 0 0 8px; padding: 0; font: 600 13.5px 'Source Sans 3', sans-serif; border: 0; }
.message-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.message-chips code { padding: 8px 10px; background: var(--tone-bg); color: var(--tone-ink); border: 1px solid var(--tone-border); font-size: 12.5px; }
.message-chips code span { display: block; margin-top: 3px; font: 11.5px 'Source Sans 3', sans-serif; color: #505b68; }
.down-arrow { text-align: center; margin: -6px 0 5px; color: #636e7a; }
.patch-stack .provider-result { background: var(--tone-bg); border-color: var(--tone-border); color: var(--tone-ink); }
.explainer-stages { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; padding: 14px 2px; }
.explainer-stages button { text-align: left; background: var(--tone-bg); color: var(--tone-ink); border: 1px solid var(--tone-border); padding: 10px; cursor: pointer; }
.explainer-stages strong, .explainer-stages code { display: block; font-size: 13px; }
.explainer-stages code { font-size: 11.5px; margin-top: 4px; }
.conversation-stage { min-height: 180px; }
.conversation-box { background: var(--tone-bg, #faf7f2); border: 1px solid var(--tone-border, #d6d0c5); color: var(--tone-ink, #232a34); padding: 11px; margin-bottom: 9px; font-size: 12px; }
.conversation-box > strong { font-size: 13.5px; }
.conversation-box p { color: #505b68; font-size: 12.5px; }
.conversation-line { display: grid; grid-template-columns: 80px 1fr; gap: 10px; line-height: 1.75; font-size: 12.5px; }
.conversation-line b { font-weight: 600; }
.summary-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.cut-rule { color: #842843; text-align: center; border-top: 1px dashed #cf7f93; padding-top: 6px; margin: 12px 0 8px; font-size: 12px; }
.manual-figure figcaption { font-size: 13px; color: #434d58; line-height: 1.7; margin: 12px 0 8px; }
.figure-source { display: block; margin-top: 4px; font-size: 12px; color: #636e7a; font-family: 'JetBrains Mono', monospace; overflow-wrap: anywhere; }
.manual-footer-bar { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px; border-top: 1px solid var(--line); padding-top: 4px; }
.source-comparison { flex: 1 1 240px; }
.source-comparison img { width: 100%; height: auto; display: block; margin: 8px 0 12px; border: 1px solid var(--line); }
.lightbox-btn { margin-top: 3px; }
.lightbox-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-bottom: 1px solid var(--line); padding-bottom: 10px; }
.lightbox-actions { display: flex; align-items: center; gap: 10px; }
.lightbox-link { font-size: 13px; color: #24405e; text-decoration: underline; }
.lightbox-stage { flex: 1 1 auto; overflow: auto; background: #f4f1ea; border: 1px solid var(--line); padding: 12px; }
.lightbox-stage img { display: block; max-width: none; margin: 0 auto; }
@media (max-width: 720px) {
  .first-row, .second-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cut-track { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .section-cards, .explainer-stages { grid-template-columns: repeat(2, 1fr); }
  .summary-pair { grid-template-columns: 1fr; }
  .decision-row { grid-template-columns: 1fr 16px 1fr; }
  .figure-category { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .manual-figure *, .manual-figure *::before, .manual-figure *::after { transition: none !important; animation: none !important; scroll-behavior: auto !important; }
}
</style>
