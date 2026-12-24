<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import gsap from 'gsap'
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/vue/slider'
import { Switch, SwitchThumb } from '@ui-sdk/vue/switch'
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@ui-sdk/vue/toolbar'
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallCell,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
  type WaterfallBarLabelDetails,
  type WaterfallData,
  type WaterfallDataItem,
} from '@ui-sdk/vue/waterfall'

type Tone = 'blue' | 'teal' | 'violet' | 'green' | 'forest' | 'amber' | 'plum' | 'indigo' | 'rose' | 'gray'

interface BatchRow {
  table: 'entries' | 'tasks' | 'submissions' | 'pi.live' | 'pi.usage' | 'conversations'
  tone: Tone
  detail: string
}

interface CommitSpec {
  seq: number
  phaseId: string
  phaseLabel: string
  writer: string
  writerTone: Tone
  taskOnly: boolean
  title: string
  batch: BatchRow[]
  liveState: string
  observerView: string
  volatileRam: string
  recoverySummary: string
  recoverySteps: string[]
  recoveryTone: 'teal' | 'amber' | 'rose'
  invariant: string
}

const COMMITS: readonly CommitSpec[] = [
  {
    seq: 1,
    phaseId: 'bootstrap',
    phaseLabel: '初始化',
    writer: 'root()',
    writerTone: 'blue',
    taskOnly: false,
    title: '创建根对话 1 与 5 个内置文档 (ID 2–6)',
    batch: [
      { table: 'conversations', tone: 'blue', detail: 'conversation 1 (ownerless)' },
      { table: 'pi.live', tone: 'teal', detail: 'doc #2 创建（空闲，无 run）' },
      { table: 'pi.usage', tone: 'violet', detail: 'doc #3–#6 创建：pi.inbox / pi.usage / pi.provider / pi.agent (faux/faux-1)' },
    ],
    liveState: 'pi.live = {}（空闲） · pi.agent.model = faux/faux-1',
    observerView: '根对话 1 已打开，消息列表为空，状态为空闲。',
    volatileRam: 'Harness 句柄已就绪，尚无运行中的任务或模型流。',
    recoverySummary: '根对话与 5 个内置文档均已持久化，重新打开无待恢复任务。',
    recoverySteps: [
      'Harness.open() 读取 conversation 1 与内置文档 #2–#6。',
      '宿主再次调用 root() 时直接复用对话 1，不产生新写入。',
    ],
    recoveryTone: 'teal',
    invariant: '没有写入的提交会被丢弃而不占用 seq；open() 协调无写入时因此不占序号。',
  },
  {
    seq: 2,
    phaseId: 'submit',
    phaseLabel: '输入接纳',
    writer: 'submit()',
    writerTone: 'blue',
    taskOnly: false,
    title: '用户输入、提交请求与首次生成任务原子落盘',
    batch: [
      { table: 'entries', tone: 'blue', detail: 'entry #7 · pi.user · "Count to 3."' },
      { table: 'submissions', tone: 'indigo', detail: 'submission #8 · placed (entry: 7, requestId: "req-1")' },
      { table: 'tasks', tone: 'amber', detail: 'task #9 · pi.generation · pending (phase: "prepare", attempt: 1)' },
      { table: 'pi.live', tone: 'teal', detail: 'run = { taskId: 9, inputs: [8] }（对话变为忙碌）' },
    ],
    liveState: 'pi.live.run = { taskId: 9, inputs: [8] } · 忙碌态',
    observerView: '界面展示用户消息 "Count to 3."，顶部进入运行忙碌状态。',
    volatileRam: '调度器准备唤醒 pending 任务 9，尚未发起任何网络请求。',
    recoverySummary: '用户输入已 100% 安全！重启后直接调度任务 9，重复提交 req-1 幂等返回请求 8。',
    recoverySteps: [
      'Harness.open() 发现 task #9 已是 pending (phase: "prepare")。',
      '宿主以相同 requestId="req-1" 重试 submit() 时直接返回 submission #8。',
      'resume() 接管任务 9，完整继续本次问答。',
    ],
    recoveryTone: 'teal',
    invariant: '从 seq 2 起，“忙碌”的唯一定义就是 pi.live.run 存在；用户输入绝不会因崩溃丢失。',
  },
  {
    seq: 3,
    phaseId: 'gen1',
    phaseLabel: '第一次生成',
    writer: '调度器',
    writerTone: 'amber',
    taskOnly: true,
    title: '调度器预留生成任务 9（pending → running）',
    batch: [
      { table: 'tasks', tone: 'amber', detail: 'task #9 · running · checkpoint { phase: "prepare", attempt: 1 }' },
    ],
    liveState: 'pi.live.run = { taskId: 9, inputs: [8] }（文档未变更）',
    observerView: '仍展示用户消息与忙碌态；仅任务预留提交不触发文档视图更新。',
    volatileRam: '任务 9 的 prepare 阶段处理器正在内存中拼装系统提示词与工具清单。',
    recoverySummary: '预留态在崩溃后会被 open() 复位为 pending，重新执行 prepare。',
    recoverySteps: [
      'Harness.open() 将遗留的 running 任务 #9 改回 pending（保留 prepare 检查点）。',
      'resume() 重新预留并运行 prepare，构建系统提示词。',
    ],
    recoveryTone: 'teal',
    invariant: '琥珀色箭头表示仅涉及任务的提交：每个任务都以一次预留提交开始。',
  },
  {
    seq: 4,
    phaseId: 'gen1',
    phaseLabel: '第一次生成',
    writer: '生成任务 9',
    writerTone: 'violet',
    taskOnly: false,
    title: '提交系统提示词增量 #10 并推进至 request 阶段',
    batch: [
      { table: 'entries', tone: 'violet', detail: 'entry #10 · pi.system（preamble + count 工具声明）' },
      { table: 'tasks', tone: 'amber', detail: 'task #9 · running · checkpoint → { phase: "request", cutoff: 10 }' },
    ],
    liveState: 'pi.live.run = { taskId: 9, inputs: [8] }',
    observerView: '系统提示词增量已落盘，对话准备发起第 1 次模型请求。',
    volatileRam: '任务 9 即将写入 pi.live.generation，尚未调用 models.streamSimple()。',
    recoverySummary: '系统条目 #10 已持久化；重启后跳过 prepare，直接进入 request 阶段。',
    recoverySteps: [
      'Harness.open() 将 task #9 复位为 pending，检查点停留在 request (cutoff: 10)。',
      'resume() 不再重复写入 pi.system，直接向模型发起请求。',
    ],
    recoveryTone: 'teal',
    invariant: '条目 #10 与检查点推进在同一次提交中完成，崩溃不会留下重复的系统提示词。',
  },
  {
    seq: 5,
    phaseId: 'gen1',
    phaseLabel: '第一次生成',
    writer: '生成任务 9',
    writerTone: 'violet',
    taskOnly: false,
    title: '标记生成尝试并在变更队列外调用模型流',
    batch: [
      { table: 'pi.live', tone: 'teal', detail: 'generation = { attempt: 1 }' },
    ],
    liveState: 'pi.live.run = { taskId: 9 } · generation = { attempt: 1 }',
    observerView: '界面点亮“模型生成中 (attempt 1)”指示器，等待首个流式片段。',
    volatileRam: '队列之外正在执行 models.streamSimple(entries: [#7, #10])；faux 流尚在内存中。',
    recoverySummary: '内存中的流式缓冲丢失；因未达 seq 6，重启后于 request 阶段重发第 1 次模型调用。',
    recoverySteps: [
      'RAM 中正在接收的 streamSimple 连接和未落盘文本全部消失。',
      'Harness.open() 将 task #9 (phase: "request") 置回 pending。',
      'resume() 直接重新调用 models.streamSimple([#7, #10])。',
    ],
    recoveryTone: 'amber',
    invariant: '模型网络 I/O 发生在变更队列之外；在 seq 6 提交前崩溃，重启会安全重发模型请求。',
  },
  {
    seq: 6,
    phaseId: 'gen1',
    phaseLabel: '第一次生成',
    writer: '生成任务 9',
    writerTone: 'violet',
    taskOnly: false,
    title: '本轮转折点：写入 toolUse 响应、用量并派生工具任务 12',
    batch: [
      { table: 'entries', tone: 'violet', detail: 'entry #11 · pi.assistant (stopReason: "toolUse", count { n: 3 })' },
      { table: 'tasks', tone: 'amber', detail: 'task #9 → waiting (phase: "tools", on: [12], policy: "allSettled")' },
      { table: 'tasks', tone: 'green', detail: 'task #12 · pi.tool · pending (phase: "call", owner: 9, callId: "call-1")' },
      { table: 'pi.live', tone: 'teal', detail: 'tools = [{ callId: "call-1", name: "count" }] · 清除 generation' },
      { table: 'pi.usage', tone: 'plum', detail: '计入第 1 次模型响应词元用量' },
    ],
    liveState: 'pi.live.tools = [{ callId: "call-1", name: "count", output: "" }]',
    observerView: '显示工具调用卡片 count({ n: 3 }) 等待执行，用量计数器已累加。',
    volatileRam: '任务 9 退出执行（无调用实例），调度器准备预留工具任务 12。',
    recoverySummary: '转折点已落盘！重启绝不重发第 1 次模型请求，直接执行 pending 工具任务 12。',
    recoverySteps: [
      'entry #11 与 task #12 同批原子存在，不存在“有工具调用却无任务”的窗口。',
      'task #9 保持 waiting on [12]；resume() 直接调度 pending 的工具任务 #12。',
    ],
    recoveryTone: 'teal',
    invariant: '绝不会留下一个工具调用却没有对应任务：助手条目、等待关系与工具任务同批提交。',
  },
  {
    seq: 7,
    phaseId: 'tool',
    phaseLabel: '工具执行',
    writer: '调度器',
    writerTone: 'amber',
    taskOnly: true,
    title: '调度器预留工具任务 12（进入 call 阶段）',
    batch: [
      { table: 'tasks', tone: 'green', detail: 'task #12 · pi.tool · running · checkpoint { phase: "call" }' },
    ],
    liveState: 'pi.live.tools[0] = { callId: "call-1", name: "count", output: "" }',
    observerView: '工具卡片保持准备中；正在解析 count 定义、校验 { n: 3 } 并运行 beforeTool 钩子。',
    volatileRam: 'call 阶段在内存中校验参数与运行钩子，尚未触碰 execute() 副作用。',
    recoverySummary: '意图尚未提交，副作用未开始；重启后从 call 阶段安全重跑校验与 beforeTool。',
    recoverySteps: [
      'Harness.open() 将 task #12 改回 pending (phase: "call")。',
      'resume() 完整重跑工具解析、参数校验与 beforeTool，零重复副作用风险。',
    ],
    recoveryTone: 'teal',
    invariant: '在意图提交（seq 8）之前崩溃，工具代码绝不会运行过，可以安全重跑 call 阶段。',
  },
  {
    seq: 8,
    phaseId: 'tool',
    phaseLabel: '工具执行',
    writer: '工具任务 12',
    writerTone: 'green',
    taskOnly: false,
    title: '副作用三明治意图提交：phase → execute, replay: "unsafe"',
    batch: [
      { table: 'tasks', tone: 'rose', detail: 'task #12 · running · checkpoint { phase: "execute", arguments: { n: 3 }, replay: "unsafe" }' },
      { table: 'pi.live', tone: 'teal', detail: 'tools[0] 标记执行中' },
    ],
    liveState: 'pi.live.tools[0].status = "running" · output = ""',
    observerView: '工具卡片进入运行中；即将通过 api.output() 逐步输出计数。',
    volatileRam: '队列外已进入 count.execute({ n: 3 })！可能正准备或刚刚打印第 1 行。',
    recoverySummary: '意图已落盘且 replay="unsafe"：重启绝不重跑 count，直接写入 interrupted 错误结果！',
    recoverySteps: [
      'Harness.open() 发现 task #12 处于 phase: "execute"（此阶段仅由恢复路径进入）。',
      '检查已存策略 replay="unsafe" → 禁止重执行，防止重复副作用。',
      '提交 pi.tool-result (isError: true, code: "interrupted", 保留空输出)，task #12 以 failed 结束。',
    ],
    recoveryTone: 'rose',
    invariant: '意图在任何工具代码执行前落盘（seq 8）：重启发现 execute 即意味着副作用可能已发生。',
  },
  {
    seq: 9,
    phaseId: 'tool',
    phaseLabel: '工具执行',
    writer: '工具任务 12 进度',
    writerTone: 'green',
    taskOnly: false,
    title: '首次节流进度提交：pi.live.tools[0].output = "1\\n"',
    batch: [
      { table: 'pi.live', tone: 'teal', detail: 'tools[0].output = "1\\n"（100 ms 节流窗口首次写入）' },
    ],
    liveState: 'pi.live.tools[0].output = "1\\n"',
    observerView: '工具卡片流式显示第 1 行输出："1\\n"。',
    volatileRam: 'execute() 继续在内存中生成 "2\\n" 与 "3\\n"，尚未到达下次节流提交。',
    recoverySummary: 'RAM 中未刷盘的后续行丢失；重启写入 interrupted 结果并保留已提交的 "1\\n"。',
    recoverySteps: [
      'RAM 中尚未提交的 "2\\n" 缓冲丢失；磁盘上的 pi.live 完好保存 "1\\n"。',
      'resume() 检测到 task #12 (execute, replay: "unsafe")，不重跑工具。',
      '生成 interrupted 错误结果条目，附带已提交输出 "1\\n" 供下轮模型判断。',
    ],
    recoveryTone: 'rose',
    invariant: '工具进度按 100 ms 节流刷入 pi.live；崩溃只会丢失自上次成功进度提交以来的输出。',
  },
  {
    seq: 10,
    phaseId: 'tool',
    phaseLabel: '工具执行',
    writer: '工具任务 12 进度',
    writerTone: 'green',
    taskOnly: false,
    title: '二次节流进度提交（100 ms 后）：追加 "2\\n3\\n"',
    batch: [
      { table: 'pi.live', tone: 'teal', detail: 'tools[0].output 追加 "2\\n3\\n" → 完整 "1\\n2\\n3\\n"' },
    ],
    liveState: 'pi.live.tools[0].output = "1\\n2\\n3\\n"',
    observerView: '工具卡片实时展示全部三行输出 "1\\n2\\n3\\n"，等待函数返回。',
    volatileRam: 'execute() 即将 return {}，但终态条目 #13 尚未写入磁盘！',
    recoverySummary: '虽已看到 3 行输出，终态尚未提交！重启仍报告 interrupted，但保留全部 3 行输出。',
    recoverySteps: [
      'RAM 中 execute() 的返回值 {} 丢失；task #12 仍停留在 execute 检查点。',
      '因为 replay="unsafe"，resume() 绝不重新运行 count。',
      '提交 interrupted 错误结果并完整附带已提交的 "1\\n2\\n3\\n"，task #12 标记 failed，唤醒任务 9。',
    ],
    recoveryTone: 'rose',
    invariant: '输出进了 pi.live 不代表工具已结算：只有 seq 11 提交 pi.tool-result 才算工具完成。',
  },
  {
    seq: 11,
    phaseId: 'tool',
    phaseLabel: '工具执行',
    writer: '工具任务 12',
    writerTone: 'green',
    taskOnly: false,
    title: '写入工具结果条目 #13 并使任务 12 进入终态',
    batch: [
      { table: 'entries', tone: 'green', detail: 'entry #13 · pi.tool-result · "1\\n2\\n3\\n" (isError: false)' },
      { table: 'tasks', tone: 'green', detail: 'task #12 → terminal { status: "completed", result: { entryId: 13 } }' },
      { table: 'pi.live', tone: 'teal', detail: 'tools[0] 标记完成' },
    ],
    liveState: 'pi.live.tools[0] 已完成 · task #12 terminal',
    observerView: '工具卡片切换为成功态，固定展示结果 "1\\n2\\n3\\n"。',
    volatileRam: '任务 12 的等待条件已满足，调度器即将唤醒等待方生成任务 9。',
    recoverySummary: '工具结果 #13 与终态原子落盘！重启绝不重跑工具，直接唤醒任务 9 的 tools 阶段。',
    recoverySteps: [
      'Harness.open() 看到 task #12 已是 terminal (completed)。',
      '调度器识别 task #9 等待的 [12] 已全部结束，立即安排 task #9 进入 tools 阶段。',
    ],
    recoveryTone: 'teal',
    invariant: '工具结果条目与任务终态在同一次原子提交落地，防止重启后丢失结果或重复执行。',
  },
  {
    seq: 12,
    phaseId: 'handoff',
    phaseLabel: '轮次交接',
    writer: '调度器',
    writerTone: 'amber',
    taskOnly: true,
    title: '调度器在 tools 阶段唤醒生成任务 9',
    batch: [
      { table: 'tasks', tone: 'amber', detail: 'task #9 · waiting → running · checkpoint { phase: "tools" }' },
    ],
    liveState: 'pi.live.run = { taskId: 9, inputs: [8] }',
    observerView: '工具轮次全部结束，界面等待下一轮模型生成接棒。',
    volatileRam: '任务 9 正在检查 postTools 边界的收件箱（本例无排队消息）并准备交接。',
    recoverySummary: '重启后任务 9 回到 pending (tools)，重新执行 postTools 检查与交接。',
    recoverySteps: [
      'Harness.open() 将 task #9 复位为 pending (phase: "tools")。',
      'resume() 排空收件箱并执行 finishToolRound 交接。',
    ],
    recoveryTone: 'teal',
    invariant: '工具执行期间送来的引导消息与排队写入，统一在 tools 阶段（postTools 边界）放入对话。',
  },
  {
    seq: 13,
    phaseId: 'handoff',
    phaseLabel: '轮次交接',
    writer: '生成任务 9',
    writerTone: 'violet',
    taskOnly: false,
    title: 'finishToolRound：创建生成任务 14、转移运行权并终结任务 9',
    batch: [
      { table: 'tasks', tone: 'violet', detail: 'task #14 · pi.generation · pending (phase: "prepare")' },
      { table: 'tasks', tone: 'amber', detail: 'task #9 → terminal { status: "completed", result: { entryId: 11 } }' },
      { table: 'pi.live', tone: 'teal', detail: 'run.taskId 移至 14 · 清除 tools 轮次列表' },
    ],
    liveState: 'pi.live.run = { taskId: 14, inputs: [8] } · tools 已清空',
    observerView: '工具执行区收起，当前运行句柄原子切换至第 2 次生成任务 14。',
    volatileRam: '任务 9 已退出历史舞台，调度器即将预留任务 14。',
    recoverySummary: '运行权已原子交接给任务 14；重启后直接启动任务 14，绝不回退到第 1 轮。',
    recoverySteps: [
      'task #9 已终态，task #14 为 pending，pi.live.run.taskId === 14。',
      'resume() 直接预留并执行第 2 次生成任务 #14。',
    ],
    recoveryTone: 'teal',
    invariant: '创建下任任务、转移 pi.live.run 与终结前任任务同批提交，运行态绝不断档。',
  },
  {
    seq: 14,
    phaseId: 'gen2',
    phaseLabel: '第二次生成',
    writer: '调度器',
    writerTone: 'amber',
    taskOnly: true,
    title: '调度器预留生成任务 14（prepare 阶段）',
    batch: [
      { table: 'tasks', tone: 'amber', detail: 'task #14 · running · checkpoint { phase: "prepare", attempt: 1 }' },
    ],
    liveState: 'pi.live.run = { taskId: 14, inputs: [8] }',
    observerView: '第 2 次生成准备中，检查系统提示词与工具集是否有变更。',
    volatileRam: 'prepare 对比当前提示词与条目 #10，发现零变化。',
    recoverySummary: '任务 14 复位为 pending (prepare)，重启后重新比对提示词并推进。',
    recoverySteps: [
      'Harness.open() 将 task #14 改回 pending (prepare)。',
      'resume() 再次比对提示词后进入 request。',
    ],
    recoveryTone: 'teal',
    invariant: '每次生成都独立验证提示词与工具增量，避免重复写入相同的 pi.system。',
  },
  {
    seq: 15,
    phaseId: 'gen2',
    phaseLabel: '第二次生成',
    writer: '生成任务 14',
    writerTone: 'amber',
    taskOnly: true,
    title: '提示词无变化：不写 pi.system，仅推进至 request',
    batch: [
      { table: 'tasks', tone: 'amber', detail: 'task #14 · running · checkpoint → { phase: "request" }（跳过 pi.system）' },
    ],
    liveState: 'pi.live.run = { taskId: 14, inputs: [8] }',
    observerView: '跳过冗余系统条目，准备发送完整上下文 [#7, #10, #11, #13] 给模型。',
    volatileRam: '任务 14 即将标记 pi.live.generation 并发起第 2 次模型流。',
    recoverySummary: '任务 14 回到 pending (request)，重启后直接发起第 2 次模型请求。',
    recoverySteps: [
      'Harness.open() 保留 request 检查点并将 task #14 置回 pending。',
      'resume() 直接调用模型流，不再重新运行 prepare。',
    ],
    recoveryTone: 'teal',
    invariant: 'pi.system 是按位置记录的增量，只有提示词或工具列表变化时才写入新条目。',
  },
  {
    seq: 16,
    phaseId: 'gen2',
    phaseLabel: '第二次生成',
    writer: '生成任务 14',
    writerTone: 'violet',
    taskOnly: false,
    title: '标记第 2 次生成尝试并流式请求最终答案',
    batch: [
      { table: 'pi.live', tone: 'teal', detail: 'generation = { attempt: 1 }' },
    ],
    liveState: 'pi.live.run = { taskId: 14 } · generation = { attempt: 1 }',
    observerView: '界面再次点亮生成指示器，模型正基于工具结果 #13 生成最终答复。',
    volatileRam: '队列外执行 models.streamSimple([#7, #10, #11, #13])，返回 "I counted 1, 2, 3."。',
    recoverySummary: '第 2 次模型流在内存中丢失，但工具结果 #13 完好！重启只重发模型，绝不重跑工具。',
    recoverySteps: [
      'RAM 中尚未提交的最终文本丢失，但 entry #11 和 #13 已安全存储在磁盘。',
      'Harness.open() 将 task #14 置回 pending (request)。',
      'resume() 携带 [#7, #10, #11, #13] 重发模型请求，跳过整个工具执行阶段。',
    ],
    recoveryTone: 'amber',
    invariant: '工具执行成果已在 seq 11 固化，第 2 次生成中途崩溃无需重跑昂贵或不可重放的工具。',
  },
  {
    seq: 17,
    phaseId: 'done',
    phaseLabel: '原子收官',
    writer: '生成任务 14',
    writerTone: 'forest',
    taskOnly: false,
    title: '终态收官：答案、结算提交请求、清空运行态与词元统计同批落地',
    batch: [
      { table: 'entries', tone: 'forest', detail: 'entry #15 · pi.assistant (stopReason: "stop", "I counted 1, 2, 3.")' },
      { table: 'submissions', tone: 'indigo', detail: 'submission #8 → done { answer: 15 }' },
      { table: 'tasks', tone: 'forest', detail: 'task #14 → terminal { status: "completed", result: { entryId: 15 } }' },
      { table: 'pi.live', tone: 'teal', detail: '删除 run 与 generation（对话恢复空闲）' },
      { table: 'pi.usage', tone: 'plum', detail: '累加第 2 次模型响应词元用量' },
    ],
    liveState: 'pi.live = {}（空闲） · submission #8 = done (answer: 15)',
    observerView: '显示最终回答 "I counted 1, 2, 3."，对话恢复空闲；宿主 submission.wait() 兑现。',
    volatileRam: '无任何残留运行态；Submissions 组件在提交发布后兑现 wait() Promise。',
    recoverySummary: '答案与提交请求结算已原子落盘！重启后无待恢复任务，直接读到 done (answer: 15)。',
    recoverySteps: [
      'Harness.open() 确认零活动任务，对话处于空闲状态。',
      '读取 submission #8 立即得到 { status: "done", answer: 15 }。',
    ],
    recoveryTone: 'teal',
    invariant: '绝不会留下一个答案却没有结算提交请求：seq 17 一次性完成全部收尾并令对话空闲。',
  },
]

