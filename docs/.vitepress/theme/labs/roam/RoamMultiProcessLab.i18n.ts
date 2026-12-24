import type { SiteLocale } from '../../lib/i18n'

export type BoundaryTab = 'chord' | 'widget' | 'terminal'
export type ResizeOwner = 'tab-a' | 'tab-b'

export type ChordLogPayload =
  | { readonly kind: 'init' }
  | {
      readonly kind: 'wire'
      readonly label: string
      readonly inFlightCount: number
      readonly windowSize: number
    }
  | { readonly kind: 'fold'; readonly label: string; readonly pendingCount: number }
  | { readonly kind: 'bypass'; readonly callId: number; readonly flushed: string }
  | { readonly kind: 'result'; readonly callId: number }
  | { readonly kind: 'idle' }
  | { readonly kind: 'ack-flush'; readonly ackedLabel: string; readonly merged: string }
  | {
      readonly kind: 'ack'
      readonly ackedLabel: string
      readonly inFlightCount: number
      readonly windowSize: number
    }
  | { readonly kind: 'reset' }

export type WidgetLogPayload =
  | { readonly kind: 'csp' }
  | { readonly kind: 'delta'; readonly rev: number; readonly inFlight: number }
  | { readonly kind: 'pi-send'; readonly count: number }
  | { readonly kind: 'blocked' }
  | { readonly kind: 'reset' }

export interface RoamMultiProcessLabCopy {
  readonly topologyAria: string
  readonly topologyHeading: string
  readonly channelChip: Record<BoundaryTab, string>
  readonly tabsAria: string
  readonly tabChord: string
  readonly tabWidget: string
  readonly tabTerminal: string
  readonly chordToolbarAria: string
  readonly btnEmitDelta: string
  readonly btnInvokeRpc: string
  readonly btnAckOldest: string
  readonly btnResetChord: string
  readonly chordWindowHeading: (kWindow: number) => string
  readonly chordInFlightChip: (count: number, kWindow: number) => string
  readonly chordSlotLabel: (idx: number) => string
  readonly chordSlotEmpty: string
  readonly pendingOpsLabel: string
  readonly pendingOpsEmpty: string
  readonly chordLogHeading: string
  readonly widgetToolbarAria: string
  readonly btnMutateWidgetState: string
  readonly btnCallPiSend: string
  readonly btnProbeLocalStorage: string
  readonly btnResetWidget: string
  readonly widgetCardHeading: string
  readonly widgetIframeSnippet: string
  readonly widgetStatFlightRev: (rev: number) => string
  readonly widgetStatPiSend: (count: number) => string
  readonly widgetStatBlocked: (count: number) => string
  readonly widgetLogHeading: string
  readonly switchKillWorkerAria: string
  readonly switchKillWorkerLabel: string
  readonly switchRestartServerAria: string
  readonly switchRestartServerLabel: string
  readonly switchDowngradeAria: string
  readonly switchDowngradeBefore: string
  readonly switchDowngradeMiddle: string
  readonly switchDowngradeAfter: string
  readonly resizeOwnerLabel: string
  readonly resizeOwnerAria: string
  readonly resizeOwnerTabA: string
  readonly resizeOwnerTabB: string
  readonly tabAName: string
  readonly tabBName: string
  readonly ptyCardHeading: string
  readonly ptyAliveChip: string
  readonly ptyRunningUninterrupted: string
  readonly ptyOwnerReadOnlyFrozen: string
  readonly termNoteBefore: string
  readonly termNoteAfter: string
  readonly attachCardHeading: string
  readonly wsRouteLabel: string
  readonly inputResizeLabel: string
  readonly wsStateRestarting: string
  readonly wsStateDowngraded: string
  readonly wsStateConnected: string
  readonly inputModeWatchOnly: string
  readonly inputModeInteractive: (ownerName: string, geometry: string) => string
  readonly topoBrowserTitle: string
  readonly topoBrowserChipChord: (inFlight: number, kWindow: number) => string
  readonly topoBrowserChipWidget: string
  readonly topoBrowserChipTerminalWatch: string
  readonly topoBrowserChipTerminalUse: string
  readonly topoBrowserDesc: Record<BoundaryTab, string>
  readonly topoServerTitle: string
  readonly topoServerChipRestarting: string
  readonly topoServerChipChord: string
  readonly topoServerChipTerminal: string
  readonly topoServerChipWidget: string
  readonly topoServerDesc: Record<BoundaryTab, string>
  readonly topoWorkerTitle: string
  readonly topoWorkerChipKilled: string
  readonly topoWorkerChipChord: (pendingCount: number) => string
  readonly topoWorkerChipRunning: string
  readonly topoWorkerDescChord: string
  readonly topoWorkerDescKilled: string
  readonly topoWorkerDescDefault: string
  readonly topoPiEnvTitle: string
  readonly topoPiEnvChip: string
  readonly topoPiEnvDesc: string
  readonly invariantPrefix: string
  readonly invariantChordFolded: (pendingCount: number) => string
  readonly invariantChordDefault: string
  readonly invariantWidgetBlocked: string
  readonly invariantWidgetDefault: string
  readonly invariantTerminalDowngraded: string
  readonly invariantTerminalFaultSurvived: string
  readonly invariantTerminalDefault: string
  readonly formatChordLog: (payload: ChordLogPayload) => string
  readonly formatWidgetLog: (payload: WidgetLogPayload) => string
}

