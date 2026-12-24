import type { SiteLocale } from '../lib/i18n'

export type Tone = 'teal' | 'blue' | 'green' | 'purple' | 'rose' | 'amber' | 'gray'
export interface Step {
  label: string
  title: string
  summary: string
  detail: string
  tone: Tone
  outcome?: string
}
export interface TreeEntry {
  id: string
  label: string
  note: string
  parent: string | null
  depth: number
  tone: Tone
  prefix: string
}
export interface ManualFigureData {
  id: string
  title: string
  english: string
  kind: string
  category: string
  image: string
  page?: number
  caption: string
  source: string
  steps?: Step[]
  tree?: TreeEntry[]
}

const step = (
  label: string,
  title: string,
  summary: string,
  detail: string,
  tone: Tone = 'teal',
  outcome?: string,
): Step => ({ label, title, summary, detail, tone, outcome })

const PROMPT_SECTIONS_BY_LOCALE: Record<SiteLocale, Step[]> = {
  'zh-CN': [
    step('preamble', '开场说明', '无标签 · 默认文本或 SYSTEM.md', '默认开场句说明 Pi 的编码助手角色。SYSTEM.md 或 --system-prompt 会原样替换这一节，并让 tools、rules、docs 三节不再构建。', 'blue'),
    step('tools', '工具清单', '仅默认提示词', '每个已声明且有 promptSnippet 的工具占一行：name: snippet。没有任何带 promptSnippet 的声明工具时显示 (none)；prepareLoadout 隐藏的工具不会列出。', 'green'),
    step('rules', '规则', '仅默认提示词', 'buildRules() 生成去重后的规则列表，包括使用 bash 进行 ls、rg、find 等文件操作、回答简洁以及清晰展示文件路径。', 'green'),
    step('docs', '文档', '仅默认提示词', '指向 README、docs/、examples/；只在用户问及 Pi 本身时阅读。', 'green'),
    step('addendum', '附加说明', 'APPEND_SYSTEM.md', '追加提示词文本；多个来源之间用空行连接。空分节省略。', 'green'),
    step('project_context', '项目上下文', 'AGENTS.md、CLAUDE.md', '每个上下文文件放入一个带 path 属性的 project_instructions 块。空分节省略。', 'green'),
    step('skills', '技能', '仅当 read 或 bash 可用', 'available_skills 索引列出各技能的 name、description、location；需存在 read 或 bash 工具。', 'green'),
    step('cwd', '工作目录', '始终考虑', '工作目录是默认提示词中唯一的运行环境信息；反斜杠转为 /。这里不会注入日期、时间、操作系统或 shell。', 'gray'),
    step('custom…', '自定义分节', '扩展', '通过 systemPromptOptions.sections 添加；名称必须匹配 ^[a-z][a-z0-9_-]*$，且不能为 preamble。', 'purple'),
  ],
  en: [
    step('preamble', 'Preamble', 'Untagged · default text or SYSTEM.md', 'Default opening lines define Pi as a coding assistant. SYSTEM.md or --system-prompt replaces this section verbatim and omits tools, rules, and docs.', 'blue'),
    step('tools', 'Tools list', 'Default prompt only', 'One line per declared tool with a promptSnippet: name: snippet. Shows (none) if no declared tool has a snippet; tools hidden by prepareLoadout are excluded.', 'green'),
    step('rules', 'Rules', 'Default prompt only', 'buildRules() builds a deduplicated rule list covering bash usage for ls/rg/find, concise responses, and clear file paths.', 'green'),
    step('docs', 'Docs', 'Default prompt only', 'Pointers to README, docs/, and examples/; read only when the user asks about Pi itself.', 'green'),
    step('addendum', 'Addendum', 'APPEND_SYSTEM.md', 'Appended system prompt text joined by blank lines across sources. Omitted when empty.', 'green'),
    step('project_context', 'Project context', 'AGENTS.md, CLAUDE.md', 'Wraps each context file in a project_instructions block carrying its path attribute. Omitted when empty.', 'green'),
    step('skills', 'Skills', 'Only when read or bash exists', 'available_skills index listing each skill name, description, and location; requires read or bash in active tools.', 'green'),
    step('cwd', 'Working directory', 'Always considered', 'Current working directory is the only runtime environment fact in the default prompt (backslashes normalized to /). No date, time, OS, or shell.', 'gray'),
    step('custom…', 'Custom sections', 'Extensions', 'Added via systemPromptOptions.sections; names must match ^[a-z][a-z0-9_-]*$ and cannot be preamble.', 'purple'),
  ],
  ja: [
    step('preamble', '導入文（preamble）', 'タグなし · 既定文または SYSTEM.md', '既定の導入文で Pi のコーディング支援ロールを定義します。SYSTEM.md や --system-prompt でそのまま置換され、tools・rules・docs の 3 節は構築されません。', 'blue'),
    step('tools', 'ツール一覧', '既定プロンプトのみ', 'promptSnippet を持つ宣言済みツールを 1 行ずつ name: snippet 形式で出力。該当なしなら (none)、prepareLoadout で隠されたツールは除外されます。', 'green'),
    step('rules', 'ルール', '既定プロンプトのみ', 'buildRules() が ls・rg・find への bash 利用、簡潔な応答、正確なファイルパス提示などの重複排除済みルールを生成します。', 'green'),
    step('docs', 'ドキュメント', '既定プロンプトのみ', 'README・docs/・examples/ への参照。ユーザーが Pi 自体について質問した場合にのみ読みます。', 'green'),
    step('addendum', '追記（addendum）', 'APPEND_SYSTEM.md', '追加のプロンプト文を空行区切りで連結します。空の節は省略されます。', 'green'),
    step('project_context', 'プロジェクト文脈', 'AGENTS.md・CLAUDE.md', '各コンテキストファイルを path 属性付き project_instructions ブロックに格納。空なら省略されます。', 'green'),
    step('skills', 'スキル', 'read または bash 利用可能時のみ', 'available_skills 索引に各スキルの name・description・location を列挙します（read または bash 必須）。', 'green'),
    step('cwd', '作業ディレクトリ', '常に考慮', '既定プロンプトに含まれる唯一の実行環境情報です（バックスラッシュは / に正規化）。日時・OS・シェルは注入されません。', 'gray'),
    step('custom…', 'カスタム節', '拡張機能', 'systemPromptOptions.sections で追加。名前は ^[a-z][a-z0-9_-]*$ に一致する必要があり preamble は不可。', 'purple'),
  ],
  ko: [
    step('preamble', '서문 (preamble)', '태그 없음 · 기본 문구 또는 SYSTEM.md', '기본 서문이 Pi의 코딩 어시스턴트 역할을 정의합니다. SYSTEM.md 또는 --system-prompt는 이 절을 그대로 대체하며 tools, rules, docs 3개 절을 생략합니다.', 'blue'),
    step('tools', '도구 목록', '기본 프롬프트 전용', 'promptSnippet이 있는 선언 도구마다 name: snippet 한 줄을 출력합니다. 없으면 (none)을 표시하고 prepareLoadout으로 숨긴 도구는 제외합니다.', 'green'),
    step('rules', '규칙', '기본 프롬프트 전용', 'buildRules()가 ls/rg/find용 bash 사용, 간결한 답변, 명확한 파일 경로 표시 등 중복 제거된 규칙 목록을 생성합니다.', 'green'),
    step('docs', '문서', '기본 프롬프트 전용', 'README, docs/, examples/ 경로를 안내하며 사용자가 Pi 자체를 물을 때만 읽습니다.', 'green'),
    step('addendum', '추가 지침', 'APPEND_SYSTEM.md', '추가 시스템 프롬프트 텍스트를 빈 줄로 연결합니다. 비어 있으면 생략됩니다.', 'green'),
    step('project_context', '프로젝트 컨텍스트', 'AGENTS.md, CLAUDE.md', '각 컨텍스트 파일을 path 속성이 있는 project_instructions 블록으로 감쌉니다. 비어 있으면 생략됩니다.', 'green'),
    step('skills', '스킬', 'read 또는 bash 활성 시에만', 'available_skills 인덱스에 각 스킬의 name, description, location을 나열합니다(read 또는 bash 필요).', 'green'),
    step('cwd', '작업 디렉터리', '항상 고려', '기본 프롬프트에 포함되는 유일한 런타임 환경 정보입니다(역슬래시는 /로 정규화). 날짜·시간·OS·셸은 주입하지 않습니다.', 'gray'),
    step('custom…', '사용자 지정 절', '확장 기능', 'systemPromptOptions.sections로 추가합니다. 이름은 ^[a-z][a-z0-9_-]*$ 규칙을 따라야 하며 preamble은 사용할 수 없습니다.', 'purple'),
  ],
}

export const promptSections = PROMPT_SECTIONS_BY_LOCALE['zh-CN']

export function getPromptSections(locale: SiteLocale): Step[] {
  return PROMPT_SECTIONS_BY_LOCALE[locale] || PROMPT_SECTIONS_BY_LOCALE.en
}