interface PhaseMeta {
  id: string
  label: string
  seqRange: string
  jumpSeq: number
  start: number
  duration: number
  colorVar: string
}

const PHASES: readonly PhaseMeta[] = [
  { id: 'bootstrap', label: '1. root() 初始化', seqRange: 'seq 1', jumpSeq: 1, start: 0, duration: 100, colorVar: 'var(--pi-blue-border)' },
  { id: 'submit', label: '2. submit() 接纳', seqRange: 'seq 2', jumpSeq: 2, start: 100, duration: 100, colorVar: 'var(--pi-indigo-border)' },
  { id: 'gen1', label: '3. 第一次生成', seqRange: 'seq 3–6', jumpSeq: 6, start: 200, duration: 400, colorVar: 'var(--pi-violet-border)' },
  { id: 'tool', label: '4. count 工具执行', seqRange: 'seq 7–11', jumpSeq: 8, start: 600, duration: 500, colorVar: 'var(--pi-green-border)' },
  { id: 'handoff', label: '5. tools 轮次交接', seqRange: 'seq 12–13', jumpSeq: 13, start: 1100, duration: 200, colorVar: 'var(--pi-amber-border)' },
  { id: 'gen2', label: '6. 第二次生成与收官', seqRange: 'seq 14–17', jumpSeq: 17, start: 1300, duration: 400, colorVar: 'var(--pi-forest-border)' },
]

