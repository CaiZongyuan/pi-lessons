<script setup lang="ts">
import { computed, ref } from 'vue'
import { withBase } from 'vitepress'
import { Button } from '@ui-sdk/vue/button'
import {
  Stepper,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperNext,
  StepperPrevious,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@ui-sdk/vue/stepper'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Motion } from 'motion-v'
import { useI18n, type SiteLocale } from '../lib/i18n'

interface LocalizedText {
  readonly en: string
  readonly 'zh-CN': string
  readonly ja: string
  readonly ko: string
}

interface Stage {
  readonly id: string
  readonly stepNum: string
  readonly shortTitle: LocalizedText
  readonly title: LocalizedText
  readonly book: LocalizedText
  readonly bookLink: string
  readonly sourcePath: string
  readonly lineBudget: string
  readonly minimalCode: string
  readonly okTrace: Record<SiteLocale, readonly string[]>
  readonly faultLabel: LocalizedText
  readonly faultTrace: Record<SiteLocale, readonly string[]>
  readonly whyBreaks: LocalizedText
  readonly nextUnlock: LocalizedText
  readonly solvedBy: LocalizedText
}

const UI_COPY: Record<
  SiteLocale,
  {
    stepperAria: string
    prev: string
    next: string
    prevAria: string
    nextAria: string
    faultAria: string
    faultOn: string
    faultOff: string
    codeHead: string
    solvedLabel: string
    okHead: string
    readBtn: string
    upgradePrefix: string
    completeLabel: string
    whyLabel: string
  }
> = {
  en: {
    stepperAria: 'Zero to Hero 6-stage evolution ladder',
    prev: '← Previous Stage',
    next: 'Next Stage →',
    prevAria: 'Go to previous evolution stage',
    nextAria: 'Advance to next evolution stage',
    faultAria: 'Inject real production failure for this stage',
    faultOn: 'Failure Injected (watch it break)',
    faultOff: 'Happy-Path Trace',
    codeHead: 'Minimal Mental Model (from scratch)',
    solvedLabel: 'What this stage solves: ',
    okHead: 'Concrete Trace: "add tests to utils.ts and deploy"',
    readBtn: 'Read',
    upgradePrefix: 'Fix it with the next layer → Stage',
    completeLabel: 'Full Loop Complete: ',
    whyLabel: 'Why it breaks (motivation for next stage): ',
  },
  'zh-CN': {
    stepperAria: 'Zero to Hero 六阶段演进路径',
    prev: '← 上一阶段',
    next: '下一阶段 →',
    prevAria: '回退上一演进阶段',
    nextAria: '升级到下一演进阶段',
    faultAria: '注入当前阶段的真实生产故障',
    faultOn: '已注入故障（看它为什么崩）',
    faultOff: '正常运行轨迹',
    codeHead: '最小心智模型（从零搭起的核心骨架）',
    solvedLabel: '本阶段解决了什么：',
    okHead: '具体单轮追踪：任务“给 utils.ts 补单测并部署”',
    readBtn: '阅读',
    upgradePrefix: '用下一层架构修复它 → Stage',
    completeLabel: '完整闭环：',
    whyLabel: '为什么要继续演进（Why it breaks）：',
  },
  ja: {
    stepperAria: 'Zero to Hero 6 段階アーキテクチャ進化パス',
    prev: '← 前の段階',
    next: '次の段階 →',
    prevAria: '前の進化段階へ戻る',
    nextAria: '次の進化段階へ進む',
    faultAria: '現在の段階に実運用障害を注入',
    faultOn: '障害注入中（なぜ壊れるかを見る）',
    faultOff: '正常実行トレース',
    codeHead: '最小メンタルモデル（ゼロから組む骨格）',
    solvedLabel: 'この段階で解決すること：',
    okHead: '具体トレース：「utils.ts にテストを追加してデプロイ」',
    readBtn: '読む',
    upgradePrefix: '次のレイヤーで修復 → Stage',
    completeLabel: '完全なループ：',
    whyLabel: 'なぜ破綻するか（次段階の必然性）：',
  },
  ko: {
    stepperAria: 'Zero to Hero 6단계 아키텍처 진화 경로',
    prev: '← 이전 단계',
    next: '다음 단계 →',
    prevAria: '이전 진화 단계로 이동',
    nextAria: '다음 진화 단계로 이동',
    faultAria: '현재 단계에 실제 운영 장애 주입',
    faultOn: '장애 주입됨 (왜 깨지는지 확인)',
    faultOff: '정상 실행 트레이스',
    codeHead: '최소 멘탈 모델 (바닥부터 만드는 핵심 골격)',
    solvedLabel: '이 단계가 해결하는 문제: ',
    okHead: '구체적 트레이스: “utils.ts 테스트 추가 후 배포”',
    readBtn: '읽기',
    upgradePrefix: '다음 레이어로 해결 → Stage',
    completeLabel: '완전한 루프: ',
    whyLabel: '왜 깨지는가 (다음 단계의 필연성): ',
  },
}

const STAGES: readonly Stage[] = [
  {
    id: 'stage-0',
    stepNum: '0',
    shortTitle: { en: 'Raw Stream', 'zh-CN': '裸模型流', ja: '素のストリーム', ko: '원시 스트림' },
    title: {
      en: 'Stage 0 · 15-Line Raw LLM Stream (A Brain Without Hands)',
      'zh-CN': 'Stage 0 · 15 行裸 LLM 流式调用（没有手脚的大脑）',
      ja: 'Stage 0 · 15 行の素の LLM ストリーム（手足のない頭脳）',
      ko: 'Stage 0 · 15줄 원시 LLM 스트림 (손발 없는 두뇌)',
    },
    book: { en: 'Pi Agent · Lesson 0', 'zh-CN': 'Pi Agent · 起步课', ja: 'Pi Agent · 入門', ko: 'Pi Agent · 입문' },
    bookLink: '/pi-agent/zero-to-hero',
    sourcePath: 'packages/ai/src/api/stream.ts',
    lineBudget: '~15 LOC',
    minimalCode: `const s = stream(model, { systemPrompt, messages })
for await (const ev of s) {
  if (ev.type === "text_delta") process.stdout.write(ev.delta)
}`,
    okTrace: {
      en: [
        'USER: "Add unit tests for utils.ts and deploy"',
        'PI-AI: Unified SSE parser + O(n) StreamingJsonParser emits deltas',
        'MODEL: Can only guess what utils.ts contains and print unverified code',
      ],
      'zh-CN': [
        'USER: "给 utils.ts 补单测并部署"',
        'PI-AI: 统一 SSE 解析 + O(n) StreamingJsonParser 流式输出',
        'MODEL: 只能口头猜想 utils.ts 的内容并输出一段未验证代码',
      ],
      ja: [
        'USER: 「utils.ts に単体テストを追加してデプロイして」',
        'PI-AI: 共通 SSE パーサが text_delta を順次出力',
        'MODEL: 実ファイルを読めず、推測のコードを返すだけ',
      ],
      ko: [
        'USER: "utils.ts 단위 테스트를 추가하고 배포해줘"',
        'PI-AI: 통합 SSE 파서가 text_delta를 스트리밍 출력',
        'MODEL: 실제 파일을 읽지 못하고 추측 코드만 출력',
      ],
    },
    faultLabel: {
      en: 'Failure: Model asks to read real file utils.ts',
      'zh-CN': '触发痛点：模型要求读取真实文件 utils.ts',
      ja: '障害発生：モデルが実ファイル utils.ts の読み取りを要求',
      ko: '장애 발생: 모델이 실제 파일 utils.ts 읽기를 요청',
    },
    faultTrace: {
      en: [
        'MODEL emits toolCall("read", { path: "src/utils.ts" })',
        '❌ No tool runner and no outer loop: stream ends with stopReason="toolUse"',
        '❌ Human has to manually copy-paste file contents into the next prompt',
      ],
      'zh-CN': [
        'MODEL 产出 toolCall("read", { path: "src/utils.ts" })',
        '❌ 无工具执行器，也无二次调用循环：流直接 stopReason="toolUse" 结束',
        '❌ 用户被迫手动复制文件内容再贴回下一轮',
      ],
      ja: [
        'MODEL が toolCall("read", { path: "src/utils.ts" }) を出力',
        '❌ ツール実行器もループもなく stopReason="toolUse" で停止',
        '❌ 人間がファイルを手動コピーして貼り直す羽目に',
      ],
      ko: [
        'MODEL이 toolCall("read", { path: "src/utils.ts" }) 반환',
        '❌ 도구 실행기와 루프가 없어 stopReason="toolUse"로 종료',
        '❌ 사람이 직접 파일 내용을 복사해 다음 프롬프트에 붙여넣어야 함',
      ],
    },
    whyBreaks: {
      en: 'One-shot stream() only moves text. The moment a model emits toolUse, you need an outer loop to execute tools and feed toolResult back.',
      'zh-CN': '一次性的 stream() 只有文本输入输出。只要模型发出 toolUse，就需要外层循环替它执行工具并把 toolResult 喂回下一轮。',
      ja: '単発の stream() では toolUse を処理できません。ツールを実行し toolResult を返す外側のループが必要です。',
      ko: '단발성 stream()은 toolUse를 처리할 수 없습니다. 도구를 실행해 toolResult를 다시 넣는 외부 루프가 필요합니다.',
    },
    nextUnlock: {
      en: 'Move to Stage 1: wire a 60-line tool loop.',
      'zh-CN': '进入 Stage 1：用 60 行 while 循环接通工具调用。',
      ja: 'Stage 1 へ：60 行のツールループを接続します。',
      ko: 'Stage 1로 이동: 60줄 도구 루프를 연결합니다.',
    },
    solvedBy: {
      en: 'Unified multi-provider streaming (pi-ai) with O(n) incremental JSON argument parsing.',
      'zh-CN': '建立统一的多提供商流式协议（pi-ai）与 O(n) StreamingJsonParser。',
      ja: '複数プロバイダを統一するストリームプロトコル（pi-ai）を確立。',
      ko: '멀티 프로바이더 통합 스트리밍 프로토콜(pi-ai)을 구축합니다.',
    },
  },
  {
    id: 'stage-1',
    stepNum: '1',
    shortTitle: { en: 'Tool Loop', 'zh-CN': '工具循环', ja: 'ツールループ', ko: '도구 루프' },
    title: {
      en: 'Stage 1 · 60-Line Coding Loop (Read, Edit, Run Bash)',
      'zh-CN': 'Stage 1 · 60 行极简工具循环（能读能改能跑命令）',
      ja: 'Stage 1 · 60 行の最小ツールループ（読取・編集・コマンド実行）',
      ko: 'Stage 1 · 60줄 최소 도구 루프 (읽기·편집·명령 실행)',
    },
    book: { en: 'Pi Agent · Ch 03', 'zh-CN': 'Pi Agent · 第 3 章', ja: 'Pi Agent · 入門', ko: 'Pi Agent · 입문' },
    bookLink: '/pi-agent/zero-to-hero',
    sourcePath: 'packages/agent/src/agent-loop.ts',
    lineBudget: '~60 LOC',
    minimalCode: `while (true) {
  const msg = await streamAssistant(model, context)
  if (!msg.toolCalls.length) break
  const results = await runTools(msg.toolCalls)
  context.messages.push(msg, ...results)
}`,
    okTrace: {
      en: [
        'Turn 1: read("src/utils.ts") → edit("src/utils.test.ts") → bash("pnpm test")',
        'Turn 2: Sees green tests and replies "Tests added and passing"',
        'State: In-memory context.messages array only',
      ],
      'zh-CN': [
        'Turn 1: read("src/utils.ts") → edit("src/utils.test.ts") → bash("pnpm test")',
        'Turn 2: 看到测试全绿，回复“单测已补齐并通过”',
        '状态：纯内存数组 context.messages，跑完即结束',
      ],
      ja: [
        'Turn 1: read("src/utils.ts") → edit("src/utils.test.ts") → bash("pnpm test")',
        'Turn 2: テスト通過を確認して完了報告',
        '状態：メモリ上の context.messages 配列のみ',
      ],
      ko: [
        'Turn 1: read("src/utils.ts") → edit("src/utils.test.ts") → bash("pnpm test")',
        'Turn 2: 테스트 통과 확인 후 완료 응답',
        '상태: 메모리 내 context.messages 배열만 존재',
      ],
    },
    faultLabel: {
      en: 'Failure: Mid-run user steering + 80-turn context overflow',
      'zh-CN': '触发痛点：中途插话纠偏 + 80 轮长会话爆上下文',
      ja: '障害発生：実行中の軌道修正 + 80 ターンでコンテキスト溢れ',
      ko: '장애 발생: 실행 중 방향 전환 + 80턴 컨텍스트 초과',
    },
    faultTrace: {
      en: [
        'User interjects mid-run: "Skip deploy, only run lint" → no queue to steer cleanly',
        'Turn 42 exceeds contextWindow → HTTP 400 overflow wipes session momentum',
        'Switching providers mid-session → foreign thinking blocks & orphan toolResults fail validation',
      ],
      'zh-CN': [
        '工具跑了一半用户插话“先别部署，只跑 lint” → 无队列可接，要么粗暴 Ctrl-C 丢上下文',
        '第 42 轮 token 超过 contextWindow → API 直接 400 overflow，整段历史报废',
        '切换另一家模型续聊 → 跨提供商思考块/孤儿 toolResult 触发协议校验失败',
      ],
      ja: [
        '実行途中の割り込み指示を受けるキューがなく、Ctrl-C で強制停止するしかない',
        '42 ターン目で contextWindow 超過 → 400 エラーでセッション継続不能',
        'モデル切替時に他社 thinking ブロックや孤児 toolResult で検証エラー',
      ],
      ko: [
        '실행 도중 사용자 개입을 받을 큐가 없어 Ctrl-C로 강제 중단해야 함',
        '42턴에서 contextWindow 초과 → HTTP 400 오류로 세션 중단',
        '모델 전환 시 타사 thinking 블록·고아 toolResult로 검증 실패',
      ],
    },
    whyBreaks: {
      en: 'A naive while loop lacks steering/follow-up queues, append-only branching history, safe compaction cuts, cross-provider transforms, and eval-free validation.',
      'zh-CN': '简单 while 循环没有中途引导队列（Steering/Follow-up）、没有持久化树和压缩边界，也没有跨模型消息改写与无 eval 参数校验。',
      ja: '単純な while ループには割り込みキュー、分岐可能な JSONL 履歴、安全な圧縮境界、クロスプロバイダ変換がありません。',
      ko: '단순 while 루프에는 스티어링/후속 큐, 분기 가능한 JSONL 트리, 안전한 압축 경계, 크로스 프로바이더 변환이 없습니다.',
    },
    nextUnlock: {
      en: 'Move to Stage 2: complete Pi Agent runtime.',
      'zh-CN': '进入 Stage 2：补齐 AgentSession、双队列、JSONL 分支树、Compaction 与 pi-schema。',
      ja: 'Stage 2 へ：Pi Agent ランタイム全体へ拡張します。',
      ko: 'Stage 2로 이동: 완전한 Pi Agent 런타임으로 확장합니다.',
    },
    solvedBy: {
      en: 'Turns a chat model into a minimal multi-step coding loop.',
      'zh-CN': '把单轮回答升级为可自主迭代多轮的最小智能体闭环。',
      ja: '単発応答から自律的な複数ターン実行ループへ進化。',
      ko: '단발 응답을 자율 다중 턴 코딩 루프로 끌어올립니다.',
    },
  },
  {
    id: 'stage-2',
    stepNum: '2',
    shortTitle: { en: 'Pi Agent', 'zh-CN': 'Pi Agent', ja: 'Pi Agent', ko: 'Pi Agent' },
    title: {
      en: 'Stage 2 · Full Pi Agent (Branchable, Compactable, Extensible)',
      'zh-CN': 'Stage 2 · 完整 Pi Agent（单机可分支、可压缩、可扩展）',
      ja: 'Stage 2 · 完全な Pi Agent（分岐・圧縮・拡張・隔離）',
      ko: 'Stage 2 · 완전한 Pi Agent (분기·압축·확장·격리)',
    },
    book: { en: 'Pi Agent · Full Book', 'zh-CN': 'Pi Agent · 全书', ja: 'Pi Agent · ガイド', ko: 'Pi Agent · 가이드' },
    bookLink: '/pi-agent/',
    sourcePath: 'packages/coding-agent/src/core/agent-session.ts',
    lineBudget: 'AgentSession',
    minimalCode: `runLoop({ getSteeringMessages, getFollowUpMessages })
sessionManager.append(entry) // append-only JSONL tree (id / parentId)
transformMessages(history, targetModel) // drops foreign thinking (v1.3+)
compile(tool.parameters) // pi-schema eval-free closures`,
    okTrace: {
      en: [
        'Steering interrupts inner loop; follow-up queues outer loop; agent_settled fires once',
        'JSONL appends branchable tree; compaction cuts safely off toolResult boundaries',
        'Supports MCP 2026-07-28, Codemode api(), and Gondolin 0.14.0 QEMU Micro-VM',
      ],
      'zh-CN': [
        'Steering 内循环插队生效，Follow-up 外循环排队，最终发一次 agent_settled',
        'JSONL 追加写入分支树；接近阈值时沿非 toolResult 切点执行 Compaction',
        '支持 MCP 2026-07-28、Codemode api() 沙箱与 Gondolin 0.14.0 微型虚拟机',
      ],
      ja: [
        'Steering/Follow-up の二層キューと 1 回限りの agent_settled 完了通知',
        'JSONL 分岐ツリー追記＋toolResult を跨がない安全な Compaction',
        'MCP 2026-07-28・Codemode api()・Gondolin 0.14.0 Micro-VM に対応',
      ],
      ko: [
        'Steering/Follow-up 이중 큐와 단 1회 발행되는 agent_settled 완료 신호',
        'JSONL 분기 트리 추가 및 toolResult 경계를 지키는 안전한 Compaction',
        'MCP 2026-07-28, Codemode api(), Gondolin 0.14.0 Micro-VM 지원',
      ],
    },
    faultLabel: {
      en: 'Failure: SIGKILL / laptop sleep at deploy() step 6/10',
      'zh-CN': '触发痛点：deploy() 跑到第 6/10 步遭遇 SIGKILL / 合盖断电',
      ja: '障害発生：deploy() 6/10 ステップ目で SIGKILL / スリープ',
      ko: '장애 발생: deploy() 6/10 단계에서 SIGKILL / 절전 종료',
    },
    faultTrace: {
      en: [
        'JSONL ends at assistant(toolCall: deploy) — zero record that deploy started',
        '❌ Streamed text, 6 printed deploy lines, and extension state vanish',
        '❌ Next process cannot tell if deploy ran: blindly re-running risks double deploy!',
      ],
      'zh-CN': [
        '磁盘 JSONL 停在 assistant(toolCall: deploy) 一行，没有任何执行中记录',
        '❌ 流式半截输出、已打印的 6 行日志、扩展内存状态全部蒸发',
        '❌ 重启后无法判断 deploy 是否已造成外部副作用：盲目重跑会重复部署！',
      ],
      ja: [
        'JSONL は assistant(toolCall: deploy) 行で止まり、開始記録が残らない',
        '❌ 途中の 6 行ログも拡張メモリ状態も消失',
        '❌ 再起動後に副作用の発生有無が分からず、再実行は二重デプロイの危険',
      ],
      ko: [
        'JSONL이 assistant(toolCall: deploy)에서 멈춰 실행 시작 기록이 전혀 없음',
        '❌ 이미 출력된 6줄 로그와 확장 메모리 상태가 모두 증발',
        '❌ 재시작 후 부수효과 발생 여부를 알 수 없어 재실행 시 중복 배포 위험',
      ],
    },
    whyBreaks: {
      en: 'JSONL preserves completed turns, NOT in-flight turns. When killed mid-tool, disk state cannot distinguish whether external side effects already fired.',
      'zh-CN': 'JSONL 只保存了“已完成的对话行”，没有保存“进行中的轮次”。在工具执行半途崩溃时，磁盘无法区分副作用是否已经发生。',
      ja: 'JSONL は完了済み会話は残しても「進行中ターン」を残しません。実行途中クラッシュ時に副作用の有無を判別できません。',
      ko: 'JSONL은 완료된 대화만 보존할 뿐 진행 중인 턴을 보존하지 못합니다. 도구 실행 중 크래시 시 부수효과 여부를 구분할 수 없습니다.',
    },
    nextUnlock: {
      en: 'Move to Stage 3: Pi Durable atomic commit gate & side-effect sandwich.',
      'zh-CN': '进入 Stage 3：引入 Pi Durable，把意图检查点、进度与业务文档收拢进原子提交。',
      ja: 'Stage 3 へ：Pi Durable の原子コミットと副作用サンドイッチを導入。',
      ko: 'Stage 3으로 이동: Pi Durable의 원자 커밋 게이트와 부수효과 샌드위치 도입.',
    },
    solvedBy: {
      en: 'Production single-process coding agent with queues, compaction, extensions, and schemas.',
      'zh-CN': '解决单进程编码智能体的交互队列、上下文压缩、跨模型切换与插件总线问题。',
      ja: '単一プロセスでの割り込み制御・圧縮・スキーマ検証・拡張システムを完備。',
      ko: '단일 프로세스 코딩 에이전트의 큐 제어, 압축, 스키마 검증, 확장 시스템을 완성합니다.',
    },
  },
  {
    id: 'stage-3',
    stepNum: '3',
    shortTitle: { en: 'Pi Durable', 'zh-CN': 'Pi Durable', ja: 'Pi Durable', ko: 'Pi Durable' },
    title: {
      en: 'Stage 3 · Pi Durable (Atomic Commits, 6-State sleeping & Signals)',
      'zh-CN': 'Stage 3 · Pi Durable（原子提交、6 态任务与审批休眠）',
      ja: 'Stage 3 · Pi Durable（原子コミット・6 状態 sleeping・シグナル）',
      ko: 'Stage 3 · Pi Durable (원자 커밋, 6상태 sleeping 및 시그널)',
    },
    book: { en: 'Pi Durable · Full Book', 'zh-CN': 'Pi Durable · 全书', ja: 'Pi Durable · ガイド', ko: 'Pi Durable · 가이드' },
    bookLink: '/pi-durable/',
    sourcePath: 'packages/durable/src/harness/tool.ts',
    lineBudget: 'Harness',
    minimalCode: `await tx.commit([intentCheckpoint(replay: "unsafe"), docDelta])
// ↓ side effects always run OUTSIDE storage transactions ↓
const out = await tool.execute(args) // or return { kind: "sleep", signals }
await tx.commit([toolResult(out), liveUpdate]) // group + deferred commit`,
    okTrace: {
      en: [
        'SIGKILL at deploy 6/10 → replay="unsafe" emits interrupted keeping all 6 committed lines',
        'replay="safe" read-only tools rerun cleanly; approval gates park via sleeping + defineSignal',
        'v1.11 group + deferred commits (persistWithinMs=1000) scale 128 convs to ~440 runs/s',
      ],
      'zh-CN': [
        'SIGKILL 发生在 deploy 第 6/10 步 → 重开存储，replay="unsafe" 自动合成 interrupted 并保留已提交 6 行日志',
        'replay="safe" 的只读工具自动重跑；审批工具返回 sleeping 挂起等待 defineSignal 唤醒',
        'v1.11 组提交 + 延迟提交（persistWithinMs=1000）将 128 并发吞吐提升至 ~440 runs/s',
      ],
      ja: [
        'deploy 6/10 で SIGKILL → replay="unsafe" が 6 行ログ付き interrupted を安全に合成',
        'replay="safe" は再実行、承認待ちは sleeping + defineSignal で永続スリープ',
        'v1.11 グループ＋遅延コミットにより 128 並行で ~440 runs/s を達成',
      ],
      ko: [
        'deploy 6/10에서 SIGKILL → replay="unsafe"가 6줄 로그 포함 interrupted 결과를 안전하게 합성',
        'replay="safe"는 재실행, 승인 대기는 sleeping + defineSignal로 영구 대기',
        'v1.11 그룹+지연 커밋으로 128 동시 세션 ~440 runs/s 달성',
      ],
    },
    faultLabel: {
      en: 'Failure: Remote SSH execution + terminals surviving restarts',
      'zh-CN': '触发痛点：命令要跑在远端服务器 + 终端要在重启后继续活着',
      ja: '障害発生：遠隔 SSH 実行 + 再起動を超えて生きる対話端末',
      ko: '장애 발생: 원격 SSH 실행 + 재시작 후에도 살아남는 터미널',
    },
    faultTrace: {
      en: [
        'NodeExecutionEnv only touches local disk; ad-hoc SSH drops kill remote dev servers/vim',
        '❌ Windows child trees leak orphan grandchildren; remote internal HTTP & stdio MCP need tunneling',
      ],
      'zh-CN': [
        '本地 NodeExecutionEnv 只能读写本机文件；SSH 临时命令一断网，远端 dev server/vim 立刻死掉',
        '❌ Windows 下子进程容易遗留孤儿孙进程；远端内网 HTTP 与 stdio MCP 无法安全直连',
      ],
      ja: [
        'NodeExecutionEnv はローカル限定。一時 SSH が切れると遠隔 vim / 開発サーバも即死',
        '❌ Windows の孫プロセス残留や遠隔 stdio MCP / 内部 HTTP 通信が課題に',
      ],
      ko: [
        'NodeExecutionEnv는 로컬 전용. 임시 SSH가 끊기면 원격 dev server/vim도 즉시 종료',
        '❌ Windows 고아 손자 프로세스 누수 및 원격 stdio MCP / 내부 HTTP 통신 문제 발생',
      ],
    },
    whyBreaks: {
      en: 'Durable preserves the state machine, but tools still need a reliable cross-OS, cross-network execution daemon for files, process trees, and kept PTYs.',
      'zh-CN': 'Durable 保证了状态机持久不丢，但工具仍需穿过边界操作本机或远端机器上的文件系统、进程树与交互式 PTY。',
      ja: 'Durable が状態機械を守っても、OS やネットワークを跨ぐファイル・プロセス・永続 PTY の実行基盤が必要です。',
      ko: 'Durable이 상태 머신을 지켜주더라도 OS와 네트워크를 넘나드는 파일·프로세스·영구 PTY 실행 데몬이 필요합니다.',
    },
    nextUnlock: {
      en: 'Move to Stage 4: attach the Rust pi-env daemon.',
      'zh-CN': '进入 Stage 4：接入 Rust 编写的 pi-env 远程执行与持久化 PTY 守护进程。',
      ja: 'Stage 4 へ：Rust 製 pi-env デーモンを接続します。',
      ko: 'Stage 4로 이동: Rust 기반 pi-env 데몬을 연결합니다.',
    },
    solvedBy: {
      en: 'Turns arbitrary SIGKILL crashes into deterministic pauses with explicit side-effect replay rules.',
      'zh-CN': '用“原子提交 + 副作用三明治 + 6 态休眠/信号”把崩溃变成可确定恢复的暂停。',
      ja: '原子コミットと副作用サンドイッチにより、任意の SIGKILL を決定的な一時停止へ変えます。',
      ko: '원자 커밋과 부수효과 샌드위치로 임의의 SIGKILL을 결정론적 일시 정지로 바꿉니다.',
    },
  },
  {
    id: 'stage-4',
    stepNum: '4',
    shortTitle: { en: 'pi-env Daemon', 'zh-CN': 'pi-env 守护', ja: 'pi-env デーモン', ko: 'pi-env 데몬' },
    title: {
      en: 'Stage 4 · pi-env (Rust Binary Protocol, Kept PTYs & PQ Relay)',
      'zh-CN': 'Stage 4 · pi-env（Rust 二进制守护进程、持久 PTY 与后量子中继）',
      ja: 'Stage 4 · pi-env（Rust 二進フレーム・永続 PTY・耐量子中継）',
      ko: 'Stage 4 · pi-env (Rust 바이너리 데몬, 영구 PTY 및 양자내성 중계)',
    },
    book: { en: 'Pi Durable · Ch 11.3', 'zh-CN': 'Pi Durable · 第 11.3 节', ja: 'Pi Durable · 入門', ko: 'Pi Durable · 입문' },
    bookLink: '/pi-durable/zero-to-hero',
    sourcePath: 'packages/env/daemon/src/',
    lineBudget: '18.5K Rust',
    minimalCode: `// 13-byte big-endian binary framing v1 (priority scheduling)
pi-env serve --token <hex>   // FS, nucleo search, Job Objects, MCP Pipe
pi-env hold                  // 4 MiB ring-buffer PTY outliving restarts
pi-env agent                 // X25519MLKEM768 outbound Radius relay`,
    okTrace: {
      en: [
        'Same Durable tools target local disk, SSH servers, or NAT-behind Radius hosts transparently',
        'pi-env hold keeps interactive PTYs alive across disconnects; pi-env http exposes connectionFetch()',
        'Windows uses Job Objects + embedded ConPTY to eliminate orphan processes',
      ],
      'zh-CN': [
        '同一套 Durable 工具零改动切换本机、SSH 远端机或无公网 IP 的 Radius 中继机',
        'pi-env hold 保活 PTY 终端；pi-env http 提供受控 connectionFetch() 与 1 MiB 流控',
        'Windows 侧用 Job Objects + 嵌入式 ConPTY 彻底根除孤儿进程',
      ],
      ja: [
        '同一の Durable ツールがローカル・SSH・NAT 配下 Radius ノードを透過的に操作',
        'pi-env hold が PTY を永続保活し、pi-env http が connectionFetch() を提供',
        'Windows では Job Objects と組込 ConPTY で孤児プロセスを根絶',
      ],
      ko: [
        '동일한 Durable 도구가 로컬·SSH·NAT 뒤 Radius 노드를 투명하게 제어',
        'pi-env hold가 PTY를 영구 유지하고 pi-env http가 connectionFetch()를 제공',
        'Windows에서 Job Objects와 내장 ConPTY로 고아 프로세스를 근절',
      ],
    },
    faultLabel: {
      en: 'Failure: 30 concurrent sessions + multi-user sharing + live plugin edits',
      'zh-CN': '触发痛点：同时开 30 个会话 + 多人共享 + 在线热改插件',
      ja: '障害発生：30 セッション同時運用 + 共有権限 + プラグイン即時編集',
      ko: '장애 발생: 30개 세션 동시 운영 + 다중 공유 + 플러그인 실시간 수정',
    },
    faultTrace: {
      en: [
        '❌ One process hosting 30 sessions: a single buggy plugin OOM kills every session',
        '❌ Localhost cookies leak across ports; session agents could mutate global credentials/docs',
        '❌ Editing one plugin forces full server restart, dropping active streams and browser drafts',
      ],
      'zh-CN': [
        '❌ 单进程跑 30 个会话：一个坏插件 OOM 直接拖死全部会话',
        '❌ 浏览器用 Cookie 认证在 localhost 跨端口泄漏；所有会话共享全局权限，Agent 易越权改配置',
        '❌ 改一行插件代码就得整服重启，打断所有人的流式生成与页面草稿',
      ],
      ja: [
        '❌ 単一プロセスに 30 セッション同居 → 1 プラグインの OOM で全滅',
        '❌ localhost Cookie のポート横断漏洩と、セッション Agent による上位設定改ざんリスク',
        '❌ プラグイン 1 行修正のたびにサーバ再起動でストリームと下書きが消滅',
      ],
      ko: [
        '❌ 단일 프로세스에 30개 세션 동거 → 플러그인 하나 OOM 시 전체 다운',
        '❌ localhost 쿠키 포트 간 유출 및 세션 Agent의 상위 설정 변조 위험',
        '❌ 플러그인 한 줄 수정마다 전체 재시작으로 스트림과 작성 초안 소실',
      ],
    },
    whyBreaks: {
      en: 'Turning a single-session engine into a personal platform requires per-session isolation, cross-process sync, hierarchical permissions, and safe hot reload.',
      'zh-CN': '当“单会话引擎”成长为“一人一台常驻个人平台”，必须解决多会话内存隔离、跨进程实时同步、细粒度继承权限与在线热重载。',
      ja: '単一セッションエンジンを個人プラットフォームへ昇華するには、分離 Worker・階層権限・無停止ホットリロードが不可欠です。',
      ko: '단일 세션 엔진을 개인 플랫폼으로 확장하려면 세션별 격리, 계층 권한, 무중단 핫 리로드가 필수입니다.',
    },
    nextUnlock: {
      en: 'Move to Stage 5: Pi Roam + Chord v2 ("One Pi per Person").',
      'zh-CN': '进入 Stage 5：Pi Roam 在 Chord v2 之上把全部能力装配为“一人一台 Pi”。',
      ja: 'Stage 5 へ：Pi Roam + Chord v2 による「一人一台の Pi」へ。',
      ko: 'Stage 5로 이동: Pi Roam + Chord v2로 “1인 1 Pi”를 완성합니다.',
    },
    solvedBy: {
      en: 'Gives agents reliable, restart-proof hands across local, SSH, and NAT-behind machines.',
      'zh-CN': '让 Agent 拥有跨 OS、跨网络、重启不掉线的真实执行手脚。',
      ja: 'OS やネットワークを跨ぎ再起動でも切れない堅牢な実行環境を提供。',
      ko: 'OS와 네트워크를 넘어 재시작에도 끊기지 않는 실행 환경을 제공합니다.',
    },
  },
  {
    id: 'stage-5',
    stepNum: '5',
    shortTitle: { en: 'Pi Roam', 'zh-CN': 'Pi Roam', ja: 'Pi Roam', ko: 'Pi Roam' },
    title: {
      en: 'Stage 5 · Pi Roam (One Pi per Person: Chord Reload + 55 MiB Workers + World)',
      'zh-CN': 'Stage 5 · Pi Roam（一人一台 Pi：Chord 热重载 + 55 MiB Worker + World）',
      ja: 'Stage 5 · Pi Roam（一人一台の Pi：Chord 熱再読込 + 55 MiB Worker + World）',
      ko: 'Stage 5 · Pi Roam (1인 1 Pi: Chord 핫 리로드 + 55 MiB Worker + World)',
    },
    book: { en: 'Pi Roam · Full Book', 'zh-CN': 'Pi Roam · 全书', ja: 'Pi Roam · ガイド', ko: 'Pi Roam · 가이드' },
    bookLink: '/pi-roam/',
    sourcePath: 'apps/roam/src/ · packages/chord/src/',
    lineBudget: '44 Plugins',
    minimalCode: `Server (World tx.check + zero-cookie WS + Wire v5 K=2 relay)
  ├─▶ Worker(session)  // <= 55 MiB USS, StoreStorage, QuickJS 64 MiB
  ├─▶ host.reload()    // 4 phases: closure rollback + 5s old:true drain
  └─▶ Browser Tab      // opaque HTML Widget + libghostty-vt PTY WS`,
    okTrace: {
      en: [
        'Sidebar reads Server mirrors (0 workers woken); active workers stay <= 55 MiB & sleep idle',
        'Rule (c) caps session agents at Participant on inherited docs while preserving Machine Use (here: true)',
        'Live plugin Apply rolls out Server → Workers → Browser with RemountAtApplies keeping drafts intact',
      ],
      'zh-CN': [
        '侧边栏直读 Server 镜像（0 Worker 唤醒）；活跃会话独立进程 <= 55 MiB，空闲 5 分钟自动休眠',
        'Rule (c) 自动把会话 Agent 对上层项目文档封顶在 Participant，同时保留 Machine here:true 使用权',
        '在线 Apply 插件按 Server → Worker → Browser 滚动生效，旧 RPC 安全排干、输入框草稿不丢',
      ],
      ja: [
        'サイドバーは Server 鏡像を直接参照（Worker 起動 0）；稼働 Worker は 55 MiB 以下で自動スリープ',
        'Rule (c) で上位文書への Agent 権限を Participant に制限しつつ Machine (here: true) を許可',
        'プラグイン Apply は Server → Worker → Browser へ無停止展開し下書きを保持',
      ],
      ko: [
        '사이드바는 Server 미러를 직접 조회(Worker 기동 0); 활성 Worker는 55 MiB 이하 유지 후 유휴 슬립',
        'Rule (c)로 상위 문서 Agent 권한을 Participant로 제한하면서 Machine(here: true) 사용 허용',
        '플러그인 Apply가 Server → Worker → Browser 순으로 무중단 적용되며 작성 초안을 보존',
      ],
    },
    faultLabel: {
      en: 'Compound Stress: Staging throw + Slow tab + Kill Worker',
      'zh-CN': '注入复合压力：插件暂存抛错 + 慢标签页拥堵 + 杀掉 Worker',
      ja: '複合負荷：Staging 例外 + 低速タブ + Worker 強制終了',
      ko: '복합 장애 주입: Staging 예외 + 느린 탭 + Worker 강제 종료',
    },
    faultTrace: {
      en: [
        '✅ Chord Phase 2 closure rollback isolates the broken plugin while healthy plugins upgrade',
        '✅ Wire v5 K=2 folds stale frames and flushes waiting state strictly before RPC result',
        '✅ After worker kill, pi-env hold PTYs & Durable checkpoints survive; LocalRunner recovers seamlessly',
      ],
      'zh-CN': [
        '✅ Chord 阶段 2 闭包回退隔离坏插件，健康插件照常热载',
        '✅ Wire v5 K=2 折叠滞后增量，RPC 回包前强刷 state 保证画面零撕裂',
        '✅ Worker 被杀后，pi-env hold 终端与 Durable 检查点均无损存活，LocalRunner 自动拉起续跑',
      ],
      ja: [
        '✅ Chord フェーズ 2 閉包ロールバックが壊れたプラグインのみ隔離',
        '✅ Wire v5 K=2 が遅延差分を畳み込み、RPC 応答前に最新 state を強制送出',
        '✅ Worker 終了後も pi-env hold 端末と Durable チェックポイントが完全生存',
      ],
      ko: [
        '✅ Chord 2단계 클로저 롤백이 깨진 플러그인만 격리하고 정상 플러그인은 업그레이드',
        '✅ Wire v5 K=2가 지연 델타를 접고 RPC 응답 직전 state를 강제 플러시',
        '✅ Worker 강제 종료 후에도 pi-env hold 터미널과 Durable 체크포인트가 무손실 생존',
      ],
    },
    whyBreaks: {
      en: 'Every layer in Pi v1.11.0 exists because the simpler stage before it broke under a concrete production invariant.',
      'zh-CN': '这正是 Pi v1.11.0 三层技术栈合体后的完整生产形态——每一层复杂性都对应上一阶段真实击穿的故障。',
      ja: 'Pi v1.11.0 のすべての層は、前の単純な段階が実運用で破綻した明確な理由に対応しています。',
      ko: 'Pi v1.11.0의 모든 계층은 이전 단순 단계가 실제 운영에서 깨진 구체적 이유에 대응합니다.',
    },
    nextUnlock: {
      en: 'Jump into any book’s Lesson 0: Zero to Hero to build and verify each layer hands-on!',
      'zh-CN': '现在你可以从任意一本书的「Lesson 0：Zero to Hero 起步课」开始动手深入！',
      ja: '各書の「Lesson 0: Zero to Hero」からハンズオンで掘り下げてみましょう！',
      ko: '이제 원하는 책의 「Lesson 0: Zero to Hero」에서 직접 구현하며 깊이 들어가 보세요!',
    },
    solvedBy: {
      en: 'Unifies single-agent loops, durable state machines, and remote daemons into an isolated, hot-reloadable personal OS.',
      'zh-CN': '把单机智能体、持久化引擎与远程守护进程收拢为安全、隔离、可热进化的个人智能体操作系统。',
      ja: '単体ループ・永続エンジン・遠隔デーモンを安全で熱再読込可能な個人 OS へ統合します。',
      ko: '단일 루프, 영구 엔진, 원격 데몬을 안전하고 핫 리로드 가능한 개인 OS로 통합합니다.',
    },
  },
]

const { locale, localizePath } = useI18n()
const ui = computed(() => UI_COPY[locale.value])
const currentId = ref<string>(STAGES[0].id)
const injectFault = ref(true)

const currentIndex = computed(() => {
  const idx = STAGES.findIndex((s) => s.id === currentId.value)
  return idx >= 0 ? idx : 0
})
const currentStage = computed(() => STAGES[currentIndex.value])
const isLastStage = computed(() => currentIndex.value === STAGES.length - 1)

function onStepChange(val: string | null) {
  if (val && STAGES.some((s) => s.id === val)) {
    currentId.value = val
  }
}

function advanceStage() {
  const next = STAGES[currentIndex.value + 1]
  if (next) currentId.value = next.id
}

function setFault(next: boolean) {
  injectFault.value = next
}
</script>

<template>
  <div class="pi-lab zth-lab">
    <div class="pi-lab-controls zth-top-controls">
      <Stepper
        :value="currentId"
        :linear="false"
        :aria-label="ui.stepperAria"
        @value-change="onStepChange"
      >
        <StepperList>
          <StepperItem v-for="(stage, idx) in STAGES" :key="stage.id" :value="stage.id">
            <StepperTrigger>
              <StepperIndicator aria-hidden="true">{{ stage.stepNum }}</StepperIndicator>
            </StepperTrigger>
            <StepperTitle>{{ stage.shortTitle[locale] }}</StepperTitle>
            <StepperSeparator v-if="idx < STAGES.length - 1" />
          </StepperItem>
        </StepperList>

        <div class="zth-action-bar">
          <div class="zth-nav-btns">
            <StepperPrevious :aria-label="ui.prevAria">{{ ui.prev }}</StepperPrevious>
            <StepperNext :aria-label="ui.nextAria">{{ ui.next }}</StepperNext>
          </div>
          <label class="pi-field-inline">
            <Switch
              :checked="injectFault"
              :aria-label="ui.faultAria"
              @checked-change="setFault"
            >
              <SwitchThumb />
            </Switch>
            <span>{{ injectFault ? ui.faultOn : ui.faultOff }}</span>
          </label>
        </div>
      </Stepper>
    </div>

    <Motion
      :key="`${currentStage.id}-${injectFault}-${locale}`"
      :initial="{ opacity: 0.72, y: 4 }"
      :animate="{ opacity: 1, y: 0 }"
      :transition="{ duration: 0.18 }"
      class="zth-stage-panel"
    >
      <div class="zth-stage-head">
        <div>
          <span class="pi-chip blue">{{ currentStage.lineBudget }}</span>
          <strong class="zth-stage-title">{{ currentStage.title[locale] }}</strong>
        </div>
        <div class="zth-head-links">
          <code class="zth-src">{{ currentStage.sourcePath }}</code>
          <a :href="withBase(localizePath(currentStage.bookLink))" class="zth-book-btn">
            {{ ui.readBtn }} {{ currentStage.book[locale] }} ↗
          </a>
        </div>
      </div>

      <div class="pi-lab-grid-2">
        <div class="pi-lab-card">
          <h4>{{ ui.codeHead }}</h4>
          <pre class="pi-code-mini">{{ currentStage.minimalCode }}</pre>
          <p class="zth-solved">
            <strong>{{ ui.solvedLabel }}</strong>{{ currentStage.solvedBy[locale] }}
          </p>
        </div>

        <div class="pi-lab-card" :class="injectFault && !isLastStage ? 'zth-fault-card' : 'zth-ok-card'">
          <h4>{{ injectFault ? currentStage.faultLabel[locale] : ui.okHead }}</h4>
          <ul class="zth-trace-list">
            <li
              v-for="(line, i) in injectFault ? currentStage.faultTrace[locale] : currentStage.okTrace[locale]"
              :key="i"
            >
              {{ line }}
            </li>
          </ul>
          <div v-if="!isLastStage" class="zth-upgrade-row">
            <Button
              data-variant="solid"
              :aria-label="`${ui.upgradePrefix} ${currentIndex + 1}`"
              @click="advanceStage"
            >
              {{ ui.upgradePrefix }} {{ currentIndex + 1 }}
            </Button>
          </div>
        </div>
      </div>

      <div
        class="pi-lab-invariant"
        :class="injectFault && !isLastStage ? 'tone-rose' : 'tone-teal'"
        aria-live="polite"
      >
        <strong>{{ isLastStage ? ui.completeLabel : ui.whyLabel }}</strong>
        {{ currentStage.whyBreaks[locale] }}
        <span class="zth-next-cue"> {{ currentStage.nextUnlock[locale] }}</span>
      </div>
    </Motion>
  </div>
</template>

<style scoped>
.zth-top-controls {
  display: block;
}
:deep([data-slot="stepper-item"]) {
  position: relative;
  padding: 4px 10px 4px 6px;
  border: 1px solid var(--ui-border);
  border-radius: var(--ui-radius);
  background: var(--ui-background);
}
:deep([data-slot="stepper-item"][data-current]) {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 600;
}
:deep([data-slot="stepper-item"][data-complete]) {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}
:deep([data-slot="stepper-trigger"]) {
  min-height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
}
:deep([data-slot="stepper-trigger"]::after) {
  content: "";
  position: absolute;
  inset: 0;
}
:deep([data-slot="stepper-title"]) {
  font: 500 12.5px/1.3 var(--vp-font-family-base);
  color: inherit;
  pointer-events: none;
}
:deep([data-slot="stepper-item"][data-current] [data-slot="stepper-indicator"]) {
  background: rgba(255, 255, 255, 0.22);
}
:deep([data-slot="stepper-separator"]) {
  display: none;
}
.zth-action-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--ui-border);
}
.zth-nav-btns {
  display: flex;
  align-items: center;
  gap: 8px;
}
.zth-stage-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.zth-stage-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.zth-stage-head > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.zth-stage-title {
  font-size: 15.5px;
  color: var(--ui-foreground);
}
.zth-head-links {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.zth-src {
  font: 12px/1.4 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  background: var(--ui-surface);
  padding: 2px 7px;
  border: 1px solid var(--ui-border);
}
.zth-book-btn {
  font: 600 12.5px/1.4 var(--vp-font-family-base);
  color: var(--ui-primary) !important;
  text-decoration: underline !important;
}
.zth-solved {
  margin: 10px 0 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--ui-muted-foreground);
}
.zth-fault-card {
  border-color: var(--pi-rose-border);
  background: #fcf6f8;
}
.zth-ok-card {
  border-color: var(--pi-teal-border);
  background: #f5fbfb;
}
.zth-trace-list {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13px;
  line-height: 1.6;
}
.zth-upgrade-row {
  margin-top: 12px;
}
.zth-next-cue {
  display: inline-block;
  margin-top: 2px;
  font-weight: 600;
}
</style>