const FIGURES_BY_LOCALE: Record<SiteLocale, Record<string, ManualFigureData>> = {
  'zh-CN': {
    '4.1': {
      id: '4.1', title: '系统提示词分节与顺序', english: 'System prompt sections, in order', kind: 'prompt', category: 'STRUCTURE', image: 'image 9.webp', page: 75,
      caption: '自定义提示词替换四节的默认构建方式：preamble 被替换，tools、rules、docs 不再构建。其余分节保持原有顺序，空分节省略。',
      source: 'system-prompt.ts · buildSystemPromptSections()', steps: PROMPT_SECTIONS_BY_LOCALE['zh-CN'],
    },
    '4.2': {
      id: '4.2', title: '提示词变化如何成为补丁', english: 'A prompt change becomes a patch', kind: 'sequence', category: 'SEQUENCE', image: 'image 1.webp', page: 79,
      caption: '之前的消息不被改写。变化分节发送完整新文本，被移除分节发送 null；工具变化与分节补丁放在同一条系统消息里。',
      source: 'agent-session.ts · system-prompt.ts:217 · agent-loop.ts:333 · ai/utils/transcript.ts:115',
      steps: [
        step('build', 'buildSystemPromptSections(options)', '当前工具、技能、上下文文件', 'AgentSession 按当前配置重新构建有序分节。', 'amber'),
        step('replay', 'getCurrentSystemMessage(messages)', '重放已有系统消息', '依次重放 transcript；后出现的同名分节覆盖更早分节。工具变化在每条消息内先应用 toolsRemoved，再应用 toolsAdded。', 'teal'),
        step('diff', 'diffSystemPromptSections(prev, cur)', '没有变化时返回 undefined', '逐节比较完整文本。修改发送完整新文本；删除发送 null。这不是字符级差异。', 'amber'),
        step('append', 'append SystemMessage', '{ content: "", sections: patch }', '追加一条新的系统消息；原有 transcript 中每条消息保持不变。', 'teal'),
        step('tools', 'toolsAdded / toolsRemoved', 'declareToolChanges · 同一条消息', '工具声明变化随同一条系统消息发送；重放时先移除，再添加。', 'teal'),
        step('resolve', 'resolveTranscript(…)', '原位发送，或合并到开头', '仅当 supportsMidConvoSystemMessages 为 true，补丁系统消息才保留在原位；默认 false 会将系统消息合并到开头，改变缓存前缀。', 'purple'),
      ],
    },
    '4.3': {
      id: '4.3', title: 'edit 的六步检查', english: 'The edit algorithm', kind: 'decision', category: 'DECISION', image: 'image 8.webp', page: 83,
      caption: '五种拒绝路径，一种写入路径。首个失败的检查决定结果；失败时不写文件。所有替换始终相对于本次调用的原始文件。',
      source: 'edit.ts · edit-diff.ts · file-mutation-queue.ts',
      steps: [
        step('read', '读取、移除 BOM、识别换行', '把文件及 oldText/newText 规范为 LF', '首个 CRLF 早于首个 LF 时视为 CRLF。oldText 不能为空。', 'green', 'oldText empty · “oldText must not be empty in path.”'),
        step('match', '先精确匹配每个 edit', '任一 edit 需要时，所有 edit 转入模糊匹配', '模糊规范化使用 NFKC、移除行尾空白、智能引号转 ASCII、Unicode 横线转 -、特殊空格转普通空格。', 'green', 'no match · “Could not find the exact text in path…”'),
        step('count', '检查匹配次数', '每个 edit 都在模糊空间中计数', '即使精确匹配成功，唯一性仍在模糊空间中检查。仅引号样式或行尾空白不同的两行也可能计为两次。', 'green', 'more than one · “Found N occurrences of the text in path…”'),
        step('overlap', '按偏移排序，检查重叠', '所有范围基于原始文件', '排序后检查替换范围是否重叠；错误信息中的 edits[i] / edits[j] 使用排序后的位置。', 'green', 'overlap · “edits[i] and edits[j] overlap in path…”'),
        step('apply', '逆偏移顺序应用替换', '模糊路径只重写触及的行', '其他行保留原始字节。结果与原文件相同则拒绝。', 'green', 'content unchanged · “No changes made to path…”'),
        step('write', '恢复 BOM 与换行，再写入', '返回 diff、统一补丁与 firstChangedLine', '只有所有检查通过才写入。统一补丁保留四行上下文；同一真实文件路径的修改由队列串行执行。', 'green', 'write · “Successfully replaced N block(s) in path.”'),
      ],
    },
    '4.4': {
      id: '4.4', title: '一次工具调用，六个阶段', english: 'One tool call, six stages', kind: 'flow', category: 'FLOW', image: 'image 3.webp', page: 84,
      caption: '扩展可以修改已经验证的参数，或阻止调用。tool_result 处理器完成后，才会调整图片大小。',
      source: 'agent-loop.ts · prepareToolCall / finalizeExecutedToolCall · agent-session.ts · _beforeToolCall / _afterToolCall',
      steps: [
        step('prepare', '准备参数', 'prepareArguments · 每工具修复', '工具特有的 prepareArguments 首先修复或准备参数。', 'green'),
        step('validate', '验证参数', 'pi-schema / schema · 错误 → isError', '参数校验在扩展的 tool_call 事件之前运行。验证失败会成为错误工具结果。', 'green'),
        step('before', '调用前钩子', 'beforeToolCall → tool_call', '扩展接收 execute 将接收的同一参数对象；修改 event.input 会改变调用，block 则产生带原因的错误结果。', 'purple'),
        step('execute', '执行工具', 'execute(id, params, signal, onUpdate, ctx)', '通过验证且未被阻止后执行工具；执行错误也会转为 isError: true 的工具结果。', 'green'),
        step('after', '调用后钩子', 'afterToolCall → tool_result → 图片缩放', '扩展可以替换 content、details、isError。图片大小在此钩子之后调整。', 'purple'),
        step('result', '持久化结果', 'toolResult message', '最终工具结果消息被保存到 transcript。', 'blue'),
      ],
    },
    '4.5': {
      id: '4.5', title: '单轮会话也是一棵树', english: 'The one-turn session as a tree', kind: 'tree', category: 'TREE', image: 'image 11.webp', page: 88,
      caption: '文件头不是树条目。首个 model_change 才是根；系统消息与其他消息一样位于树中。每条 parentId 指向前一条。',
      source: 'research/out/one-turn.txt · §session-jsonl',
      tree: [
        { id: 'header', label: 'header · session 01a10e5a… · version 3', note: '第 1 行 · 文件头，不是树条目', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: '2cd13c47', label: '2cd13c47 · model_change · faux/faux-1', note: '第 2 行 · parentId: null · 根', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'f99fc4be', label: 'f99fc4be · thinking_level_change · off', note: '第 3 行', parent: '2cd13c47', depth: 1, tone: 'teal', prefix: '└─' },
        { id: 'ff9b46f6', label: 'ff9b46f6 · message · system', note: '第 4 行 · 五个分节、四个工具', parent: 'f99fc4be', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'dd741bf1', label: 'dd741bf1 · message · user', note: '第 5 行 · What does hello.txt say?', parent: 'ff9b46f6', depth: 3, tone: 'blue', prefix: '└─' },
        { id: '0f939fd7', label: '0f939fd7 · message · assistant', note: '第 6 行 · toolCall read, call_1', parent: 'dd741bf1', depth: 4, tone: 'blue', prefix: '└─' },
        { id: '81cb0f01', label: '81cb0f01 · message · toolResult', note: '第 7 行 · Hello from the capture kit.', parent: '0f939fd7', depth: 5, tone: 'green', prefix: '└─' },
        { id: '01f5647e', label: '01f5647e · message · assistant', note: '第 8 行 · 重新打开时的叶节点', parent: '81cb0f01', depth: 6, tone: 'rose', prefix: '└─' },
      ],
    },
    '4.6': {
      id: '4.6', title: '重新打开一个分支会话', english: 'A branched session, reopened', kind: 'tree', category: 'TREE', image: 'image 5.webp', page: 88,
      caption: '标签也是条目，追加标签会移动叶指针。lb 是 a3 的子节点，却指向 a1；bs 是 a2 的子节点，fromId 则记录离开的 lb。',
      source: 'research/out/sessions-tree.txt · session-manager.ts · branch() / _buildIndex()',
      tree: [
        { id: 'mc', label: 'mc · model_change', note: '第 2 行 · 根', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'u1', label: 'u1 · user', note: '第 3 行', parent: 'mc', depth: 1, tone: 'blue', prefix: '└─' },
        { id: 'a1', label: 'a1 · assistant', note: '第 4 行 · 标签 “plan” 指向这里', parent: 'u1', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'u2', label: 'u2 · user', note: '第 5 行 · 分支 A', parent: 'a1', depth: 3, tone: 'blue', prefix: '├─' },
        { id: 'a2', label: 'a2 · assistant', note: '第 6 行', parent: 'u2', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'bs', label: 'bs · branch_summary · fromId=lb', note: '第 10 行 · 重新打开后的叶节点', parent: 'a2', depth: 5, tone: 'rose', prefix: '└─' },
        { id: 'u3', label: 'u3 · user', note: '第 7 行 · branch(a1) 后的分支 B', parent: 'a1', depth: 3, tone: 'blue', prefix: '└─' },
        { id: 'a3', label: 'a3 · assistant', note: '第 8 行', parent: 'u3', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'lb', label: 'lb · label · targetId=a1', note: '第 9 行 · 父节点是 a3，而非 a1', parent: 'a3', depth: 5, tone: 'gray', prefix: '└─' },
      ],
    },
    '4.7': {
      id: '4.7', title: '从树条目到模型上下文', english: 'From entries to model context', kind: 'flow', category: 'FLOW', image: 'image 4.webp', page: 90,
      caption: '只有当前路径上最新一次压缩贡献摘要。被保留范围内更早的压缩不产生消息；压缩快照替代切分前的原始系统消息。',
      source: 'session-manager.ts · buildSessionPath / buildContextEntries / buildSessionProjection',
      steps: [
        step('path', '选择路径', 'leaf → root · parentId · 反转', '沿 parentId 从叶节点回溯到根，再反转。其他分支的兄弟节点不属于这条路径。'),
        step('settings', '重建设置', '最新 thinking_level_change 与 model', 'thinkingLevel 取路径上最新变化，默认 off；model 取最新 model_change 或 assistant 消息。'),
        step('compaction', '应用压缩', '[C] + kept + after C', '最新压缩 C 在前，其后是 firstKeptEntryId 到 C 之前的保留条目（去掉原始系统消息），再加 C 之后的条目。'),
        step('edits', '应用上下文编辑', '每个 target 最新的 context_edit', 'null 省略目标；非 null 仅替换内容。只应用当前路径中的编辑，因此是分支局部的。', 'rose'),
        step('messages', '转换为消息', 'sessionEntryToContextMessages', 'message、custom_message、branch_summary 产生对应消息；compaction 产生 systemMessage 快照和 compactionSummary。其他类型不产生消息。', 'blue'),
        step('context', '形成上下文', 'messages · thinkingLevel · model', 'buildSessionProjection 返回 SessionContext。模型接收路径的投影，从不直接读取 JSONL 文件本身。', 'blue'),
      ],
    },
    '4.8': {
      id: '4.8', title: '压缩切分点落在哪里', english: 'Where the cut lands', kind: 'cut', category: 'STRUCTURE', image: 'image.webp', page: 93,
      caption: '切分点绝不落在 toolResult 上。示例在轮次中途的一条 assistant 消息前切分，所以轮次开头会成为单独的 turnPrefixMessages。',
      source: 'compaction.ts · isCutPointMessage / isTurnStartMessage / findProjectedCutPoint / prepareCompaction',
    },
    '4.9': {
      id: '4.9', title: '一次压缩的完整流程', english: 'One compaction', kind: 'flow', category: 'FLOW', image: 'image 7.webp', page: 94,
      caption: '最多调用模型两次，每次都是单次请求。默认 reserve 为 16,384 时，历史摘要上限 13,107，轮次前缀摘要上限 8,192；各自还受模型 maxTokens 限制。',
      source: 'compaction.ts · compact / generateSummaryWithUsage / generateTurnPrefixSummary',
      steps: [
        step('prepare', '准备压缩', 'prepareCompaction · cut / messages / fileOps', '在投影路径上选择切分点，准备需要总结的消息、上一份摘要与文件操作记录。'),
        step('hook', '压缩前钩子', 'session_before_compact', '处理器可以取消压缩，或提供自己的结果（fromHook）。', 'purple'),
        step('history', '历史摘要', '≤ 0.8 × reserve · 默认 13,107', '生成或更新历史摘要；这是一次独立、单次的模型请求。输出上限还受模型 maxTokens 约束。', 'rose'),
        step('prefix', '轮次前缀摘要', '仅拆分轮次 · ≤ 0.5 × reserve · 默认 8,192', '只有拆分轮次才额外生成前缀摘要；输出上限同样受 maxTokens 约束。', 'rose'),
        step('append', '追加压缩条目', '文件清单 + appendCompaction + 快照', '追加摘要、firstKeptEntryId 与完整 systemMessage 快照；原始 JSONL 文件的旧行不被改写。'),
        step('notify', '通知完成', 'session_compact · compaction_end', '压缩结束后发出通知事件。', 'purple'),
      ],
    },
    'prompt-cards': {
      id: 'prompt-cards', title: '九种提示词分节速览', english: 'Named sections, ordered map', kind: 'cards', category: 'EXPLAINER', image: 'image 6.webp',
      caption: '系统提示词是具名分节的有序映射，而非一段字符串。preamble 无标签，其余分节包裹为 <name>…</name>；空分节省略。',
      source: 'buildSystemPromptSections() · system-prompt.ts', steps: PROMPT_SECTIONS_BY_LOCALE['zh-CN'],
    },
    'patch-example': {
      id: 'patch-example', title: '123456 → 1234567：补丁里究竟是什么', english: 'A complete section, not a character diff', kind: 'patch', category: 'EXPLAINER', image: 'image 10.webp',
      caption: '补丁携带分节的完整新文本 “1234567”，并非新增字符 “7”。之前的消息逐字节保持不变。',
      source: 'diffSystemPromptSections() / getCurrentSystemMessage() / collapseSystemMessages()',
    },
    'compaction-explainer': {
      id: 'compaction-explainer', title: '压缩前、切分、压缩后', english: 'A conversation through compaction', kind: 'explainer', category: 'EXPLAINER', image: 'image 2.webp',
      caption: '用“实现排序函数 → 加测试 → 部署”的示例观察投影变化。消息内容为教学示例，不是实时会话。',
      source: 'compaction.ts / session-manager.ts',
      steps: [
        step('before', '压缩前', 'buildSessionProjection', '模型上下文包含上一份摘要，以及最近尚未总结的对话。'),
        step('cut', '选择切分点', 'findProjectedCutPoint', '从最新条目倒数估算 token，再对齐最近有效切分点。本例切在 assistant “测试通过了”，拆分了“再加个测试吧”这一轮。', 'amber'),
        step('compact', '生成摘要', 'compact', '更新历史摘要，并单独总结被拆轮次的前缀。写入压缩条目与当时的完整提示词快照；原始 JSONL 旧行不改。', 'rose'),
        step('after', '压缩后的投影', 'buildSessionProjection', '新上下文依次包含压缩条目的系统快照、新摘要，以及从 firstKeptEntryId 起逐字保留的最新消息。', 'green'),
      ],
    },
  },
  en: {
    '4.1': {
      id: '4.1', title: 'System Prompt Sections & Order', english: 'System prompt sections, in order', kind: 'prompt', category: 'STRUCTURE', image: 'image 9.webp', page: 75,
      caption: 'A custom prompt replaces the first four default sections: preamble is replaced while tools, rules, and docs are omitted. Remaining sections keep their fixed order and omit empty blocks.',
      source: 'system-prompt.ts · buildSystemPromptSections()', steps: PROMPT_SECTIONS_BY_LOCALE.en,
    },
    '4.2': {
      id: '4.2', title: 'How a Prompt Change Becomes a Patch', english: 'A prompt change becomes a patch', kind: 'sequence', category: 'SEQUENCE', image: 'image 1.webp', page: 79,
      caption: 'Prior messages are never rewritten. Modified sections carry their full new text, removed sections send null, and tool changes ride in the same system message.',
      source: 'agent-session.ts · system-prompt.ts:217 · agent-loop.ts:333 · ai/utils/transcript.ts:115',
      steps: [
        step('build', 'buildSystemPromptSections(options)', 'Current tools, skills & context files', 'AgentSession rebuilds the ordered sections from current runtime state.', 'amber'),
        step('replay', 'getCurrentSystemMessage(messages)', 'Replay prior system messages', 'Replays transcript in order; later sections override earlier ones. Per message, toolsRemoved applies before toolsAdded.', 'teal'),
        step('diff', 'diffSystemPromptSections(prev, cur)', 'Returns undefined if unchanged', 'Compares each section as a whole string. Edits send full new text; removals send null—never a character diff.', 'amber'),
        step('append', 'append SystemMessage', '{ content: "", sections: patch }', 'Appends a new system message; every prior transcript entry stays byte-identical.', 'teal'),
        step('tools', 'toolsAdded / toolsRemoved', 'declareToolChanges · same message', 'Tool declaration diffs ship inside the same system message; replay removes first, then adds.', 'teal'),
        step('resolve', 'resolveTranscript(…)', 'Send in place or collapse to head', 'Patch stays in place only if supportsMidConvoSystemMessages is true; default false collapses system messages to index 0, shifting the prompt cache prefix.', 'purple'),
      ],
    },
    '4.3': {
      id: '4.3', title: 'The 6-Gate Edit Algorithm', english: 'The edit algorithm', kind: 'decision', category: 'DECISION', image: 'image 8.webp', page: 83,
      caption: 'Five rejection paths, one write path. The first failing gate decides the error without touching disk. All edits resolve against the original file.',
      source: 'edit.ts · edit-diff.ts · file-mutation-queue.ts',
      steps: [
        step('read', 'Read, strip BOM, detect line endings', 'Normalize file & oldText/newText to LF', 'Treats file as CRLF if first CRLF precedes first LF. oldText must not be empty.', 'green', 'oldText empty · "oldText must not be empty in path."'),
        step('match', 'Exact-match each edit first', 'If any edit fails exact, all switch to fuzzy', 'Fuzzy normalization applies NFKC, trims trailing whitespace, maps smart quotes to ASCII, dashes to -, and special spaces to ASCII space.', 'green', 'no match · "Could not find the exact text in path…"'),
        step('count', 'Verify uniqueness count', 'Every edit is counted in fuzzy space', 'Even after an exact match succeeds, uniqueness is verified in fuzzy space—two lines differing only in quote style count as 2 matches.', 'green', 'more than one · "Found N occurrences of the text in path…"'),
        step('overlap', 'Sort by offset, check overlaps', 'All spans reference the original file', 'Sorts spans and checks overlap; error messages reference sorted indices edits[i] and edits[j].', 'green', 'overlap · "edits[i] and edits[j] overlap in path…"'),
        step('apply', 'Apply replacements in reverse offset order', 'Fuzzy path rewrites only touched lines', 'Untouched lines keep original bytes. Rejects if final content is byte-identical to input.', 'green', 'content unchanged · "No changes made to path…"'),
        step('write', 'Restore BOM & line endings, then write', 'Returns diff, unified patch & firstChangedLine', 'Writes only after all 6 gates pass. Unified patch keeps 4 context lines; writes to the same real path serialize in a queue.', 'green', 'write · "Successfully replaced N block(s) in path."'),
      ],
    },
    '4.4': {
      id: '4.4', title: 'One Tool Call, Six Stages', english: 'One tool call, six stages', kind: 'flow', category: 'FLOW', image: 'image 3.webp', page: 84,
      caption: 'Extensions can mutate validated arguments or block execution. Image resizing happens only after tool_result handlers finish.',
      source: 'agent-loop.ts · prepareToolCall / finalizeExecutedToolCall · agent-session.ts · _beforeToolCall / _afterToolCall',
      steps: [
        step('prepare', 'Prepare arguments', 'prepareArguments · per-tool fixups', 'Tool-specific prepareArguments normalizes or repairs raw input first.', 'green'),
        step('validate', 'Validate arguments', 'pi-schema / schema · error → isError', 'Schema validation runs before extension tool_call hooks; validation failure produces an error toolResult.', 'green'),
        step('before', 'Before-call hook', 'beforeToolCall → tool_call', 'Extensions receive the exact argument object passed to execute; mutating event.input changes execution, blocking yields an error result.', 'purple'),
        step('execute', 'Execute tool', 'execute(id, params, signal, onUpdate, ctx)', 'Runs once validated and unblocked; thrown errors convert into isError: true toolResult messages.', 'green'),
        step('after', 'After-call hook', 'afterToolCall → tool_result → image resize', 'Extensions may replace content, details, or isError. Images are resized after this hook completes.', 'purple'),
        step('result', 'Persist result', 'toolResult message', 'Final toolResult message is committed to the transcript.', 'blue'),
      ],
    },
    '4.5': {
      id: '4.5', title: 'One-Turn Session as a Tree', english: 'The one-turn session as a tree', kind: 'tree', category: 'TREE', image: 'image 11.webp', page: 88,
      caption: 'The file header is not a tree entry. The first model_change is the root; system messages live in the tree like any other message, each parentId pointing to its predecessor.',
      source: 'research/out/one-turn.txt · §session-jsonl',
      tree: [
        { id: 'header', label: 'header · session 01a10e5a… · version 3', note: 'Line 1 · file header, not a tree entry', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: '2cd13c47', label: '2cd13c47 · model_change · faux/faux-1', note: 'Line 2 · parentId: null · root', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'f99fc4be', label: 'f99fc4be · thinking_level_change · off', note: 'Line 3', parent: '2cd13c47', depth: 1, tone: 'teal', prefix: '└─' },
        { id: 'ff9b46f6', label: 'ff9b46f6 · message · system', note: 'Line 4 · five sections, four tools', parent: 'f99fc4be', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'dd741bf1', label: 'dd741bf1 · message · user', note: 'Line 5 · What does hello.txt say?', parent: 'ff9b46f6', depth: 3, tone: 'blue', prefix: '└─' },
        { id: '0f939fd7', label: '0f939fd7 · message · assistant', note: 'Line 6 · toolCall read, call_1', parent: 'dd741bf1', depth: 4, tone: 'blue', prefix: '└─' },
        { id: '81cb0f01', label: '81cb0f01 · message · toolResult', note: 'Line 7 · Hello from the capture kit.', parent: '0f939fd7', depth: 5, tone: 'green', prefix: '└─' },
        { id: '01f5647e', label: '01f5647e · message · assistant', note: 'Line 8 · leaf on reopen', parent: '81cb0f01', depth: 6, tone: 'rose', prefix: '└─' },
      ],
    },
    '4.6': {
      id: '4.6', title: 'Reopening a Branched Session', english: 'A branched session, reopened', kind: 'tree', category: 'TREE', image: 'image 5.webp', page: 88,
      caption: 'Labels are tree entries too—appending a label advances the leaf pointer. lb is a child of a3 yet targets a1; bs is a child of a2 while fromId records leaving lb.',
      source: 'research/out/sessions-tree.txt · session-manager.ts · branch() / _buildIndex()',
      tree: [
        { id: 'mc', label: 'mc · model_change', note: 'Line 2 · root', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'u1', label: 'u1 · user', note: 'Line 3', parent: 'mc', depth: 1, tone: 'blue', prefix: '└─' },
        { id: 'a1', label: 'a1 · assistant', note: 'Line 4 · label "plan" targets here', parent: 'u1', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'u2', label: 'u2 · user', note: 'Line 5 · Branch A', parent: 'a1', depth: 3, tone: 'blue', prefix: '├─' },
        { id: 'a2', label: 'a2 · assistant', note: 'Line 6', parent: 'u2', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'bs', label: 'bs · branch_summary · fromId=lb', note: 'Line 10 · active leaf on reopen', parent: 'a2', depth: 5, tone: 'rose', prefix: '└─' },
        { id: 'u3', label: 'u3 · user', note: 'Line 7 · Branch B after branch(a1)', parent: 'a1', depth: 3, tone: 'blue', prefix: '└─' },
        { id: 'a3', label: 'a3 · assistant', note: 'Line 8', parent: 'u3', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'lb', label: 'lb · label · targetId=a1', note: 'Line 9 · parent is a3, not a1', parent: 'a3', depth: 5, tone: 'gray', prefix: '└─' },
      ],
    },
    '4.7': {
      id: '4.7', title: 'From Tree Entries to Model Context', english: 'From entries to model context', kind: 'flow', category: 'FLOW', image: 'image 4.webp', page: 90,
      caption: 'Only the latest compaction along the active path contributes a summary. Older compactions inside the kept span emit nothing; the compaction snapshot replaces earlier raw system messages.',
      source: 'session-manager.ts · buildSessionPath / buildContextEntries / buildSessionProjection',
      steps: [
        step('path', 'Walk path', 'leaf → root · parentId · reverse', 'Walks parentId from leaf to root, then reverses. Sibling branches are excluded.'),
        step('settings', 'Rebuild settings', 'Latest thinking_level_change & model', 'thinkingLevel comes from the latest change (default off); model from the latest model_change or assistant message.'),
        step('compaction', 'Apply compaction', '[C] + kept + after C', 'Places latest compaction C first, then kept entries from firstKeptEntryId to C (dropping original system messages), then entries after C.'),
        step('edits', 'Apply context edits', 'Latest context_edit per target', 'null omits the target; non-null replaces content only. Scoped strictly to the current branch path.', 'rose'),
        step('messages', 'Convert to messages', 'sessionEntryToContextMessages', 'message, custom_message, and branch_summary emit messages; compaction emits its systemMessage snapshot and compactionSummary.', 'blue'),
        step('context', 'Produce context', 'messages · thinkingLevel · model', 'buildSessionProjection returns SessionContext. Models only see this projection, never raw JSONL lines.', 'blue'),
      ],
    },
    '4.8': {
      id: '4.8', title: 'Where the Compaction Cut Lands', english: 'Where the cut lands', kind: 'cut', category: 'STRUCTURE', image: 'image.webp', page: 93,
      caption: 'A cut point never lands on a toolResult. Cutting mid-turn before an assistant message isolates the earlier part of that turn into turnPrefixMessages.',
      source: 'compaction.ts · isCutPointMessage / isTurnStartMessage / findProjectedCutPoint / prepareCompaction',
    },
    '4.9': {
      id: '4.9', title: 'One Compaction End-to-End', english: 'One compaction', kind: 'flow', category: 'FLOW', image: 'image 7.webp', page: 94,
      caption: 'At most two single-shot LLM calls. With default reserve = 16,384, history summary caps at 13,107 tokens and turn-prefix summary at 8,192 (further bounded by model maxTokens).',
      source: 'compaction.ts · compact / generateSummaryWithUsage / generateTurnPrefixSummary',
      steps: [
        step('prepare', 'Prepare compaction', 'prepareCompaction · cut / messages / fileOps', 'Picks the cut point on the projected path and gathers messages, prior summary, and file operations.'),
        step('hook', 'Before-compact hook', 'session_before_compact', 'Handlers may cancel compaction or supply a custom summary result (fromHook).', 'purple'),
        step('history', 'History summary', '≤ 0.8 × reserve · default 13,107', 'Generates or updates the rolling history summary in one standalone LLM request.', 'rose'),
        step('prefix', 'Turn-prefix summary', 'Split turn only · ≤ 0.5 × reserve · default 8,192', 'Runs only when the cut splits a turn mid-way; also bounded by model maxTokens.', 'rose'),
        step('append', 'Append compaction entry', 'fileOps + appendCompaction + snapshot', 'Appends summary, firstKeptEntryId, and full systemMessage snapshot; old JSONL lines stay immutable.'),
        step('notify', 'Notify completion', 'session_compact · compaction_end', 'Emits completion notifications after persistence.', 'purple'),
      ],
    },
    'prompt-cards': {
      id: 'prompt-cards', title: 'Nine Prompt Sections at a Glance', english: 'Named sections, ordered map', kind: 'cards', category: 'EXPLAINER', image: 'image 6.webp',
      caption: 'The system prompt is an ordered map of named sections, not one monolithic string. preamble is untagged; all others wrap in <name>…</name> and omit when empty.',
      source: 'buildSystemPromptSections() · system-prompt.ts', steps: PROMPT_SECTIONS_BY_LOCALE.en,
    },
    'patch-example': {
      id: 'patch-example', title: '123456 → 1234567: What a Patch Actually Sends', english: 'A complete section, not a character diff', kind: 'patch', category: 'EXPLAINER', image: 'image 10.webp',
      caption: 'The patch carries the complete replacement string "1234567", not the single appended character "7". Prior messages remain byte-for-byte unchanged.',
      source: 'diffSystemPromptSections() / getCurrentSystemMessage() / collapseSystemMessages()',
    },
    'compaction-explainer': {
      id: 'compaction-explainer', title: 'Before, Cut, and After Compaction', english: 'A conversation through compaction', kind: 'explainer', category: 'EXPLAINER', image: 'image 2.webp',
      caption: 'Trace projection changes across a teaching dialogue ("implement sort → add tests → deploy").',
      source: 'compaction.ts / session-manager.ts',
      steps: [
        step('before', 'Before compaction', 'buildSessionProjection', 'Model context contains the previous summary plus recent unsummarized turns.'),
        step('cut', 'Choose cut point', 'findProjectedCutPoint', 'Counts backward from the newest entry to estimate tokens, then snaps to the nearest valid cut point—here assistant "Tests passed", splitting the "add tests" turn.', 'amber'),
        step('compact', 'Generate summaries', 'compact', 'Updates history summary and separately summarizes the split turn prefix, appending a compaction entry and full system snapshot without modifying old JSONL lines.', 'rose'),
        step('after', 'Projected context after', 'buildSessionProjection', 'New context starts with the compaction system snapshot, followed by the new summary and verbatim messages from firstKeptEntryId onward.', 'green'),
      ],
    },
  },
  ja: {
    '4.1': {
      id: '4.1', title: 'システムプロンプトの節と順序', english: 'System prompt sections, in order', kind: 'prompt', category: 'STRUCTURE', image: 'image 9.webp', page: 75,
      caption: 'カスタムプロンプトは先頭 4 節の既定構築を置換します（preamble が置換され、tools・rules・docs は構築されません）。残りの節は順序を保ち、空節は省略されます。',
      source: 'system-prompt.ts · buildSystemPromptSections()', steps: PROMPT_SECTIONS_BY_LOCALE.ja,
    },
    '4.2': {
      id: '4.2', title: 'プロンプト変更がパッチになるまで', english: 'A prompt change becomes a patch', kind: 'sequence', category: 'SEQUENCE', image: 'image 1.webp', page: 79,
      caption: '過去のメッセージは書き換えられません。変更節は全文を送り、削除節は null を送ります。ツール変更も同じシステムメッセージに載ります。',
      source: 'agent-session.ts · system-prompt.ts:217 · agent-loop.ts:333 · ai/utils/transcript.ts:115',
      steps: [
        step('build', 'buildSystemPromptSections(options)', '現在のツール・スキル・文脈ファイル', 'AgentSession が現在の設定から順序付きセクションを再構築します。', 'amber'),
        step('replay', 'getCurrentSystemMessage(messages)', '既存システムメッセージを再実行', 'transcript を先頭から再生し、後出の同名節で上書きします。各メッセージ内では toolsRemoved の後に toolsAdded を適用。', 'teal'),
        step('diff', 'diffSystemPromptSections(prev, cur)', '変更なしなら undefined', '節単位で全文を比較します。変更は新全文、削除は null であり文字差分ではありません。', 'amber'),
        step('append', 'append SystemMessage', '{ content: "", sections: patch }', '新しいシステムメッセージを末尾に追加し、既存の transcript は不変のまま保ちます。', 'teal'),
        step('tools', 'toolsAdded / toolsRemoved', 'declareToolChanges · 同一メッセージ', 'ツール宣言の増減も同じシステムメッセージに同梱され、再生時は削除→追加の順で適用されます。', 'teal'),
        step('resolve', 'resolveTranscript(…)', 'その場で送信、または先頭へ統合', 'supportsMidConvoSystemMessages が true のときのみ原位置保持。既定 false では先頭に統合されキャッシュ接頭辞が変わります。', 'purple'),
      ],
    },
    '4.3': {
      id: '4.3', title: 'edit の 6 段階ゲート検査', english: 'The edit algorithm', kind: 'decision', category: 'DECISION', image: 'image 8.webp', page: 83,
      caption: '5 つの拒否経路と 1 つの書き込み経路。最初に失敗したゲートで即終了し、失敗時はディスクに一切書き込みません。',
      source: 'edit.ts · edit-diff.ts · file-mutation-queue.ts',
      steps: [
        step('read', '読込・BOM 除去・改行判定', 'ファイルと oldText/newText を LF 化', '最初の CRLF が最初の LF より前なら CRLF と判定。oldText は空不可。', 'green', 'oldText empty · "oldText must not be empty in path."'),
        step('match', '各 edit をまず完全一致検索', '1 つでも外れれば全 edit が曖昧一致へ', '曖昧正規化は NFKC・行末空白除去・スマートクォート変換・ハイフン統一・特殊空白置換を行います。', 'green', 'no match · "Could not find the exact text in path…"'),
        step('count', '一致件数の一意性検査', '全 edit を曖昧空間で件数カウント', '完全一致が 1 件でも、曖昧空間で引用符違いの別行と衝突すれば 2 件と判定され拒否されます。', 'green', 'more than one · "Found N occurrences of the text in path…"'),
        step('overlap', 'オフセット順に並べ重複検査', 'すべての範囲は元ファイル基準', 'ソート後に区間重複を検査。エラーの edits[i] / edits[j] はソート後インデックスを指します。', 'green', 'overlap · "edits[i] and edits[j] overlap in path…"'),
        step('apply', '逆オフセット順で置換適用', '曖昧経路では該当行のみ書き換え', '非対象行は元のバイト列を保持。結果が元ファイルと同一なら拒否します。', 'green', 'content unchanged · "No changes made to path…"'),
        step('write', 'BOM と改行を復元して書込', 'diff・unified patch・firstChangedLine を返却', '全 6 ゲート通過時のみ書き込み。同一実パスへの変更はキューで直列化されます。', 'green', 'write · "Successfully replaced N block(s) in path."'),
      ],
    },
    '4.4': {
      id: '4.4', title: '1 回のツール呼び出し・6 ステージ', english: 'One tool call, six stages', kind: 'flow', category: 'FLOW', image: 'image 3.webp', page: 84,
      caption: '拡張機能は検証済み引数を書き換えることも、呼び出し自体をブロックすることもできます。画像リサイズは tool_result 後に実行されます。',
      source: 'agent-loop.ts · prepareToolCall / finalizeExecutedToolCall · agent-session.ts · _beforeToolCall / _afterToolCall',
      steps: [
        step('prepare', '引数準備', 'prepareArguments · ツール別補正', 'ツール固有の prepareArguments が最初に引数を補正・整形します。', 'green'),
        step('validate', '引数検証', 'pi-schema / schema · 失敗 → isError', 'スキーマ検証は拡張の tool_call より前に実行され、失敗するとエラー toolResult になります。', 'green'),
        step('before', '呼び出し前フック', 'beforeToolCall → tool_call', 'execute と同一の引数オブジェクトを受け取り、event.input 書き換えや block が可能です。', 'purple'),
        step('execute', 'ツール実行', 'execute(id, params, signal, onUpdate, ctx)', '検証通過かつ未ブロック時に実行。例外は isError: true の toolResult へ変換されます。', 'green'),
        step('after', '呼び出し後フック', 'afterToolCall → tool_result → 画像縮小', '拡張が content・details・isError を差し替え可能。画像リサイズはこのフック完了後に行われます。', 'purple'),
        step('result', '結果永続化', 'toolResult message', '最終的な toolResult メッセージが transcript に保存されます。', 'blue'),
      ],
    },
    '4.5': {
      id: '4.5', title: '1 ターン会話もツリー構造', english: 'The one-turn session as a tree', kind: 'tree', category: 'TREE', image: 'image 11.webp', page: 88,
      caption: 'ファイルヘッダはツリー項目ではありません。最初の model_change が根となり、各エントリの parentId が直前を指します。',
      source: 'research/out/one-turn.txt · §session-jsonl',
      tree: [
        { id: 'header', label: 'header · session 01a10e5a… · version 3', note: '1 行目 · ファイルヘッダ（ツリー外）', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: '2cd13c47', label: '2cd13c47 · model_change · faux/faux-1', note: '2 行目 · parentId: null · 根', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'f99fc4be', label: 'f99fc4be · thinking_level_change · off', note: '3 行目', parent: '2cd13c47', depth: 1, tone: 'teal', prefix: '└─' },
        { id: 'ff9b46f6', label: 'ff9b46f6 · message · system', note: '4 行目 · 5 節・4 ツール', parent: 'f99fc4be', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'dd741bf1', label: 'dd741bf1 · message · user', note: '5 行目 · What does hello.txt say?', parent: 'ff9b46f6', depth: 3, tone: 'blue', prefix: '└─' },
        { id: '0f939fd7', label: '0f939fd7 · message · assistant', note: '6 行目 · toolCall read, call_1', parent: 'dd741bf1', depth: 4, tone: 'blue', prefix: '└─' },
        { id: '81cb0f01', label: '81cb0f01 · message · toolResult', note: '7 行目 · Hello from the capture kit.', parent: '0f939fd7', depth: 5, tone: 'green', prefix: '└─' },
        { id: '01f5647e', label: '01f5647e · message · assistant', note: '8 行目 · 再オープン時の葉ノード', parent: '81cb0f01', depth: 6, tone: 'rose', prefix: '└─' },
      ],
    },
    '4.6': {
      id: '4.6', title: '分岐セッションを再オープンする', english: 'A branched session, reopened', kind: 'tree', category: 'TREE', image: 'image 5.webp', page: 88,
      caption: 'ラベルもツリー項目であり追加すると葉ポインタが動きます。lb は a3 の子ですが a1 を指し、bs は a2 の子で fromId に lb を記録します。',
      source: 'research/out/sessions-tree.txt · session-manager.ts · branch() / _buildIndex()',
      tree: [
        { id: 'mc', label: 'mc · model_change', note: '2 行目 · 根', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'u1', label: 'u1 · user', note: '3 行目', parent: 'mc', depth: 1, tone: 'blue', prefix: '└─' },
        { id: 'a1', label: 'a1 · assistant', note: '4 行目 · ラベル "plan" の対象', parent: 'u1', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'u2', label: 'u2 · user', note: '5 行目 · ブランチ A', parent: 'a1', depth: 3, tone: 'blue', prefix: '├─' },
        { id: 'a2', label: 'a2 · assistant', note: '6 行目', parent: 'u2', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'bs', label: 'bs · branch_summary · fromId=lb', note: '10 行目 · 再オープン時の葉ノード', parent: 'a2', depth: 5, tone: 'rose', prefix: '└─' },
        { id: 'u3', label: 'u3 · user', note: '7 行目 · branch(a1) 後のブランチ B', parent: 'a1', depth: 3, tone: 'blue', prefix: '└─' },
        { id: 'a3', label: 'a3 · assistant', note: '8 行目', parent: 'u3', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'lb', label: 'lb · label · targetId=a1', note: '9 行目 · 親は a3（a1 ではない）', parent: 'a3', depth: 5, tone: 'gray', prefix: '└─' },
      ],
    },
    '4.7': {
      id: '4.7', title: 'ツリー項目からモデル文脈へ', english: 'From entries to model context', kind: 'flow', category: 'FLOW', image: 'image 4.webp', page: 90,
      caption: '現在パス上の最新圧縮だけが要約を供給します。圧縮スナップショットが分割前の元システムメッセージを置き換えます。',
      source: 'session-manager.ts · buildSessionPath / buildContextEntries / buildSessionProjection',
      steps: [
        step('path', 'パス選択', 'leaf → root · parentId · 反転', '葉から parentId を辿って根へ戻り反転します。他ブランチの兄弟ノードは含まれません。'),
        step('settings', '設定復元', '最新の thinking_level_change と model', 'thinkingLevel は最新変更値（既定 off）、model は最新の model_change または assistant から復元します。'),
        step('compaction', '圧縮適用', '[C] + kept + after C', '最新圧縮 C を先頭に置き、firstKeptEntryId〜C の保持項目（元システムメッセージ除く）と C 以降を連結します。'),
        step('edits', '文脈編集適用', 'target ごとの最新 context_edit', 'null は省略、非 null は内容置換。現在パス上の編集のみ適用されるためブランチ局所です。', 'rose'),
        step('messages', 'メッセージ変換', 'sessionEntryToContextMessages', 'message・custom_message・branch_summary を変換し、compaction は systemMessage スナップショットと要約を生成します。', 'blue'),
        step('context', '文脈確定', 'messages · thinkingLevel · model', 'buildSessionProjection が SessionContext を返します。モデルは JSONL を直接読みません。', 'blue'),
      ],
    },
    '4.8': {
      id: '4.8', title: '圧縮カットポイントの着地位置', english: 'Where the cut lands', kind: 'cut', category: 'STRUCTURE', image: 'image.webp', page: 93,
      caption: 'カットポイントは絶対に toolResult 上に落ちません。ターン途中の assistant 直前で切ると、ターン冒頭が独立した turnPrefixMessages になります。',
      source: 'compaction.ts · isCutPointMessage / isTurnStartMessage / findProjectedCutPoint / prepareCompaction',
    },
    '4.9': {
      id: '4.9', title: '1 回の圧縮フロー全体', english: 'One compaction', kind: 'flow', category: 'FLOW', image: 'image 7.webp', page: 94,
      caption: 'モデル呼び出しは最大 2 回（各 1 リクエスト）。既定 reserve=16,384 のとき履歴要約上限 13,107、ターン接頭辞要約上限 8,192 です。',
      source: 'compaction.ts · compact / generateSummaryWithUsage / generateTurnPrefixSummary',
      steps: [
        step('prepare', '圧縮準備', 'prepareCompaction · cut / messages / fileOps', '投影パス上のカット点を決め、要約対象メッセージ・前回要約・ファイル操作履歴を集めます。'),
        step('hook', '圧縮前フック', 'session_before_compact', 'ハンドラは圧縮を中止するか、独自結果（fromHook）を返せます。', 'purple'),
        step('history', '履歴要約', '≤ 0.8 × reserve · 既定 13,107', '履歴要約を生成・更新する独立した単発モデル呼び出しです。', 'rose'),
        step('prefix', 'ターン接頭辞要約', '分割ターン時のみ · ≤ 0.5 × reserve · 既定 8,192', 'ターン途中で分割された場合のみ追加実行されます。', 'rose'),
        step('append', '圧縮エントリ追記', 'fileOps + appendCompaction + スナップショット', '要約・firstKeptEntryId・完全な systemMessage スナップショットを追記。既存 JSONL 行は不変です。'),
        step('notify', '完了通知', 'session_compact · compaction_end', '永続化後に完了イベントを通知します。', 'purple'),
      ],
    },
    'prompt-cards': {
      id: 'prompt-cards', title: '9 種類のプロンプト節一覧', english: 'Named sections, ordered map', kind: 'cards', category: 'EXPLAINER', image: 'image 6.webp',
      caption: 'システムプロンプトは 1 本の文字列ではなく名前付き節の順序マップです。preamble はタグなし、その他は <name>…</name> で囲まれ空節は省略されます。',
      source: 'buildSystemPromptSections() · system-prompt.ts', steps: PROMPT_SECTIONS_BY_LOCALE.ja,
    },
    'patch-example': {
      id: 'patch-example', title: '123456 → 1234567：パッチの中身', english: 'A complete section, not a character diff', kind: 'patch', category: 'EXPLAINER', image: 'image 10.webp',
      caption: 'パッチが運ぶのは追加文字 "7" ではなく節の完全な新文字列 "1234567" です。過去のメッセージは 1 バイトも変わりません。',
      source: 'diffSystemPromptSections() / getCurrentSystemMessage() / collapseSystemMessages()',
    },
    'compaction-explainer': {
      id: 'compaction-explainer', title: '圧縮前・分割・圧縮後', english: 'A conversation through compaction', kind: 'explainer', category: 'EXPLAINER', image: 'image 2.webp',
      caption: '「ソート実装 → テスト追加 → デプロイ」の教材会話で投影の変化を追跡します。',
      source: 'compaction.ts / session-manager.ts',
      steps: [
        step('before', '圧縮前', 'buildSessionProjection', 'モデル文脈には前回要約と未要約の直近会話が含まれます。'),
        step('cut', 'カット点選択', 'findProjectedCutPoint', '最新項目から逆算してトークン見積もりを行い、最寄りの有効カット点へ揃えます。本例は assistant「テスト通過」で切り、「テスト追加」ターンを分割します。', 'amber'),
        step('compact', '要約生成', 'compact', '履歴要約を更新し、分割ターンの接頭辞を別途要約。圧縮項目と完全システムスナップショットを追記します。', 'rose'),
        step('after', '圧縮後の投影', 'buildSessionProjection', '新文脈は圧縮スナップショット、新要約、そして firstKeptEntryId 以降の逐語保持メッセージで構成されます。', 'green'),
      ],
    },
  },
  ko: {
    '4.1': {
      id: '4.1', title: '시스템 프롬프트 절 구성과 순서', english: 'System prompt sections, in order', kind: 'prompt', category: 'STRUCTURE', image: 'image 9.webp', page: 75,
      caption: '사용자 지정 프롬프트는 앞의 4개 기본 절을 대체합니다(preamble이 교체되고 tools, rules, docs는 생성되지 않음). 나머지 절은 고정 순서를 유지하며 빈 절은 생략됩니다.',
      source: 'system-prompt.ts · buildSystemPromptSections()', steps: PROMPT_SECTIONS_BY_LOCALE.ko,
    },
    '4.2': {
      id: '4.2', title: '프롬프트 변경이 패치가 되는 과정', english: 'A prompt change becomes a patch', kind: 'sequence', category: 'SEQUENCE', image: 'image 1.webp', page: 79,
      caption: '이전 메시지는 절대 수정되지 않습니다. 바뀐 절은 전체 새 텍스트를 보내고 삭제된 절은 null을 보내며, 도구 변경도 같은 시스템 메시지에 실립니다.',
      source: 'agent-session.ts · system-prompt.ts:217 · agent-loop.ts:333 · ai/utils/transcript.ts:115',
      steps: [
        step('build', 'buildSystemPromptSections(options)', '현재 도구, 스킬, 컨텍스트 파일', 'AgentSession이 현재 설정으로 순서가 있는 절 목록을 다시 생성합니다.', 'amber'),
        step('replay', 'getCurrentSystemMessage(messages)', '기존 시스템 메시지 재생', 'transcript를 순서대로 재생하며 뒤에 나온 동명 절이 앞 절을 덮어씁니다. 각 메시지에서는 toolsRemoved 뒤 toolsAdded를 적용합니다.', 'teal'),
        step('diff', 'diffSystemPromptSections(prev, cur)', '변경 없으면 undefined 반환', '절 단위로 전체 텍스트를 비교합니다. 수정은 전체 새 텍스트, 삭제는 null이며 문자 단위 diff가 아닙니다.', 'amber'),
        step('append', 'append SystemMessage', '{ content: "", sections: patch }', '새 시스템 메시지를 끝에 추가합니다. 기존 transcript 메시지는 바이트 단위로 유지됩니다.', 'teal'),
        step('tools', 'toolsAdded / toolsRemoved', 'declareToolChanges · 같은 메시지', '도구 선언 변경도 같은 시스템 메시지에 함께 실리며 재생 시 제거 후 추가 순서로 반영됩니다.', 'teal'),
        step('resolve', 'resolveTranscript(…)', '제자리 전송 또는 맨 앞으로 병합', 'supportsMidConvoSystemMessages가 true일 때만 제자리에 유지됩니다. 기본값 false는 맨 앞으로 병합해 캐시 접두사를 바꿉니다.', 'purple'),
      ],
    },
    '4.3': {
      id: '4.3', title: 'edit의 6단계 게이트 검사', english: 'The edit algorithm', kind: 'decision', category: 'DECISION', image: 'image 8.webp', page: 83,
      caption: '다섯 가지 거부 경로와 하나의 쓰기 경로. 처음 실패한 게이트가 결과를 결정하며 실패 시 파일을 건드리지 않습니다. 모든 치환은 원본 파일 기준입니다.',
      source: 'edit.ts · edit-diff.ts · file-mutation-queue.ts',
      steps: [
        step('read', '읽기, BOM 제거, 줄바꿈 감지', '파일과 oldText/newText를 LF로 정규화', '첫 CRLF가 첫 LF보다 앞이면 CRLF로 간주합니다. oldText는 비어 있을 수 없습니다.', 'green', 'oldText empty · "oldText must not be empty in path."'),
        step('match', '각 edit를 먼저 정확히 일치 검색', '하나라도 실패하면 전체가 퍼지 매칭으로 전환', '퍼지 정규화는 NFKC, 줄 끝 공백 제거, 스마트 따옴표 ASCII 변환, 대시 통일, 특수 공백 치환을 수행합니다.', 'green', 'no match · "Could not find the exact text in path…"'),
        step('count', '일치 횟수 유일성 검사', '모든 edit를 퍼지 공간에서 카운트', '정확 일치가 1회여도 퍼지 공간에서 따옴표 스타일만 다른 줄과 충돌하면 2회로 판정되어 거부됩니다.', 'green', 'more than one · "Found N occurrences of the text in path…"'),
        step('overlap', '오프셋 정렬 후 겹침 검사', '모든 범위는 원본 파일 기준', '정렬 뒤 치환 구간 겹침을 검사하며 오류의 edits[i] / edits[j]는 정렬 후 인덱스를 가리킵니다.', 'green', 'overlap · "edits[i] and edits[j] overlap in path…"'),
        step('apply', '역오프셋 순서로 치환 적용', '퍼지 경로는 닿은 줄만 다시 씀', '다른 줄은 원본 바이트를 유지합니다. 결과가 원본과 동일하면 거부합니다.', 'green', 'content unchanged · "No changes made to path…"'),
        step('write', 'BOM과 줄바꿈 복원 후 쓰기', 'diff, unified patch, firstChangedLine 반환', '6개 게이트를 모두 통과해야 쓰기합니다. 동일 실경로 쓰기는 큐로 직렬화됩니다.', 'green', 'write · "Successfully replaced N block(s) in path."'),
      ],
    },
    '4.4': {
      id: '4.4', title: '도구 호출 1회, 6단계 파이프라인', english: 'One tool call, six stages', kind: 'flow', category: 'FLOW', image: 'image 3.webp', page: 84,
      caption: '확장은 검증된 인자를 수정하거나 호출을 차단할 수 있습니다. 이미지 리사이즈는 tool_result 핸들러 완료 뒤에 수행됩니다.',
      source: 'agent-loop.ts · prepareToolCall / finalizeExecutedToolCall · agent-session.ts · _beforeToolCall / _afterToolCall',
      steps: [
        step('prepare', '인자 준비', 'prepareArguments · 도구별 보정', '도구 고유 prepareArguments가 먼저 입력 인자를 보정합니다.', 'green'),
        step('validate', '인자 검증', 'pi-schema / schema · 오류 → isError', '스키마 검증은 확장 tool_call 이벤트보다 먼저 실행되며 실패 시 오류 toolResult를 반환합니다.', 'green'),
        step('before', '호출 전 훅', 'beforeToolCall → tool_call', 'execute가 받을 동일 인자 객체를 받아 event.input을 수정하거나 block으로 차단할 수 있습니다.', 'purple'),
        step('execute', '도구 실행', 'execute(id, params, signal, onUpdate, ctx)', '검증 통과 및 미차단 시 실행되며 실행 오류도 isError: true toolResult로 변환됩니다.', 'green'),
        step('after', '호출 후 훅', 'afterToolCall → tool_result → 이미지 축소', '확장이 content, details, isError를 교체할 수 있습니다. 이미지 리사이즈는 이 훅 뒤에 실행됩니다.', 'purple'),
        step('result', '결과 영속화', 'toolResult message', '최종 toolResult 메시지가 transcript에 저장됩니다.', 'blue'),
      ],
    },
    '4.5': {
      id: '4.5', title: '단일 턴 세션도 트리 구조', english: 'The one-turn session as a tree', kind: 'tree', category: 'TREE', image: 'image 11.webp', page: 88,
      caption: '파일 헤더는 트리 항목이 아닙니다. 첫 model_change가 루트이며 각 항목의 parentId가 바로 앞 항목을 가리킵니다.',
      source: 'research/out/one-turn.txt · §session-jsonl',
      tree: [
        { id: 'header', label: 'header · session 01a10e5a… · version 3', note: '1행 · 파일 헤더 (트리 항목 아님)', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: '2cd13c47', label: '2cd13c47 · model_change · faux/faux-1', note: '2행 · parentId: null · 루트', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'f99fc4be', label: 'f99fc4be · thinking_level_change · off', note: '3행', parent: '2cd13c47', depth: 1, tone: 'teal', prefix: '└─' },
        { id: 'ff9b46f6', label: 'ff9b46f6 · message · system', note: '4행 · 5개 절, 4개 도구', parent: 'f99fc4be', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'dd741bf1', label: 'dd741bf1 · message · user', note: '5행 · What does hello.txt say?', parent: 'ff9b46f6', depth: 3, tone: 'blue', prefix: '└─' },
        { id: '0f939fd7', label: '0f939fd7 · message · assistant', note: '6행 · toolCall read, call_1', parent: 'dd741bf1', depth: 4, tone: 'blue', prefix: '└─' },
        { id: '81cb0f01', label: '81cb0f01 · message · toolResult', note: '7행 · Hello from the capture kit.', parent: '0f939fd7', depth: 5, tone: 'green', prefix: '└─' },
        { id: '01f5647e', label: '01f5647e · message · assistant', note: '8행 · 다시 열 때의 리프 노드', parent: '81cb0f01', depth: 6, tone: 'rose', prefix: '└─' },
      ],
    },
    '4.6': {
      id: '4.6', title: '분기된 세션 다시 열기', english: 'A branched session, reopened', kind: 'tree', category: 'TREE', image: 'image 5.webp', page: 88,
      caption: '레이블도 트리 항목이며 추가하면 리프 포인터가 이동합니다. lb는 a3의 자식이지만 a1을 가리키고, bs는 a2의 자식이면서 fromId에 lb를 기록합니다.',
      source: 'research/out/sessions-tree.txt · session-manager.ts · branch() / _buildIndex()',
      tree: [
        { id: 'mc', label: 'mc · model_change', note: '2행 · 루트', parent: null, depth: 0, tone: 'teal', prefix: '' },
        { id: 'u1', label: 'u1 · user', note: '3행', parent: 'mc', depth: 1, tone: 'blue', prefix: '└─' },
        { id: 'a1', label: 'a1 · assistant', note: '4행 · 레이블 "plan" 대상', parent: 'u1', depth: 2, tone: 'blue', prefix: '└─' },
        { id: 'u2', label: 'u2 · user', note: '5행 · 분기 A', parent: 'a1', depth: 3, tone: 'blue', prefix: '├─' },
        { id: 'a2', label: 'a2 · assistant', note: '6행', parent: 'u2', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'bs', label: 'bs · branch_summary · fromId=lb', note: '10행 · 다시 열 때의 리프 노드', parent: 'a2', depth: 5, tone: 'rose', prefix: '└─' },
        { id: 'u3', label: 'u3 · user', note: '7행 · branch(a1) 이후 분기 B', parent: 'a1', depth: 3, tone: 'blue', prefix: '└─' },
        { id: 'a3', label: 'a3 · assistant', note: '8행', parent: 'u3', depth: 4, tone: 'blue', prefix: '└─' },
        { id: 'lb', label: 'lb · label · targetId=a1', note: '9행 · 부모는 a1이 아니라 a3', parent: 'a3', depth: 5, tone: 'gray', prefix: '└─' },
      ],
    },
    '4.7': {
      id: '4.7', title: '트리 항목에서 모델 컨텍스트로', english: 'From entries to model context', kind: 'flow', category: 'FLOW', image: 'image 4.webp', page: 90,
      caption: '현재 경로의 최신 압축만 요약을 제공합니다. 압축 스냅샷이 분할 이전의 원본 시스템 메시지를 대체합니다.',
      source: 'session-manager.ts · buildSessionPath / buildContextEntries / buildSessionProjection',
      steps: [
        step('path', '경로 선택', 'leaf → root · parentId · 역순', '리프에서 parentId를 따라 루트까지 거슬러 올라간 뒤 뒤집습니다. 다른 분기의 형제 노드는 제외됩니다.'),
        step('settings', '설정 재구성', '최신 thinking_level_change 및 model', 'thinkingLevel은 최신 변경값(기본 off), model은 최신 model_change 또는 assistant 메시지에서 복원합니다.'),
        step('compaction', '압축 적용', '[C] + kept + after C', '최신 압축 C를 앞에 두고 firstKeptEntryId~C 유지 항목(원본 시스템 메시지 제외)과 C 이후 항목을 붙입니다.'),
        step('edits', '컨텍스트 편집 적용', 'target별 최신 context_edit', 'null은 대상 생략, 비-null은 내용만 교체합니다. 현재 경로에만 적용되므로 분기 국소적입니다.', 'rose'),
        step('messages', '메시지 변환', 'sessionEntryToContextMessages', 'message, custom_message, branch_summary가 메시지를 만들고 compaction은 systemMessage 스냅샷과 요약을 생성합니다.', 'blue'),
        step('context', '컨텍스트 완성', 'messages · thinkingLevel · model', 'buildSessionProjection이 SessionContext를 반환합니다. 모델은 JSONL 파일을 직접 읽지 않습니다.', 'blue'),
      ],
    },
    '4.8': {
      id: '4.8', title: '압축 분할 지점이 놓이는 곳', english: 'Where the cut lands', kind: 'cut', category: 'STRUCTURE', image: 'image.webp', page: 93,
      caption: '분할 지점은 절대 toolResult 위에 놓이지 않습니다. 턴 중간의 assistant 앞에서 자르면 턴 앞부분이 별도 turnPrefixMessages가 됩니다.',
      source: 'compaction.ts · isCutPointMessage / isTurnStartMessage / findProjectedCutPoint / prepareCompaction',
    },
    '4.9': {
      id: '4.9', title: '압축 1회의 전체 흐름', english: 'One compaction', kind: 'flow', category: 'FLOW', image: 'image 7.webp', page: 94,
      caption: '최대 2회의 단일 모델 호출을 수행합니다. 기본 reserve=16,384일 때 이력 요약 상한은 13,107, 턴 접두 요약 상한은 8,192입니다.',
      source: 'compaction.ts · compact / generateSummaryWithUsage / generateTurnPrefixSummary',
      steps: [
        step('prepare', '압축 준비', 'prepareCompaction · cut / messages / fileOps', '투영 경로에서 분할 지점을 고르고 요약할 메시지, 이전 요약, 파일 작업 목록을 수집합니다.'),
        step('hook', '압축 전 훅', 'session_before_compact', '핸들러가 압축을 취소하거나 직접 요약 결과(fromHook)를 제공할 수 있습니다.', 'purple'),
        step('history', '이력 요약', '≤ 0.8 × reserve · 기본 13,107', '이력 요약을 생성·갱신하는 독립 단일 모델 요청입니다.', 'rose'),
        step('prefix', '턴 접두 요약', '분할 턴 전용 · ≤ 0.5 × reserve · 기본 8,192', '턴 중간에서 잘린 경우에만 추가 실행됩니다.', 'rose'),
        step('append', '압축 항목 추가', 'fileOps + appendCompaction + 스냅샷', '요약, firstKeptEntryId, 전체 systemMessage 스냅샷을 추가합니다. 기존 JSONL 줄은 불변입니다.'),
        step('notify', '완료 알림', 'session_compact · compaction_end', '저장 완료 후 알림 이벤트를 발생시킵니다.', 'purple'),
      ],
    },
    'prompt-cards': {
      id: 'prompt-cards', title: '9가지 프롬프트 절 한눈에 보기', english: 'Named sections, ordered map', kind: 'cards', category: 'EXPLAINER', image: 'image 6.webp',
      caption: '시스템 프롬프트는 단일 문자열이 아니라 이름 있는 절들의 순서 맵입니다. preamble은 태그가 없고 나머지는 <name>…</name>으로 감싸며 빈 절은 생략됩니다.',
      source: 'buildSystemPromptSections() · system-prompt.ts', steps: PROMPT_SECTIONS_BY_LOCALE.ko,
    },
    'patch-example': {
      id: 'patch-example', title: '123456 → 1234567: 패치 안에 실제로 담긴 것', english: 'A complete section, not a character diff', kind: 'patch', category: 'EXPLAINER', image: 'image 10.webp',
      caption: '패치는 추가된 글자 "7"이 아니라 해당 절의 전체 새 문자열 "1234567"을 담습니다. 이전 메시지는 바이트 단위로 유지됩니다.',
      source: 'diffSystemPromptSections() / getCurrentSystemMessage() / collapseSystemMessages()',
    },
    'compaction-explainer': {
      id: 'compaction-explainer', title: '압축 전, 분할, 압축 후', english: 'A conversation through compaction', kind: 'explainer', category: 'EXPLAINER', image: 'image 2.webp',
      caption: '"정렬 구현 → 테스트 추가 → 배포" 예시 대화로 컨텍스트 투영 변화를 확인합니다.',
      source: 'compaction.ts / session-manager.ts',
      steps: [
        step('before', '압축 전', 'buildSessionProjection', '모델 컨텍스트에는 이전 요약과 아직 요약되지 않은 최근 대화가 들어 있습니다.'),
        step('cut', '분할 지점 선택', 'findProjectedCutPoint', '최신 항목부터 거꾸로 토큰을 추정한 뒤 가장 가까운 유효 분할 지점에 맞춥니다. 여기서는 assistant "테스트 통과"에서 잘라 "테스트 추가" 턴을 분할합니다.', 'amber'),
        step('compact', '요약 생성', 'compact', '이력 요약을 갱신하고 분할된 턴의 접두부를 별도로 요약해 압축 항목과 전체 시스템 스냅샷을 추가합니다.', 'rose'),
        step('after', '압축 후 투영', 'buildSessionProjection', '새 컨텍스트는 압축 스냅샷, 새 요약, 그리고 firstKeptEntryId부터 원문 그대로 유지되는 최근 메시지로 구성됩니다.', 'green'),
      ],
    },
  },
}

export const figures: Record<string, ManualFigureData> = FIGURES_BY_LOCALE['zh-CN']

export function getManualFigures(locale: SiteLocale): Record<string, ManualFigureData> {
  return FIGURES_BY_LOCALE[locale] || FIGURES_BY_LOCALE.en
}

export const cutEntries = [
  { role: 'C', label: 'previous summary', tone: 'gray' },
  { role: 'u', label: 'user', tone: 'blue' }, { role: 'a', label: 'assistant', tone: 'blue' }, { role: 't', label: 'toolResult', tone: 'green' },
  { role: 'a', label: 'assistant', tone: 'blue' }, { role: 't', label: 'toolResult', tone: 'green' },
  { role: 'u', label: 'user', tone: 'blue' }, { role: 'a', label: 'assistant', tone: 'blue' }, { role: 't', label: 'toolResult', tone: 'green' },
  { role: 'a', label: 'assistant', tone: 'blue' }, { role: 't', label: 'toolResult', tone: 'green' },
  { role: 'u', label: 'user', tone: 'blue' }, { role: 'a', label: 'assistant', tone: 'blue' }, { role: 't', label: 'toolResult', tone: 'green' },
  { role: 'a', label: 'assistant', tone: 'blue' },
]