const waterfallItems: WaterfallData = PHASES.map((p) => ({
  value: p.id,
  label: p.label,
  start: p.start,
  duration: p.duration,
}))

const phaseColorMap = Object.fromEntries(PHASES.map((p) => [p.id, p.colorVar]))
const phaseSeqRangeMap = Object.fromEntries(PHASES.map((p) => [p.id, p.seqRange]))

const seq = ref<number>(8)
const sigkill = ref<boolean>(false)
const rootRef = ref<HTMLElement | null>(null)

const currentCommit = computed(() => COMMITS[seq.value - 1] ?? COMMITS[0])

const activeWaterfallValue = computed<string | null>({
  get: () => (currentCommit.value.phaseId === 'done' ? 'gen2' : currentCommit.value.phaseId),
  set: (val) => {
    const phase = PHASES.find((p) => p.id === val)
    if (phase) seq.value = phase.jumpSeq
  },
})

const getBarLabel = (item: WaterfallDataItem, _details: WaterfallBarLabelDetails) =>
  `${item.label}，覆盖 ${phaseSeqRangeMap[item.value] ?? ''}`

let gsapCtx: gsap.Context | null = null
let mm: gsap.MatchMedia | null = null
let motionEnabled = false

onMounted(() => {
  if (!rootRef.value) return
  gsapCtx = gsap.context(() => {}, rootRef.value)
  mm = gsap.matchMedia()
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    motionEnabled = true
    return () => {
      motionEnabled = false
    }
  })
})