export const ROAM_MULTI_PROCESS_LAB_COPY: Record<SiteLocale, RoamMultiProcessLabCopy> = {
  en: {
    topologyAria: 'Four-tier cross-process topology inside a single browser tab',
    topologyHeading: 'Four-Tier Cross-Process Boundary Topology Inside One Browser Tab',
    channelChip: {
      chord: 'Channel 1 · /chord Wire v5',
      widget: 'Channel 2 · iframe postMessage',
      terminal: 'Channel 3 · /x/pi.terminals/attach',
    },
    tabsAria: 'Select multi-process boundary and flow-control experiment',
    tabChord: 'Chord K=2 Flow Control & Bypass',
    tabWidget: 'Opaque HTML Widget Sandbox',
    tabTerminal: 'Dedicated Terminal WS & Crash Survival',
    chordToolbarAria: 'Chord flow-control and bypass controls',
    btnEmitDelta: 'Emit State Update (Delta)',
    btnInvokeRpc: 'Invoke RPC Call (call)',
    btnAckOldest: 'Simulate Tab ACK',
    btnResetChord: 'Reset Flow Window',
    chordWindowHeading: (kWindow) => `IN-FLIGHT STATE WINDOW (K = ${kWindow}) & PENDINGOPS`,
    chordInFlightChip: (count, kWindow) => `In-flight ${count} / ${kWindow}`,
    chordSlotLabel: (idx) => `Slot #${idx}`,
    chordSlotEmpty: 'Idle',
    pendingOpsLabel: 'Source-side Coalescing PendingOps',
    pendingOpsEmpty: 'Empty (window has room or flushed via ACK / RPC bypass)',
    chordLogHeading: 'WIRE v5 FRAME ORDER & BYPASS LOG',
    widgetToolbarAria: 'HTML Widget sandbox boundary controls',
    btnMutateWidgetState: 'Mutate pi.state (test flight queue)',
    btnCallPiSend: 'Call pi.send (act as user)',
    btnProbeLocalStorage: 'Probe Parent localStorage',
    btnResetWidget: 'Reset Sandbox Log',
    widgetCardHeading: 'IFRAME SANDBOX ATTRIBUTES & CONTROLLED BRIDGE',
    widgetIframeSnippet: `<iframe
  sandbox="allow-scripts allow-modals"
  referrerpolicy="no-referrer"
  <!-- allow-same-origin intentionally omitted -->
/>
# HTTP Response Header on frame route:
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' ...`,
    widgetStatFlightRev: (rev) => `pi.state flight seq: rev ${rev}`,
    widgetStatPiSend: (count) => `pi.send → SessionControl: ${count} ${count === 1 ? 'call' : 'calls'}`,
    widgetStatBlocked: (count) => `Blocked probes: ${count}`,
    widgetLogHeading: 'POSTMESSAGE BRIDGE & CSP BLOCK LOG',
    switchKillWorkerAria: 'Toggle killing Session Worker fault',
    switchKillWorkerLabel: 'Kill Session Worker',
    switchRestartServerAria: 'Toggle restarting pi-roam Server fault',
    switchRestartServerLabel: 'Restart Server',
    switchDowngradeAria: 'Downgrade terminal access from Use to Read',
    switchDowngradeBefore: 'Downgrade access from ',
    switchDowngradeMiddle: ' to ',
    switchDowngradeAfter: '',
    resizeOwnerLabel: 'Last Typist (Resize Owner)',
    resizeOwnerAria: 'Select the most recent typing terminal tab',
    resizeOwnerTabA: 'Tab A (120×36)',
    resizeOwnerTabB: 'Tab B (80×24)',
    tabAName: 'Tab A',
    tabBName: 'Tab B',
    ptyCardHeading: 'RUST PI-ENV DAEMON PTY STATE',
    ptyAliveChip: 'PID 41820 · Alive',
    ptyRunningUninterrupted: 'PTY process uninterrupted',
    ptyOwnerReadOnlyFrozen: 'read-only frozen',
    termNoteBefore:
      'Whether Session Worker crashes or Server restarts, the PTY hosted in the standalone ',
    termNoteAfter: ' daemon stays alive and preserves the terminal buffer.',
    attachCardHeading: 'ATTACH CHANNEL & ACCESS STATE',
    wsRouteLabel: 'WebSocket Route State',
    inputResizeLabel: 'Input & Resize Control',
    wsStateRestarting: 'WS reconnecting (re-attaches automatically on recovery)',
    wsStateDowngraded:
      'Closed with CLOSE_ACCESS (4409) and reconnected as watch-only (total revocation sends CLOSE_FORBIDDEN 4403)',
    wsStateConnected: 'Connected directly to /x/pi.terminals/attach/:session/:terminal',
    inputModeWatchOnly: 'watch-only (stdin keystrokes and TIOCSWINSZ resize blocked)',
    inputModeInteractive: (ownerName, geometry) =>
      `Read/write interactive (resize owned by last typist: ${ownerName} · ${geometry})`,
    topoBrowserTitle: '① Browser Tab',
    topoBrowserChipChord: (inFlight, kWindow) => `WS /chord · In-flight ${inFlight}/${kWindow}`,
    topoBrowserChipWidget: 'Host + Opaque iframe',
    topoBrowserChipTerminalWatch: 'Terminal WS (watch-only)',
    topoBrowserChipTerminalUse: 'Terminal WS (Use)',
    topoBrowserDesc: {
      chord: 'Consumes binary Wire v5 frames and sends ACKs back.',
      widget: 'Host page holds auth; Widget is confined to an opaque-origin sandbox.',
      terminal: 'One tab simultaneously holds /chord and a dedicated Terminal WS.',
    },
    topoServerTitle: '② pi-roam Server',
    topoServerChipRestarting: 'Restarting (reconnecting)',
    topoServerChipChord: 'Zero-parse relay (origin rewrite)',
    topoServerChipTerminal: 'Auth proxy · CLOSE_ACCESS',
    topoServerChipWidget: 'SessionControl gateway',
    topoServerDesc: {
      chord: 'Rewrites only the outer origin envelope without parsing inner Parts.',
      widget: 'All pi.send intents go through SessionControl verified as the authenticated user.',
      terminal: 'Emits CLOSE_ACCESS immediately upon permission downgrade to cut off writes.',
    },
    topoWorkerTitle: '③ Session Worker',
    topoWorkerChipKilled: 'Crashed via SIGKILL',
    topoWorkerChipChord: (pendingCount) => `PendingOps: ${pendingCount}`,
    topoWorkerChipRunning: 'Runs Agent & plugins',
    topoWorkerDescChord: 'Performs K=2 state coalescing and pre-flush on call window bypass.',
    topoWorkerDescKilled: 'Worker crash does not affect PTY processes running inside pi-env!',
    topoWorkerDescDefault: 'Isolates per-session execution and code state.',
    topoPiEnvTitle: '④ Rust pi-env Daemon',
    topoPiEnvChip: 'PTY stays alive',
    topoPiEnvDesc:
      'Standalone daemon owns real PTYs and child processes, surviving Worker crashes and Server restarts.',
    invariantPrefix: 'Multi-Process Boundary Invariant: ',
    invariantChordFolded: (pendingCount) =>
      `K=2 window is full with ${pendingCount} folded ${pendingCount === 1 ? 'update' : 'updates'} in PendingOps: if an RPC call arrives now, Chord flushes the pending state before sending result, preventing both queue buildup and UI tearing.`,
    invariantChordDefault:
      'Wire v5 zero-parse relay + K=2 ACK flow-control window: Server only rewrites the outer origin envelope, at most 2 state frames may be in flight, and excess updates automatically fold into source-side PendingOps.',
    invariantWidgetBlocked:
      'Opaque sandbox invariant verified: the HTML Widget iframe intentionally omits allow-same-origin, forcing an unpredictable null origin; any attempt to read parent localStorage, Cookie, or DOM throws SecurityError at the browser engine boundary.',
    invariantWidgetDefault:
      'HTML Widget retains only two controlled postMessage channels: flight-ordered Delta pi.state syncs view state, while pi.send routes through host SessionControl as the real user to prevent unauthorized escalation.',
    invariantTerminalDowngraded:
      'Permission downgrade invariant: when terminal access drops from Use to Read, Server does not silently drop keystrokes—it immediately closes the existing attach socket with CLOSE_ACCESS, forcing a clean watch-only reconnect and reclaiming resize ownership.',
    invariantTerminalFaultSurvived:
      'Crash-proof PTY survival invariant: terminals use a dedicated WebSocket directly to the Rust pi-env daemon, completely decoupled from Chord and Session Worker—even after Worker SIGKILL or Server restart, running PTYs and terminal history stay intact.',
    invariantTerminalDefault:
      'Multi-client terminal collaboration invariant: PTYs live in the standalone Rust pi-env daemon; when multiple tabs attach concurrently, terminal geometry (cols×rows) ownership automatically follows the last typist to prevent split-screen jitter.',
    formatChordLog: (p) => {
      switch (p.kind) {
        case 'init':
          return 'Server zero-parse relay rewrites the outer origin=7 envelope; in-flight state window currently holds 1 / 2.'
        case 'wire':
          return `Sent ${p.label} (window ${p.inFlightCount}/${p.windowSize}); Server relays directly without parsing Part payloads.`
        case 'fold':
          return `K=2 window full! ${p.label} folded into source-side PendingOps (${p.pendingCount} pending ${p.pendingCount === 1 ? 'update' : 'updates'} queued), never stacking stale frames.`
        case 'bypass':
          return `RPC call#${p.callId} took the bypass fast lane: forced flush of folded state(${p.flushed}) right before result(${p.callId}), so the client never flashes stale UI!`
        case 'result':
          return `RPC call#${p.callId} result bypassed the K=2 state window straight to the browser (no PendingOps backlog needed pre-flush).`
        case 'idle':
          return 'In-flight window is already empty; no ACK needed.'
        case 'ack-flush':
          return `Tab ACKed ${p.ackedLabel}, freeing a slot → immediately emitted one merged delta state(${p.merged}).`
        case 'ack':
          return `Tab ACKed ${p.ackedLabel}; in-flight window dropped to ${p.inFlightCount}/${p.windowSize}.`
        case 'reset':
          return 'Reset Chord /chord window: origin=7 in-flight 1/2, PendingOps empty.'
      }
    },
    formatWidgetLog: (p) => {
      switch (p.kind) {
        case 'csp':
          return 'iframe uses sandbox="allow-scripts allow-modals" + referrerpolicy="no-referrer" (explicitly omitting allow-same-origin) with an HTTP Content-Security-Policy header locking origin to opaque null.'
        case 'delta':
          return `postMessage emitted flight-ordered Delta pi.state (rev=${p.rev}, inFlight=${p.inFlight}) → host deduplicates strictly by commit order so older frames never overwrite newer ones.`
        case 'pi-send':
          return `iframe called pi.send("Apply filter preset #${p.count}") → host forwards to SessionControl and injects into the conversation as the authenticated user, unable to bypass session permissions.`
        case 'blocked':
          return 'SecurityError: Failed to read "localStorage" from "Window" — opaque origin (null) completely isolates parent Cookie, Storage, and DOM!'
        case 'reset':
          return 'Sandbox state reset: sandbox="allow-scripts allow-modals" · referrerpolicy="no-referrer" · no allow-same-origin.'
      }
    },
  },
  'zh-CN': {
    topologyAria: '单标签页四层跨进程拓扑',
    topologyHeading: '单浏览器标签页内的四层跨进程边界拓扑',
    channelChip: {
      chord: '通道 1 · /chord Wire v5',
      widget: '通道 2 · iframe postMessage',
      terminal: '通道 3 · /x/pi.terminals/attach',
    },
    tabsAria: '选择多进程边界与流控实验场景',
    tabChord: 'Chord K=2 流控与穿窗',
    tabWidget: 'HTML Widget 不透明沙箱',
    tabTerminal: 'Terminal 独立通道与崩溃存活',
    chordToolbarAria: 'Chord 流控与穿窗操作',
    btnEmitDelta: '发射状态更新 (Delta)',
    btnInvokeRpc: '发起 RPC 调用 (call)',
    btnAckOldest: '模拟标签页 ACK',
    btnResetChord: '重置流控窗口',
    chordWindowHeading: (kWindow) => `在途状态窗口（K = ${kWindow}）与 PENDINGOPS`,
    chordInFlightChip: (count, kWindow) => `在途 ${count} / ${kWindow}`,
    chordSlotLabel: (idx) => `槽位 #${idx}`,
    chordSlotEmpty: '空闲',
    pendingOpsLabel: '源端折叠区 PendingOps',
    pendingOpsEmpty: '空（窗口未满或已随 ACK / RPC 预刷清空）',
    chordLogHeading: 'WIRE v5 帧顺序与穿窗日志',
    widgetToolbarAria: 'HTML Widget 沙箱边界操作',
    btnMutateWidgetState: '修改 pi.state (测试飞行队列)',
    btnCallPiSend: '调用 pi.send (用户身份发言)',
    btnProbeLocalStorage: '尝试访问父页 localStorage',
    btnResetWidget: '重置沙箱日志',
    widgetCardHeading: 'IFRAME 沙箱属性与受控桥接',
    widgetIframeSnippet: `<iframe
  sandbox="allow-scripts allow-modals"
  referrerpolicy="no-referrer"
  <!-- 刻意省略 allow-same-origin -->
/>
# HTTP Response Header on frame route:
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' ...`,
    widgetStatFlightRev: (rev) => `pi.state 飞行序号: rev ${rev}`,
    widgetStatPiSend: (count) => `pi.send → SessionControl: ${count} 次`,
    widgetStatBlocked: (count) => `越权拦截: ${count} 次`,
    widgetLogHeading: 'POSTMESSAGE 桥接与 CSP 拦截日志',
    switchKillWorkerAria: '切换杀死 Session Worker 故障',
    switchKillWorkerLabel: '杀死 Session Worker',
    switchRestartServerAria: '切换重启 pi-roam Server 故障',
    switchRestartServerLabel: '重启 Server',
    switchDowngradeAria: '将终端权限从 Use 降级为 Read',
    switchDowngradeBefore: '权限从 ',
    switchDowngradeMiddle: ' 降级为 ',
    switchDowngradeAfter: '',
    resizeOwnerLabel: '最后键入者 (Resize Owner)',
    resizeOwnerAria: '选择最后键入的终端标签页',
    resizeOwnerTabA: '标签页 A (120×36)',
    resizeOwnerTabB: '标签页 B (80×24)',
    tabAName: '标签页 A',
    tabBName: '标签页 B',
    ptyCardHeading: 'RUST PI-ENV DAEMON PTY 状态',
    ptyAliveChip: 'PID 41820 · 存活',
    ptyRunningUninterrupted: 'PTY 进程未中断',
    ptyOwnerReadOnlyFrozen: '仅读冻结',
    termNoteBefore: '无论 Session Worker 崩溃还是 Server 重启，托管于独立守护进程 ',
    termNoteAfter: ' 内的 PTY 始终存活并保留终端缓冲区。',
    attachCardHeading: 'ATTACH 通道与权限态',
    wsRouteLabel: 'WebSocket 路由状态',
    inputResizeLabel: '输入与尺寸控制权',
    wsStateRestarting: 'WS 重连中（恢复后重新 attach）',
    wsStateDowngraded:
      '已因 CLOSE_ACCESS (4409) 断开并重连为只读观看（完全撤销权限时发 CLOSE_FORBIDDEN 4403）',
    wsStateConnected: '已直连 /x/pi.terminals/attach/:session/:terminal',
    inputModeWatchOnly: 'watch-only（禁止 stdin 键入与 TIOCSWINSZ 调整尺寸）',
    inputModeInteractive: (ownerName, geometry) =>
      `读写交互（当前尺寸所有权归属最后键入者：${ownerName} · ${geometry}）`,
    topoBrowserTitle: '① Browser Tab',
    topoBrowserChipChord: (inFlight, kWindow) => `WS /chord · 在途 ${inFlight}/${kWindow}`,
    topoBrowserChipWidget: 'Host + 不透明 iframe',
    topoBrowserChipTerminalWatch: 'Terminal WS (watch-only)',
    topoBrowserChipTerminalUse: 'Terminal WS (Use)',
    topoBrowserDesc: {
      chord: '消费二进制 Wire v5 帧并回传 ACK。',
      widget: '宿主页持有认证；Widget 困在不透明 origin 沙箱。',
      terminal: '单标签页同时持有 /chord 与独立 Terminal WS。',
    },
    topoServerTitle: '② pi-roam Server',
    topoServerChipRestarting: '重启中断（重连中）',
    topoServerChipChord: '零解析中继 (origin 改写)',
    topoServerChipTerminal: '鉴权代理 · CLOSE_ACCESS',
    topoServerChipWidget: 'SessionControl 入口',
    topoServerDesc: {
      chord: '只改写外层 origin 信封，不解析内部 Part。',
      widget: '所有 pi.send 统一经 SessionControl 按用户身份校验。',
      terminal: '权限降级瞬间发 CLOSE_ACCESS 关闭写通道。',
    },
    topoWorkerTitle: '③ Session Worker',
    topoWorkerChipKilled: '已 SIGKILL 崩溃',
    topoWorkerChipChord: (pendingCount) => `PendingOps: ${pendingCount}`,
    topoWorkerChipRunning: '运行 Agent 与插件',
    topoWorkerDescChord: '执行 K=2 状态折叠与 call 穿窗预刷。',
    topoWorkerDescKilled: 'Worker 崩溃不影响 pi-env 中的 PTY 进程！',
    topoWorkerDescDefault: '隔离单会话执行与代码状态。',
    topoPiEnvTitle: '④ Rust pi-env Daemon',
    topoPiEnvChip: 'PTY 持续存活',
    topoPiEnvDesc: '独立守护进程托管真实 PTY 与子进程，跨越 Worker 崩溃与 Server 重启不掉线。',
    invariantPrefix: '多进程边界不变量：',
    invariantChordFolded: (pendingCount) =>
      `K=2 窗口已满且 PendingOps 折叠了 ${pendingCount} 笔更新：此时若发起 RPC call，Chord 会在发出 result 前强制刷出等待中的 state，既消除队列积压又保证 UI 零撕裂。`,
    invariantChordDefault:
      'Wire v5 零解析中继 + K=2 ACK 流控窗口：Server 只改写外层 origin 信封，状态更新最多允许 2 帧在途，超额更新自动折叠在源端 PendingOps。',
    invariantWidgetBlocked:
      '不透明沙箱不变量已验证：HTML Widget iframe 故意省略 allow-same-origin，使 origin 成为不可预测的 null；任何访问父页 localStorage、Cookie 或 DOM 的尝试都在浏览器引擎层直接抛出 SecurityError。',
    invariantWidgetDefault:
      'HTML Widget 仅保留两条受控 postMessage 通道：飞行有序的 Delta pi.state 同步视图状态，pi.send 则经宿主 SessionControl 以真实用户身份发言，杜绝未授权越权调用。',
    invariantTerminalDowngraded:
      '权限降级不变量：当终端权限从 Use 降为 Read 时，Server 不会原地静默忽略按键，而是立刻以 CLOSE_ACCESS 关闭现有 attach 连接，强制客户端重连为只读 watch-only 模式并回收 resize 所有权。',
    invariantTerminalFaultSurvived:
      'PTY 跨故障存活不变量：终端走独立 WebSocket 直抵 Rust pi-env 守护进程，与 Chord 及 Session Worker 彻底解耦——即使 Worker 被 SIGKILL 或 Server 重启，运行中的 PTY 与终端历史仍完好无损。',
    invariantTerminalDefault:
      '多客户端终端协同不变量：PTY 驻留在独立的 Rust pi-env daemon 中，多标签页同时 attach 时，终端尺寸（cols×rows）所有权自动跟随最后键入者（last-typer），避免分屏抖动。',
    formatChordLog: (p) => {
      switch (p.kind) {
        case 'init':
          return 'Server 以零解析中继改写外层 origin=7 信封；当前在途 state 窗口占用 1 / 2。'
        case 'wire':
          return `发出 ${p.label}（窗口 ${p.inFlightCount}/${p.windowSize}），Server 不解析 Part 载荷直接中继。`
        case 'fold':
          return `K=2 窗口已满！${p.label} 在源端 PendingOps 中折叠合并（累计 ${p.pendingCount} 笔待刷更新），绝不堆积过时帧。`
        case 'bypass':
          return `RPC call#${p.callId} 走穿窗快车道：发出 result 前强制先刷出折叠态 state(${p.flushed})，紧随 result(${p.callId})，客户端绝不闪回旧状态！`
        case 'result':
          return `RPC call#${p.callId} 的 result 绕过 K=2 状态窗直达浏览器（无积压 PendingOps 需要预刷）。`
        case 'idle':
          return '在途窗口已空，无需 ACK。'
        case 'ack-flush':
          return `标签页 ACK ${p.ackedLabel} 腾出槽位 → 立刻发出一帧合并增量 state(${p.merged})。`
        case 'ack':
          return `标签页 ACK ${p.ackedLabel}，在途窗口降至 ${p.inFlightCount}/${p.windowSize}。`
        case 'reset':
          return '已重置 Chord /chord 窗口：origin=7 在途 1/2，PendingOps 为空。'
      }
    },
    formatWidgetLog: (p) => {
      switch (p.kind) {
        case 'csp':
          return 'iframe 使用 sandbox="allow-scripts allow-modals" + referrerpolicy="no-referrer"（显式省略 allow-same-origin），配合 HTTP Content-Security-Policy 响应头将 origin 锁定为不透明 null。'
        case 'delta':
          return `postMessage 发出飞行有序 Delta pi.state (rev=${p.rev}, inFlight=${p.inFlight}) → 宿主按提交序号严格排重，旧帧绝不覆盖新帧。`
        case 'pi-send':
          return `iframe 调用 pi.send("应用筛选方案 #${p.count}") → 宿主转交 SessionControl，以真实用户身份注入对话，无法绕过会话权限。`
        case 'blocked':
          return 'SecurityError: Failed to read "localStorage" from "Window" — 不透明 origin (null) 彻底隔离父页 Cookie、Storage 与 DOM！'
        case 'reset':
          return '沙箱状态已重置：sandbox="allow-scripts allow-modals" · referrerpolicy="no-referrer" · 无 allow-same-origin。'
      }
    },
  },
  ja: {
    topologyAria: '単一ブラウザタブ内の 4 層クロスプロセス構成',
    topologyHeading: '単一ブラウザタブ内の 4 層クロスプロセス境界トポロジ',
    channelChip: {
      chord: 'チャネル 1 · /chord Wire v5',
      widget: 'チャネル 2 · iframe postMessage',
      terminal: 'チャネル 3 · /x/pi.terminals/attach',
    },
    tabsAria: 'マルチプロセス境界およびフロー制御の実験シナリオを選択',
    tabChord: 'Chord K=2 フロー制御と穿窓',
    tabWidget: 'HTML Widget 不透明サンドボックス',
    tabTerminal: 'Terminal 独立チャネルとクラッシュ生存',
    chordToolbarAria: 'Chord フロー制御・穿窓操作バー',
    btnEmitDelta: '状態更新を送信 (Delta)',
    btnInvokeRpc: 'RPC 呼び出しを実行 (call)',
    btnAckOldest: 'タブ ACK をシミュレート',
    btnResetChord: 'フロー制御ウィンドウをリセット',
    chordWindowHeading: (kWindow) => `送信中状態ウィンドウ（K = ${kWindow}）と PENDINGOPS`,
    chordInFlightChip: (count, kWindow) => `送信中 ${count} / ${kWindow}`,
    chordSlotLabel: (idx) => `スロット #${idx}`,
    chordSlotEmpty: '空き',
    pendingOpsLabel: '送信元の畳み込み領域 PendingOps',
    pendingOpsEmpty: '空（ウィンドウに空きあり、または ACK / RPC 事前フラッシュ済み）',
    chordLogHeading: 'WIRE v5 フレーム順序と穿窓ログ',
    widgetToolbarAria: 'HTML Widget サンドボックス境界操作バー',
    btnMutateWidgetState: 'pi.state を更新 (フライトキュー検証)',
    btnCallPiSend: 'pi.send を呼び出す (ユーザー権限で送信)',
    btnProbeLocalStorage: '親ページの localStorage へアクセス試行',
    btnResetWidget: 'サンドボックスログをリセット',
    widgetCardHeading: 'IFRAME サンドボックス属性と制御ブリッジ',
    widgetIframeSnippet: `<iframe
  sandbox="allow-scripts allow-modals"
  referrerpolicy="no-referrer"
  <!-- allow-same-origin を意図的に省略 -->
/>
# フレームルート上の HTTP レスポンスヘッダ:
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' ...`,
    widgetStatFlightRev: (rev) => `pi.state フライト番号: rev ${rev}`,
    widgetStatPiSend: (count) => `pi.send → SessionControl: ${count} 回`,
    widgetStatBlocked: (count) => `権限外アクセス遮断: ${count} 回`,
    widgetLogHeading: 'POSTMESSAGE ブリッジと CSP 遮断ログ',
    switchKillWorkerAria: 'Session Worker の強制終了障害を切り替え',
    switchKillWorkerLabel: 'Session Worker を強制終了',
    switchRestartServerAria: 'pi-roam Server の再起動障害を切り替え',
    switchRestartServerLabel: 'Server を再起動',
    switchDowngradeAria: '端末権限を Use から Read へ降格',
    switchDowngradeBefore: '権限を ',
    switchDowngradeMiddle: ' から ',
    switchDowngradeAfter: ' へ降格',
    resizeOwnerLabel: '最終入力者 (Resize Owner)',
    resizeOwnerAria: '最後に入力した端末タブを選択',
    resizeOwnerTabA: 'タブ A (120×36)',
    resizeOwnerTabB: 'タブ B (80×24)',
    tabAName: 'タブ A',
    tabBName: 'タブ B',
    ptyCardHeading: 'RUST PI-ENV DAEMON PTY 状態',
    ptyAliveChip: 'PID 41820 · 生存中',
    ptyRunningUninterrupted: 'PTY プロセス継続中',
    ptyOwnerReadOnlyFrozen: '読み取り専用で凍結',
    termNoteBefore:
      'Session Worker がクラッシュしても Server が再起動しても、独立したデーモン ',
    termNoteAfter: ' 内の PTY は生存し続け、端末バッファを保持します。',
    attachCardHeading: 'ATTACH チャネルと権限状態',
    wsRouteLabel: 'WebSocket ルート状態',
    inputResizeLabel: '入力・リサイズ制御権',
    wsStateRestarting: 'WS 再接続中（復旧後に再 attach）',
    wsStateDowngraded:
      'CLOSE_ACCESS (4409) で切断し読み取り専用として再接続済み（完全剥奪時は CLOSE_FORBIDDEN 4403 を送出）',
    wsStateConnected: '/x/pi.terminals/attach/:session/:terminal へ直接接続中',
    inputModeWatchOnly: 'watch-only（stdin 入力および TIOCSWINSZ リサイズを禁止）',
    inputModeInteractive: (ownerName, geometry) =>
      `読み書き対話（現在のリサイズ所有権は最終入力者：${ownerName} · ${geometry}）`,
    topoBrowserTitle: '① Browser Tab',
    topoBrowserChipChord: (inFlight, kWindow) => `WS /chord · 送信中 ${inFlight}/${kWindow}`,
    topoBrowserChipWidget: 'Host + 不透明 iframe',
    topoBrowserChipTerminalWatch: 'Terminal WS (watch-only)',
    topoBrowserChipTerminalUse: 'Terminal WS (Use)',
    topoBrowserDesc: {
      chord: 'バイナリの Wire v5 フレームを消費して ACK を返します。',
      widget: 'ホストページが認証を保持し、Widget は不透明オリジンのサンドボックスに隔離されます。',
      terminal: '単一タブで /chord と独立した Terminal WS を同時に保持します。',
    },
    topoServerTitle: '② pi-roam Server',
    topoServerChipRestarting: '再起動中断（再接続中）',
    topoServerChipChord: 'ゼロパース中継 (origin 書換)',
    topoServerChipTerminal: '認証プロキシ · CLOSE_ACCESS',
    topoServerChipWidget: 'SessionControl 窓口',
    topoServerDesc: {
      chord: '外側の origin エンベロープのみ書き換え、内部 Part は解析しません。',
      widget: 'すべての pi.send は SessionControl を経由してユーザー本人として検証されます。',
      terminal: '権限降格の瞬間に CLOSE_ACCESS を送出して書き込みチャネルを閉じます。',
    },
    topoWorkerTitle: '③ Session Worker',
    topoWorkerChipKilled: 'SIGKILL でクラッシュ',
    topoWorkerChipChord: (pendingCount) => `PendingOps: ${pendingCount}`,
    topoWorkerChipRunning: 'Agent とプラグインを実行中',
    topoWorkerDescChord: 'K=2 状態の畳み込みと call 穿窓時の事前フラッシュを実行します。',
    topoWorkerDescKilled: 'Worker がクラッシュしても pi-env 内の PTY プロセスには影響しません！',
    topoWorkerDescDefault: '単一セッションの実行とコード状態を分離します。',
    topoPiEnvTitle: '④ Rust pi-env Daemon',
    topoPiEnvChip: 'PTY 継続生存',
    topoPiEnvDesc:
      '独立したデーモンが実 PTY と子プロセスを管理し、Worker クラッシュや Server 再起動を超えて切断されません。',
    invariantPrefix: 'マルチプロセス境界の不変条件：',
    invariantChordFolded: (pendingCount) =>
      `K=2 ウィンドウが満杯になり PendingOps が ${pendingCount} 件の更新を畳み込んでいます。この状態で RPC call を送ると、Chord は result 送出前に待機中の state を強制フラッシュし、キュー滞留を防ぎつつ UI ティアリングをゼロに保ちます。`,
    invariantChordDefault:
      'Wire v5 ゼロパース中継 + K=2 ACK フロー制御ウィンドウ：Server は外側の origin エンベロープのみを書き換え、状態更新は最大 2 フレームまで送信中を許可し、超過分は送信元の PendingOps へ自動畳み込みします。',
    invariantWidgetBlocked:
      '不透明サンドボックスの不変条件を検証済み：HTML Widget iframe は allow-same-origin を意図的に省略して origin を予測不能な null に固定します。親ページの localStorage・Cookie・DOM へのあらゆるアクセス試行はブラウザエンジン層で直ちに SecurityError となります。',
    invariantWidgetDefault:
      'HTML Widget に残される postMessage チャネルは制御された 2 本のみです。フライト順序付き Delta の pi.state で表示状態を同期し、pi.send はホストの SessionControl を経て認証済みユーザー本人として送信されるため、権限外呼び出しを根絶します。',
    invariantTerminalDowngraded:
      '権限降格の不変条件：端末権限が Use から Read へ下がったとき、Server はキー入力を黙って無視するのではなく、即座に CLOSE_ACCESS で既存の attach 接続を切断し、クライアントを読み取り専用 watch-only モードへ再接続させて resize 所有権を回収します。',
    invariantTerminalFaultSurvived:
      'PTY の障害横断生存に関する不変条件：端末は独立した WebSocket で Rust pi-env デーモンへ直結し、Chord や Session Worker と完全に疎結合です。Worker が SIGKILL されても Server が再起動しても、実行中の PTY と端末履歴は損なわれません。',
    invariantTerminalDefault:
      'マルチクライアント端末協調の不変条件：PTY は独立した Rust pi-env daemon に常駐し、複数タブが同時に attach した際は端末サイズ（cols×rows）の所有権が自動的に最終入力者（last-typer）へ追従して画面のガタつきを防ぎます。',
    formatChordLog: (p) => {
      switch (p.kind) {
        case 'init':
          return 'Server はゼロパース中継で外側の origin=7 エンベロープを書き換えます。現在の送信中 state ウィンドウ占有は 1 / 2 です。'
        case 'wire':
          return `${p.label} を送出（ウィンドウ ${p.inFlightCount}/${p.windowSize}）。Server は Part ペイロードを解析せずそのまま中継します。`
        case 'fold':
          return `K=2 ウィンドウが満杯です！${p.label} を送信元の PendingOps で畳み込み統合しました（フラッシュ待ち累計 ${p.pendingCount} 件）。古いフレームは一切滞留させません。`
        case 'bypass':
          return `RPC call#${p.callId} が穿窓ファストパスを通過：result 送出前に畳み込み済み state(${p.flushed}) を強制フラッシュし、直後に result(${p.callId}) を続けるため、クライアントが古い状態へ一瞬戻ることはありません！`
        case 'result':
          return `RPC call#${p.callId} の result が K=2 状態ウィンドウを追い越してブラウザへ直達しました（事前フラッシュが必要な PendingOps はありません）。`
        case 'idle':
          return '送信中ウィンドウは空のため、ACK は不要です。'
        case 'ack-flush':
          return `タブが ${p.ackedLabel} を ACK してスロットを解放 → 直ちに統合差分 state(${p.merged}) を 1 フレーム送出しました。`
        case 'ack':
          return `タブが ${p.ackedLabel} を ACK し、送信中ウィンドウは ${p.inFlightCount}/${p.windowSize} になりました。`
        case 'reset':
          return 'Chord /chord ウィンドウをリセットしました：origin=7 送信中 1/2、PendingOps は空です。'
      }
    },
    formatWidgetLog: (p) => {
      switch (p.kind) {
        case 'csp':
          return 'iframe に sandbox="allow-scripts allow-modals" + referrerpolicy="no-referrer" を指定し（allow-same-origin を明示的に省略）、HTTP Content-Security-Policy レスポンスヘッダと組み合わせて origin を不透明な null に固定します。'
        case 'delta':
          return `postMessage でフライト順序付き Delta pi.state (rev=${p.rev}, inFlight=${p.inFlight}) を送信 → ホストがコミット順序で厳密に重複排除し、古いフレームが新しいフレームを上書きしません。`
        case 'pi-send':
          return `iframe が pi.send("フィルタ案 #${p.count} を適用") を呼び出し → ホストが SessionControl へ転送し、認証済みユーザー本人として会話へ注入するためセッション権限は回避できません。`
        case 'blocked':
          return 'SecurityError: Failed to read "localStorage" from "Window" — 不透明 origin (null) が親ページの Cookie・Storage・DOM を完全に隔離しました！'
        case 'reset':
          return 'サンドボックス状態をリセットしました：sandbox="allow-scripts allow-modals" · referrerpolicy="no-referrer" · allow-same-origin なし。'
      }
    },
  },
  ko: {
    topologyAria: '단일 브라우저 탭 내부의 4계층 크로스 프로세스 토폴로지',
    topologyHeading: '단일 브라우저 탭 내부의 4계층 크로스 프로세스 경계 토폴로지',
    channelChip: {
      chord: '채널 1 · /chord Wire v5',
      widget: '채널 2 · iframe postMessage',
      terminal: '채널 3 · /x/pi.terminals/attach',
    },
    tabsAria: '멀티 프로세스 경계 및 흐름 제어 실험 시나리오 선택',
    tabChord: 'Chord K=2 흐름 제어와 우회',
    tabWidget: 'HTML Widget 불투명 샌드박스',
    tabTerminal: 'Terminal 전용 채널과 크래시 생존',
    chordToolbarAria: 'Chord 흐름 제어 및 우회 도구 모음',
    btnEmitDelta: '상태 갱신 전송 (Delta)',
    btnInvokeRpc: 'RPC 호출 실행 (call)',
    btnAckOldest: '탭 ACK 시뮬레이션',
    btnResetChord: '흐름 제어 윈도우 초기화',
    chordWindowHeading: (kWindow) => `전송 중 상태 윈도우 (K = ${kWindow}) 및 PENDINGOPS`,
    chordInFlightChip: (count, kWindow) => `전송 중 ${count} / ${kWindow}`,
    chordSlotLabel: (idx) => `슬롯 #${idx}`,
    chordSlotEmpty: '유휴',
    pendingOpsLabel: '송신 측 병합 영역 PendingOps',
    pendingOpsEmpty: '비어 있음 (윈도우 여유 있거나 ACK / RPC 사전 플러시로 비워짐)',
    chordLogHeading: 'WIRE v5 프레임 순서 및 우회 로그',
    widgetToolbarAria: 'HTML Widget 샌드박스 경계 도구 모음',
    btnMutateWidgetState: 'pi.state 변경 (플라이트 큐 테스트)',
    btnCallPiSend: 'pi.send 호출 (사용자 권한으로 전송)',
    btnProbeLocalStorage: '부모 페이지 localStorage 접근 시도',
    btnResetWidget: '샌드박스 로그 초기화',
    widgetCardHeading: 'IFRAME 샌드박스 속성 및 제어 브리지',
    widgetIframeSnippet: `<iframe
  sandbox="allow-scripts allow-modals"
  referrerpolicy="no-referrer"
  <!-- allow-same-origin을 의도적으로 생략 -->
/>
# 프레임 라우트의 HTTP 응답 헤더:
Content-Security-Policy: default-src 'none'; script-src 'unsafe-inline' ...`,
    widgetStatFlightRev: (rev) => `pi.state 플라이트 순번: rev ${rev}`,
    widgetStatPiSend: (count) => `pi.send → SessionControl: ${count}회`,
    widgetStatBlocked: (count) => `권한 외 접근 차단: ${count}회`,
    widgetLogHeading: 'POSTMESSAGE 브리지 및 CSP 차단 로그',
    switchKillWorkerAria: 'Session Worker 강제 종료 장애 전환',
    switchKillWorkerLabel: 'Session Worker 강제 종료',
    switchRestartServerAria: 'pi-roam Server 재시작 장애 전환',
    switchRestartServerLabel: 'Server 재시작',
    switchDowngradeAria: '터미널 권한을 Use에서 Read로 강등',
    switchDowngradeBefore: '권한을 ',
    switchDowngradeMiddle: '에서 ',
    switchDowngradeAfter: '로 강등',
    resizeOwnerLabel: '마지막 입력자 (Resize Owner)',
    resizeOwnerAria: '마지막으로 입력한 터미널 탭 선택',
    resizeOwnerTabA: '탭 A (120×36)',
    resizeOwnerTabB: '탭 B (80×24)',
    tabAName: '탭 A',
    tabBName: '탭 B',
    ptyCardHeading: 'RUST PI-ENV DAEMON PTY 상태',
    ptyAliveChip: 'PID 41820 · 생존 중',
    ptyRunningUninterrupted: 'PTY 프로세스 중단 없음',
    ptyOwnerReadOnlyFrozen: '읽기 전용 동결',
    termNoteBefore:
      'Session Worker가 크래시하거나 Server가 재시작되더라도, 독립 데몬 ',
    termNoteAfter: ' 내부의 PTY는 계속 살아남아 터미널 버퍼를 보존합니다.',
    attachCardHeading: 'ATTACH 채널 및 권한 상태',
    wsRouteLabel: 'WebSocket 라우트 상태',
    inputResizeLabel: '입력 및 크기 제어권',
    wsStateRestarting: 'WS 재연결 중 (복구 후 자동 재 attach)',
    wsStateDowngraded:
      'CLOSE_ACCESS (4409)로 연결이 끊기고 읽기 전용으로 재연결됨 (권한 완전 철회 시 CLOSE_FORBIDDEN 4403 전송)',
    wsStateConnected: '/x/pi.terminals/attach/:session/:terminal에 직접 연결됨',
    inputModeWatchOnly: 'watch-only (stdin 키 입력 및 TIOCSWINSZ 크기 변경 차단)',
    inputModeInteractive: (ownerName, geometry) =>
      `읽기/쓰기 상호작용 (현재 크기 소유권은 마지막 입력자: ${ownerName} · ${geometry})`,
    topoBrowserTitle: '① Browser Tab',
    topoBrowserChipChord: (inFlight, kWindow) => `WS /chord · 전송 중 ${inFlight}/${kWindow}`,
    topoBrowserChipWidget: 'Host + 불투명 iframe',
    topoBrowserChipTerminalWatch: 'Terminal WS (watch-only)',
    topoBrowserChipTerminalUse: 'Terminal WS (Use)',
    topoBrowserDesc: {
      chord: '바이너리 Wire v5 프레임을 소비하고 ACK를 반환합니다.',
      widget: '호스트 페이지가 인증을 보유하며 Widget은 불투명 오리진 샌드박스에 격리됩니다.',
      terminal: '단일 탭이 /chord와 전용 Terminal WS를 동시에 유지합니다.',
    },
    topoServerTitle: '② pi-roam Server',
    topoServerChipRestarting: '재시작 중단 (재연결 중)',
    topoServerChipChord: '제로 파싱 중계 (origin 재작성)',
    topoServerChipTerminal: '인증 프록시 · CLOSE_ACCESS',
    topoServerChipWidget: 'SessionControl 관문',
    topoServerDesc: {
      chord: '외부 origin 봉투만 재작성하고 내부 Part는 파싱하지 않습니다.',
      widget: '모든 pi.send는 SessionControl을 거쳐 인증된 사용자 권한으로 검증됩니다.',
      terminal: '권한 강등 즉시 CLOSE_ACCESS를 전송해 쓰기 채널을 닫습니다.',
    },
    topoWorkerTitle: '③ Session Worker',
    topoWorkerChipKilled: 'SIGKILL로 크래시됨',
    topoWorkerChipChord: (pendingCount) => `PendingOps: ${pendingCount}`,
    topoWorkerChipRunning: 'Agent 및 플러그인 실행 중',
    topoWorkerDescChord: 'K=2 상태 병합과 call 우회 시 사전 플러시를 수행합니다.',
    topoWorkerDescKilled: 'Worker가 크래시해도 pi-env 내부의 PTY 프로세스에는 영향이 없습니다!',
    topoWorkerDescDefault: '단일 세션 실행과 코드 상태를 격리합니다.',
    topoPiEnvTitle: '④ Rust pi-env Daemon',
    topoPiEnvChip: 'PTY 지속 생존',
    topoPiEnvDesc:
      '독립 데몬이 실제 PTY와 자식 프로세스를 호스팅해 Worker 크래시와 Server 재시작을 견디며 연결을 유지합니다.',
    invariantPrefix: '멀티 프로세스 경계 불변식: ',
    invariantChordFolded: (pendingCount) =>
      `K=2 윈도우가 가득 차 PendingOps에 ${pendingCount}건의 갱신이 병합되어 있습니다. 이때 RPC call이 발생하면 Chord는 result를 보내기 전에 대기 중인 state를 먼저 강제 플러시하여 큐 적체와 UI 찢어짐을 동시에 방지합니다.`,
    invariantChordDefault:
      'Wire v5 제로 파싱 중계 + K=2 ACK 흐름 제어 윈도우: Server는 외부 origin 봉투만 재작성하며, 상태 갱신은 최대 2프레임까지 전송 중 상태를 허용하고 초과 갱신은 송신 측 PendingOps로 자동 병합합니다.',
    invariantWidgetBlocked:
      '불투명 샌드박스 불변식 검증 완료: HTML Widget iframe은 allow-same-origin을 의도적으로 생략해 origin을 예측 불가능한 null로 고정합니다. 부모 페이지의 localStorage, Cookie, DOM에 접근하려는 모든 시도는 브라우저 엔진 계층에서 즉시 SecurityError를 발생시킵니다.',
    invariantWidgetDefault:
      'HTML Widget에는 통제된 postMessage 채널 두 개만 남습니다. 플라이트 순서가 보장되는 Delta pi.state가 뷰 상태를 동기화하고, pi.send는 호스트 SessionControl을 통해 실제 사용자 신원으로 전달되어 권한 없는 호출을 원천 차단합니다.',
    invariantTerminalDowngraded:
      '권한 강등 불변식: 터미널 권한이 Use에서 Read로 내려가면 Server는 키 입력을 조용히 무시하지 않고, 즉시 CLOSE_ACCESS로 기존 attach 연결을 종료해 클라이언트가 읽기 전용 watch-only 모드로 재연결하도록 강제하며 resize 소유권을 회수합니다.',
    invariantTerminalFaultSurvived:
      '장애를 견디는 PTY 생존 불변식: 터미널은 전용 WebSocket으로 Rust pi-env 데몬에 직결되어 Chord 및 Session Worker와 완전히 분리됩니다. Worker가 SIGKILL되거나 Server가 재시작되더라도 실행 중인 PTY와 터미널 히스토리는 그대로 유지됩니다.',
    invariantTerminalDefault:
      '다중 클라이언트 터미널 협업 불변식: PTY는 독립 Rust pi-env daemon에 상주하며, 여러 탭이 동시에 attach할 때 터미널 크기(cols×rows) 소유권이 자동으로 마지막 입력자(last-typer)를 따라가 화면 흔들림을 방지합니다.',
    formatChordLog: (p) => {
      switch (p.kind) {
        case 'init':
          return 'Server가 제로 파싱 중계로 외부 origin=7 봉투를 재작성합니다. 현재 전송 중 state 윈도우 점유는 1 / 2입니다.'
        case 'wire':
          return `${p.label} 전송 (윈도우 ${p.inFlightCount}/${p.windowSize}) — Server는 Part 페이로드를 파싱하지 않고 그대로 중계합니다.`
        case 'fold':
          return `K=2 윈도우가 가득 찼습니다! ${p.label}을(를) 송신 측 PendingOps로 병합했습니다 (대기 누적 ${p.pendingCount}건). 오래된 프레임은 절대 쌓이지 않습니다.`
        case 'bypass':
          return `RPC call#${p.callId}가 우회 고속 통로를 이용했습니다: result를 보내기 전에 병합된 state(${p.flushed})를 강제 플러시하고 곧바로 result(${p.callId})를 이어 보내므로 클라이언트가 과거 상태로 깜빡이지 않습니다!`
        case 'result':
          return `RPC call#${p.callId}의 result가 K=2 상태 윈도우를 우회해 브라우저로 직행했습니다 (사전 플러시할 PendingOps 없음).`
        case 'idle':
          return '전송 중 윈도우가 이미 비어 있어 ACK가 필요 없습니다.'
        case 'ack-flush':
          return `탭이 ${p.ackedLabel}을(를) ACK하여 슬롯을 비웠습니다 → 즉시 병합 델타 state(${p.merged}) 1프레임을 전송했습니다.`
        case 'ack':
          return `탭이 ${p.ackedLabel}을(를) ACK하여 전송 중 윈도우가 ${p.inFlightCount}/${p.windowSize}로 줄었습니다.`
        case 'reset':
          return 'Chord /chord 윈도우를 초기화했습니다: origin=7 전송 중 1/2, PendingOps 비어 있음.'
      }
    },
    formatWidgetLog: (p) => {
      switch (p.kind) {
        case 'csp':
          return 'iframe에 sandbox="allow-scripts allow-modals" + referrerpolicy="no-referrer"를 적용하고(allow-same-origin 명시적 생략), HTTP Content-Security-Policy 응답 헤더와 함께 origin을 불투명한 null로 잠급니다.'
        case 'delta':
          return `postMessage로 플라이트 순서 보장 Delta pi.state (rev=${p.rev}, inFlight=${p.inFlight}) 전송 → 호스트가 커밋 순번으로 엄격하게 중복 제거해 오래된 프레임이 최신 프레임을 덮어쓰지 않습니다.`
        case 'pi-send':
          return `iframe이 pi.send("필터 프리셋 #${p.count} 적용")을 호출 → 호스트가 SessionControl로 전달해 실제 사용자 권한으로 대화에 주입하므로 세션 권한을 우회할 수 없습니다.`
        case 'blocked':
          return 'SecurityError: Failed to read "localStorage" from "Window" — 불투명 origin (null)이 부모 페이지의 Cookie, Storage, DOM을 완전히 격리했습니다!'
        case 'reset':
          return '샌드박스 상태를 초기화했습니다: sandbox="allow-scripts allow-modals" · referrerpolicy="no-referrer" · allow-same-origin 없음.'
      }
    },
  },
}