onBeforeUnmount(() => {
  mm?.revert()
  gsapCtx?.revert()
})

watch(
  [seq, sigkill],
  ([, killed]) => {
    if (!motionEnabled || !gsapCtx || !rootRef.value) return
    gsapCtx.add(() => {
      gsap.fromTo(
        '.turn-commit-card',
        { opacity: 0.55, y: 5 },
        { opacity: 1, y: 0, duration: 0.24, ease: 'power2.out', overwrite: 'auto' },
      )
      if (killed) {
        gsap.fromTo(
          '.ram-wiped-box',
          { x: -4, opacity: 0.45 },
          { x: 0, opacity: 1, duration: 0.3, ease: 'power2.out', overwrite: 'auto' },
        )
        gsap.fromTo(
          '.recovery-panel',
          { opacity: 0.4, y: 6 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' },
        )
      }
    })
  },
  { flush: 'post' },
)
</script>

<template>
  <div ref="rootRef" class="pi-lab durable-turn-lab">
    <div class="pi-lab-controls turn-top-controls">
      <div class="turn-slider-wrap">
        <div class="turn-slider-head">
          <span class="pi-lab-label">提交时间轴 · SEQ 1–17</span>
          <span class="pi-chip" :class="currentCommit.taskOnly ? 'amber' : currentCommit.writerTone">
            seq {{ seq }} · {{ currentCommit.writer }}
          </span>
        </div>
        <Slider
          v-model:value="seq"
          :min="1"
          :max="17"
          :step="1"
          :format="(v: number) => `seq ${v} / 17`"
          aria-label="单轮提交序号时间轴"
        >
          <div class="turn-slider-row">
            <SliderControl class="turn-slider-control">
              <SliderTrack>
                <SliderIndicator />
                <SliderThumb aria-label="拖动选择提交序号 seq" />
              </SliderTrack>
            </SliderControl>
            <SliderValue />
          </div>
        </Slider>
      </div>

      <label class="pi-field-inline turn-sigkill-toggle">
        <Switch v-model:checked="sigkill">
          <SwitchThumb />
        </Switch>
        <span>⚡ 在当前 seq 注入 SIGKILL</span>
      </label>
    </div>

    <Toolbar aria-label="单轮提交步进与关键位点预设" class="pi-lab-presets">
      <ToolbarButton :disabled="seq <= 1" @click="seq = Math.max(1, seq - 1)">
        ← 上一提交
      </ToolbarButton>
      <ToolbarButton :disabled="seq >= 17" @click="seq = Math.min(17, seq + 1)">
        下一提交 →
      </ToolbarButton>
      <ToolbarSeparator />
      <ToolbarButton :data-variant="seq === 5 ? 'solid' : undefined" @click="seq = 5">
        seq 5 模型前
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 8 ? 'solid' : undefined" @click="seq = 8">
        seq 8 工具运行中
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 10 ? 'solid' : undefined" @click="seq = 10">
        seq 10 进度提交后
      </ToolbarButton>
      <ToolbarButton :data-variant="seq === 17 ? 'solid' : undefined" @click="seq = 17">
        seq 17 完成
      </ToolbarButton>
    </Toolbar>

    <div class="pi-lab-card">
      <div class="turn-card-head">
        <h4>轮次阶段瀑布（点击阶段跳转）</h4>
        <div class="turn-seq-dots" aria-hidden="true">
          <span
            v-for="c in COMMITS"
            :key="c.seq"
            class="seq-pip"
            :class="{
              'is-past': c.seq < seq,
              'is-current': c.seq === seq,
              'is-task-only': c.taskOnly,
            }"
          >{{ c.seq }}</span>
        </div>
      </div>
      <Waterfall
        v-model:value="activeWaterfallValue"
        aria-label="17 次提交轮次阶段瀑布"
        :items="waterfallItems"
        :range="[0, 1700]"
        :get-bar-label="getBarLabel"
      >
        <WaterfallHeaderRow>
          <WaterfallColumnHeader>阶段</WaterfallColumnHeader>
          <WaterfallColumnHeader>提交范围</WaterfallColumnHeader>
          <WaterfallColumnHeader aria-label="时间轴">
            <WaterfallAxis :max-ticks="4" />
          </WaterfallColumnHeader>
        </WaterfallHeaderRow>
        <WaterfallRow
          v-for="phase in PHASES"
          :key="phase.id"
          :value="phase.id"
        >
          <WaterfallRowHeader>{{ phase.label }}</WaterfallRowHeader>
          <WaterfallCell>{{ phase.seqRange }}</WaterfallCell>
          <WaterfallBar :style="{ '--wf-color': phaseColorMap[phase.id] }" />
        </WaterfallRow>
      </Waterfall>
    </div>

    <div v-if="sigkill" class="pi-lab-card ram-wiped-box">
      <div class="turn-card-head">
        <h4>易失内存（RAM · 进程被 SIGKILL 清零）</h4>
        <span class="pi-chip rose">已丢失 · Volatile</span>
      </div>
      <p class="ram-lost-text">{{ currentCommit.volatileRam }}</p>
    </div>

    <div v-if="sigkill" class="pi-crash-line" role="status">
      ⚡ RAM / Disk 崩溃分界线 — SIGKILL 发生在 seq {{ seq }} 提交之后
    </div>

    <div class="pi-lab-grid-2">
      <section class="pi-lab-card turn-commit-card" aria-live="polite">
        <div class="turn-card-head">
          <h4>原子存储批次 · SEQ {{ seq }}</h4>
          <span class="pi-chip" :class="currentCommit.taskOnly ? 'amber' : 'forest'">
            {{ currentCommit.taskOnly ? '仅任务提交' : '原子多表批次' }}
          </span>
        </div>
        <p class="turn-commit-title">{{ currentCommit.title }}</p>
        <ul class="turn-batch-list">
          <li v-for="row in currentCommit.batch" :key="`${seq}-${row.table}-${row.detail}`" class="turn-batch-item">
            <span class="pi-chip" :class="row.tone">{{ row.table }}</span>
            <span class="turn-batch-detail">{{ row.detail }}</span>
          </li>
        </ul>
      </section>

      <section v-if="!sigkill" class="pi-lab-card turn-commit-card" aria-live="polite">
        <div class="turn-card-head">
          <h4>观察者 UI 与当前运行面</h4>
          <span class="pi-chip teal">实时可见</span>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">pi.live 快照</span>
          <pre class="pi-code-mini">{{ currentCommit.liveState }}</pre>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">观察者画面</span>
          <p class="turn-observer-text">{{ currentCommit.observerView }}</p>
        </div>
        <div class="turn-kv">
          <span class="pi-lab-label">队列外易失状态（RAM）</span>
          <p class="turn-ram-note">{{ currentCommit.volatileRam }}</p>
        </div>
      </section>

      <section v-else class="pi-lab-card recovery-panel" aria-live="polite">
        <div class="turn-card-head">
          <h4>Harness.open() + resume() 恢复结果</h4>
          <span class="pi-chip" :class="currentCommit.recoveryTone">新进程接管</span>
        </div>
        <p class="turn-recovery-summary">{{ currentCommit.recoverySummary }}</p>
        <ol class="turn-recovery-steps">
          <li v-for="step in currentCommit.recoverySteps" :key="step">{{ step }}</li>
        </ol>
      </section>
    </div>

    <div
      class="pi-lab-invariant"
      :class="sigkill ? `tone-${currentCommit.recoveryTone}` : 'tone-teal'"
    >
      <strong>核心不变量（seq {{ seq }}）：</strong>{{ currentCommit.invariant }}
    </div>
  </div>
</template>

<style scoped>
.turn-top-controls {
  justify-content: space-between;
  align-items: flex-end;
}

.turn-slider-wrap {
  flex: 1 1 320px;
  min-width: 220px;
}

.turn-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.turn-slider-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.turn-slider-control {
  flex: 1 1 auto;
}

.turn-sigkill-toggle {
  padding: 5px 10px;
  border: 1px solid var(--pi-rose-border);
  border-radius: var(--ui-radius);
  background: var(--pi-rose-bg);
  color: var(--pi-rose-ink);
  font-weight: 600;
}

.turn-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}

.turn-card-head h4 {
  margin: 0;
}

.turn-seq-dots {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}

.seq-pip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 18px;
  border: 1px solid var(--ui-border);
  border-radius: 2px;
  font: 500 10.5px/1 var(--vp-font-family-mono);
  color: var(--ui-muted-foreground);
  background: var(--ui-surface);
}

.seq-pip.is-past {
  background: var(--pi-teal-bg);
  border-color: var(--pi-teal-border);
  color: var(--pi-teal-ink);
}

.seq-pip.is-task-only.is-past {
  background: var(--pi-amber-bg);
  border-color: var(--pi-amber-border);
  color: var(--pi-amber-ink);
}

.seq-pip.is-current {
  background: var(--ui-primary);
  border-color: var(--ui-primary);
  color: var(--ui-primary-foreground);
  font-weight: 700;
}

.turn-commit-title {
  margin: 0 0 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--ui-foreground);
}

.turn-batch-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.turn-batch-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 12.5px;
  line-height: 1.5;
}

.turn-batch-detail {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  color: var(--ui-foreground);
  overflow-wrap: anywhere;
}

.turn-kv {
  margin-bottom: 8px;
}

.turn-kv:last-child {
  margin-bottom: 0;
}

.turn-observer-text,
.turn-ram-note,
.ram-lost-text,
.turn-recovery-summary {
  margin: 4px 0 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--ui-foreground);
}

.turn-ram-note {
  color: var(--ui-muted-foreground);
}

.ram-wiped-box {
  border-color: var(--pi-rose-border);
  background: var(--pi-rose-bg);
}

.ram-lost-text {
  color: var(--pi-rose-ink);
  text-decoration: line-through;
}

.recovery-panel {
  border-color: var(--pi-teal-border);
}

.turn-recovery-summary {
  font-weight: 600;
  margin-bottom: 6px;
}

.turn-recovery-steps {
  margin: 0;
  padding-left: 18px;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--ui-foreground);
}
</style>
