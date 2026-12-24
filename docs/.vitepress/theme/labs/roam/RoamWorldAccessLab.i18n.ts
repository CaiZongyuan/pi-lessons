import type { SiteLocale } from '../../lib/i18n'

export type CallerId = 'owner' | 'session-editor' | 'participant' | 'session-agent'
export type ThingId = 'project-doc' | 'coding-tools' | 'machine'
export type PresetId = 'rule-c-machine' | 'private-fence' | 'device-lock' | 'elevation-lift'

export interface RoamWorldAccessLabCopy {
  readonly presets: {
    readonly groupAria: string
    readonly label: string
    readonly ruleCMachine: string
    readonly privateFence: string
    readonly deviceLock: string
    readonly elevationLift: string
  }
  readonly callers: {
    readonly label: string
    readonly aria: string
    readonly owner: string
    readonly sessionEditor: string
    readonly participant: string
    readonly sessionAgent: string
  }
  readonly things: {
    readonly label: string
    readonly aria: string
    readonly projectDoc: string
    readonly codingTools: string
    readonly machine: string
  }
  readonly switches: {
    readonly privateAria: string
    readonly privatePrefix: string
    readonly privateSuffix: string
    readonly quietAria: string
    readonly quietPrefix: string
    readonly quietSuffix: string
    readonly alterAria: string
    readonly alterLabel: string
    readonly lockAria: string
    readonly lockPrefix: string
    readonly lockSuffix: string
    readonly elevationAria: string
    readonly elevationPrefix: string
    readonly elevationSuffix: string
  }
  readonly thingKindLabels: {
    readonly projectDoc: string
    readonly codingTools: string
    readonly machine: string
  }
  readonly hereUncappedTick: string
  readonly hiddenReasons: {
    readonly quietPlace: string
    readonly projectDisabledGlobal: string
    readonly projectDisabledAdditive: string
  }
  readonly wires: {
    readonly globalToProject: {
      readonly startsAtProject: string
      readonly punchedThrough: string
      readonly blocked: (quiet: boolean) => string
      readonly overridden: string
      readonly normal: string
    }
    readonly projectToSession: {
      readonly upstreamBlocked: string
      readonly privateBlocked: string
      readonly autoPrivateAdmin: string
      readonly adminThroughPrivate: string
      readonly sessionAgentInside: string
      readonly normal: string
    }
  }
  readonly cascadeAria: string
  readonly cascadeTitle: string
  readonly nodes: {
    readonly thingHome: string
    readonly rootWorkspace: string
    readonly globalLockedDesc: string
    readonly globalDefaultDesc: string
    readonly projectBlockedChip: string
    readonly projectOverrideChip: string
    readonly projectQuietChip: string
    readonly projectPassChip: string
    readonly projectParticipantDesc: string
    readonly projectEditorDesc: string
    readonly projectDefaultDesc: string
    readonly sessionPrivateChip: string
    readonly sessionNormalChip: string
    readonly sessionAutoPrivateDesc: string
    readonly sessionAgentDesc: string
    readonly sessionDefaultDesc: string
  }
  readonly answerTitle: string
  readonly emptyTicks: string
  readonly oracle: {
    readonly title: string
    readonly activeChip: string
    readonly standbyChip: string
    readonly copyPrefix: string
    readonly missingStrong: string
    readonly mid1: string
    readonly hiddenStrong: string
    readonly mid2: string
    readonly unauthStrong: string
    readonly mid3: string
    readonly copySuffix: string
    readonly rowMissing: string
    readonly rowHidden: string
    readonly rowUnauthorized: string
    readonly foot: string
  }
  readonly invariantPrefix: string
  readonly invariants: {
    readonly blockedByPrivate: string
    readonly blockedAtProject: (reason: string) => string
    readonly punchedThroughByLock: string
    readonly hereUncapped: string
    readonly autoMarkedPrivate: string
    readonly elevated: string
    readonly overriddenAtProject: string
    readonly sessionAgent: string
    readonly ruleCCapped: string
    readonly participant: string
    readonly owner: string
  }
}

export const ROAM_WORLD_ACCESS_LAB_COPY: Record<SiteLocale, RoamWorldAccessLabCopy> = {
  en: {
    presets: {
      groupAria: 'Typical access and inheritance scenario presets',
      label: 'Quick presets',
      ruleCMachine: 'Rule (c) vs here: true',
      privateFence: 'Private fence blocks visitor',
      deviceLock: 'Device Lock pierces Quiet Place',
      elevationLift: 'Elevation lifts Rule (c) cap',
    },
    callers: {
      label: 'Caller identity',
      aria: 'Select caller identity perspective',
      owner: 'Owner (Owner / Admin)',
      sessionEditor: 'Project Editor (Human Editor)',
      participant: 'Project Visitor (Participant)',
      sessionAgent: 'Session Agent (agents · Editor)',
    },
    things: {
      label: 'Target Thing',
      aria: 'Select target Thing type',
      projectDoc: 'Project Spec Doc (Additive · Read/Edit)',
      codingTools: 'Coding Toolset (override: true · Use/Edit)',
      machine: 'Local Machine (Machine · here: true Use)',
    },
    switches: {
      privateAria: 'Mark Session as Private',
      privatePrefix: 'Mark Session private (',
      privateSuffix: ')',
      quietAria: 'Disable Project inheritance as a Quiet Place',
      quietPrefix: 'Disable Project inheritance (',
      quietSuffix: ')',
      alterAria: 'Hide or override this Thing at Project',
      alterLabel: 'Hide or override Thing at Project',
      lockAria: 'Enable Device Policy lock: true',
      lockPrefix: 'Device Policy lock (',
      lockSuffix: ')',
      elevationAria: 'Grant temporary Elevation Admin',
      elevationPrefix: 'Grant temporary elevation (',
      elevationSuffix: ')',
    },
    thingKindLabels: {
      projectDoc: 'Additive · Home: Project (Read / Edit)',
      codingTools: 'override: true · Home: Global (Use / Edit)',
      machine: 'Machine · Home: Global (Read / Use[people, atLeast:editor, here:true] / Work[agents])',
    },
    hereUncappedTick: 'Use (here: true · evaluated via uncapped through.role=editor)',
    hiddenReasons: {
      quietPlace: 'Project enables Quiet Place (showsThings = false), blocking inheritance from Global',
      projectDisabledGlobal: 'Project explicitly hid or disabled this Global Thing',
      projectDisabledAdditive: 'Project hid or disabled this Additive document',
    },
    wires: {
      globalToProject: {
        startsAtProject: 'This Thing originates at Project (bypasses Global link)',
        punchedThrough: 'Device Policy lock: true forces through Quiet Place / override hide',
        blocked: (quiet) =>
          `Blocked at Project boundary (${quiet ? 'showsThings = false' : 'disabled at Project'})`,
        overridden: 'override: true replaced at Project with webshop custom version',
        normal: 'Global → Project normal inheritance',
      },
      projectToSession: {
        upstreamBlocked: 'Blocked upstream; invisible on Session side (returns opaque denied)',
        privateBlocked: 'Session Private fence blocks inherited external human roles',
        autoPrivateAdmin:
          'Agent received Elevation Admin upstream; closeOutside() automatically attaches Private fence to Session',
        adminThroughPrivate: 'Admin role passes through Session Private fence',
        sessionAgentInside: 'Session-owned Agent lives inside the fence and is not blocked by Private',
        normal: 'Project → Session normal delivery',
      },
    },
    cascadeAria: 'Three-tier workspace inheritance chain',
    cascadeTitle: '3-TIER WORKSPACE INHERITANCE CHAIN (ACCESSHERE · GLOBAL → PROJECT → SESSION)',
    nodes: {
      thingHome: 'Thing home',
      rootWorkspace: 'Root space',
      globalLockedDesc: 'Device Policy issues mandatory lock: true policy lock',
      globalDefaultDesc: 'Default seed Things and Global Admin owner scope',
      projectBlockedChip: 'Blocked',
      projectOverrideChip: 'override replaced',
      projectQuietChip: 'Quiet Place',
      projectPassChip: 'Pass-through',
      projectParticipantDesc: 'Participant visitor role attaches at this workspace',
      projectEditorDesc: 'Human Editor role attaches at this workspace (no Global role)',
      projectDefaultDesc: 'Project members and local specification document scope',
      sessionPrivateChip: 'Private fence',
      sessionNormalChip: 'Normal inheritance',
      sessionAutoPrivateDesc:
        'Because the Session Agent received Elevation Admin upstream, closeOutside() automatically raised the Private fence',
      sessionAgentDesc: 'Session-owned Agent (Editor) executes inside this boundary',
      sessionDefaultDesc: 'Final accessHere adjudication point',
    },
    answerTitle: 'ACCESSHERE LIVE EVALUATION (ANSWER)',
    emptyTicks: 'None (empty set)',
    oracle: {
      title: 'ZERO EXISTENCE ORACLE',
      activeChip: 'Uniform denied active',
      standbyChip: 'Activates on denial',
      copyPrefix: 'Whether the target Thing is ',
      missingStrong: 'missing (does not exist)',
      mid1: ', ',
      hiddenStrong: 'hidden by a Quiet Place or override at Project',
      mid2: ', or the caller is ',
      unauthStrong: 'unauthorized behind a Private fence',
      mid3: ', Pi Roam always returns the exact same ',
      copySuffix: ' error code with an empty payload.',
      rowMissing: 'missing (unknown ID)',
      rowHidden: 'hidden (Quiet Place / hidden)',
      rowUnauthorized: 'unauthorized (Private fence)',
      foot: 'As a result, unauthorized visitors or malicious extensions cannot probe error differences to infer the existence of private workspaces or hidden plugins.',
    },
    invariantPrefix: 'Access & inheritance verdict: ',
    invariants: {
      blockedByPrivate:
        'Private fence invariant: once a Session is marked Private, inherited human roles from above (Editor / Participant) are stopped at the boundary (only Admin and the session-owned Agent remain visible); moreover, accessHere returns the exact same denied for missing, hidden, and unauthorized cases, eliminating existence side channels (Zero Existence Oracle).',
      blockedAtProject: (reason) =>
        `Inheritance-block invariant: ${reason}. Without Device Policy lock: true, descendant workspaces cannot see this Thing and the API returns only an indistinguishable opaque denied (Zero Existence Oracle).`,
      punchedThroughByLock:
        'Device Policy lock invariant (lock: true): Things locked by Device Policy pierce Quiet Place (showsThings = false), Project hiding, and override: true replacements, guaranteeing that global security and compliance tools can never be silently stripped from any session.',
      hereUncapped:
        'Rule (c) vs here: true fine-grained grant: when a human Session/Project Editor opens a Machine inherited from Global, Rule (c) caps the Thing role itself to participant (preventing Edit), yet Machine.use declares atLeast: editor, here: true, so Use is granted using the uncapped through.role = editor at the current workspace. Switch to Participant to verify that failing atLeast: editor leaves only Read.',
      autoMarkedPrivate:
        'Agent elevation auto-containment invariant (elevations.ts closeOutside): granting Elevation Admin to a session-owned Agent on an ancestor workspace above its Session (Project / Global) automatically marks that Session Private so external non-Admin collaborators cannot hijack the elevated Agent via a shared session; human elevations do not trigger auto-Private.',
      elevated:
        'Temporary elevation invariant (Elevation Admin): elevation immediately lifts the Rule (c) cap and opens txCheckWrite; the Session is automatically marked Private only when the elevated party is a session agent scoped above its Session.',
      overriddenAtProject:
        'Additive vs override: true: the coding toolset declares override: true, allowing Project (webshop) to replace the Global definition with a project-specific version; Additive Things instead stack alongside ancestor entries without mutating them in place.',
      sessionAgent:
        'The session-owned Agent (audience: agents · Session Editor) runs inside the Session boundary and is never blocked by Private; when accessing ancestor Things it is likewise capped by Rule (c) to participant (txCheckWrite denies upstream writes), and executes commands on Machine via the Work tick scoped to for: "agents".',
      ruleCCapped:
        'Rule (c) cap active: when a descendant workspace Editor accesses a regular ancestor Thing, its effective role is capped at participant (Read/Use only, txCheckWrite: denied), preventing mutations to upstream definitions. Switch to Machine to see how here: true grants Use from the uncapped through.role.',
      participant:
        'The Participant role is already below editor at the current workspace: it can neither write upstream Things nor obtain Machine Use (which requires atLeast: editor, here: true), so on Machine it receives read-only Read.',
      owner:
        'Owner (Owner / Admin) inherits top privilege across the entire tree: Admin passes through the Session Private fence and can read, use, and write every visible Thing (txCheckWrite: allow).',
    },
  },
  'zh-CN': {
    presets: {
      groupAria: '权限与继承典型场景预设',
      label: '快速体验',
      ruleCMachine: 'Rule (c) vs here: true',
      privateFence: 'Private 围栏阻断访客',
      deviceLock: 'Device Lock 穿透安静区',
      elevationLift: '临时提权解除上限',
    },
    callers: {
      label: '调用者身份',
      aria: '选择调用者身份视角',
      owner: '所有者 (Owner / Admin)',
      sessionEditor: '项目编辑者 (Human Editor)',
      participant: '项目访客 (Participant)',
      sessionAgent: '会话自有 Agent (agents · Editor)',
    },
    things: {
      label: '目标 Thing',
      aria: '选择目标 Thing 类型',
      projectDoc: '项目规范文档 (Additive · Read/Edit)',
      codingTools: '编码工具集 (override: true · Use/Edit)',
      machine: '本机执行环境 (Machine · here: true Use)',
    },
    switches: {
      privateAria: '将 Session 设为私有 Private',
      privatePrefix: 'Session 设为私有 (',
      privateSuffix: ')',
      quietAria: '关闭 Project 继承设为 Quiet Place',
      quietPrefix: 'Project 关闭继承 (',
      quietSuffix: ')',
      alterAria: '在 Project 禁用或覆盖该 Thing',
      alterLabel: 'Project 禁用或覆盖该 Thing',
      lockAria: '启用设备策略锁定 Device Policy lock: true',
      lockPrefix: '设备策略锁定 (',
      lockSuffix: ')',
      elevationAria: '授予临时提权 Elevation Admin',
      elevationPrefix: '授予临时提权 (',
      elevationSuffix: ')',
    },
    thingKindLabels: {
      projectDoc: 'Additive · Home: Project (Read / Edit)',
      codingTools: 'override: true · Home: Global (Use / Edit)',
      machine: 'Machine · Home: Global (Read / Use[people, atLeast:editor, here:true] / Work[agents])',
    },
    hereUncappedTick: 'Use (here: true · 按未封顶 through.role=editor 计算)',
    hiddenReasons: {
      quietPlace: 'Project 开启 Quiet Place (showsThings = false)，阻断来自 Global 的继承',
      projectDisabledGlobal: 'Project 显式隐藏/禁用了该 Global Thing',
      projectDisabledAdditive: 'Project 隐藏/停用了该 Additive 文档',
    },
    wires: {
      globalToProject: {
        startsAtProject: '本 Thing 始于 Project（不经过 Global 链路）',
        punchedThrough: 'Device Policy lock: true 强制穿透 Quiet Place / 覆盖禁用',
        blocked: (quiet) =>
          `在 Project 边界阻断（${quiet ? 'showsThings = false' : 'Project 禁用'}）`,
        overridden: 'override: true 在 Project 替换为 webshop 定制版',
        normal: 'Global → Project 正常继承',
      },
      projectToSession: {
        upstreamBlocked: '上游已阻断，Session 侧不可见（返回 opaque denied）',
        privateBlocked: 'Session Private 围栏拦截自上而下继承的外部人类角色',
        autoPrivateAdmin:
          'Agent 在上游获 Elevation Admin，closeOutside() 自动为 Session 挂上 Private 围栏',
        adminThroughPrivate: 'Admin 角色穿透 Session Private 围栏',
        sessionAgentInside: 'Session 自有 Agent 位于围栏内部，不受 Private 拦截',
        normal: 'Project → Session 正常到达',
      },
    },
    cascadeAria: '三级工作区继承链路',
    cascadeTitle: '三级工作区继承链路（ACCESSHERE · GLOBAL → PROJECT → SESSION）',
    nodes: {
      thingHome: 'Thing 宿主',
      rootWorkspace: '根空间',
      globalLockedDesc: 'Device Policy 签发 lock: true 强制策略锁',
      globalDefaultDesc: '默认种子 Thing 与全局 Admin 所有者作用域',
      projectBlockedChip: '已阻断',
      projectOverrideChip: 'override 覆盖',
      projectQuietChip: 'Quiet Place',
      projectPassChip: '透传',
      projectParticipantDesc: 'Participant 访客角色在此工作区挂接',
      projectEditorDesc: '人类 Editor 角色在此工作区挂接（无 Global 角色）',
      projectDefaultDesc: '项目成员与本地规范文档作用域',
      sessionPrivateChip: 'Private 围栏',
      sessionNormalChip: '常规继承',
      sessionAutoPrivateDesc:
        '因 Session Agent 在上游获 Elevation Admin，closeOutside() 自动挂起 Private 围栏',
      sessionAgentDesc: '会话自有 Agent (Editor) 运行于此边界内部',
      sessionDefaultDesc: 'accessHere 最终裁决点',
    },
    answerTitle: 'ACCESSHERE 实时计算结果 (ANSWER)',
    emptyTicks: '无（空集合）',
    oracle: {
      title: 'ZERO EXISTENCE ORACLE（零存在性预言机）',
      activeChip: '当前触发统一 denied',
      standbyChip: '拒访时激活保护',
      copyPrefix: '无论目标 Thing 是',
      missingStrong: '根本不存在（missing）',
      mid1: '、在 Project 被',
      hiddenStrong: '安静区或覆盖隐藏（hidden）',
      mid2: '，还是调用者被 ',
      unauthStrong: 'Private 围栏拒之门外（unauthorized）',
      mid3: '，Pi Roam 对外只返回完全一致的 ',
      copySuffix: ' 错误码与空载荷。',
      rowMissing: 'missing (ID 不存在)',
      rowHidden: 'hidden (Quiet Place / 隐藏)',
      rowUnauthorized: 'unauthorized (Private 拦截)',
      foot: '因此无权访客或恶意扩展无法通过探测错误差异来反推私有工作区或隐藏插件的存在。',
    },
    invariantPrefix: '权限继承裁决：',
    invariants: {
      blockedByPrivate:
        'Private 围栏不变量：将 Session 设为私有后，上方继承的人类角色（Editor / Participant）在入口被截停（仅 Admin 与会话自有 Agent 可见）；且 accessHere 对“不存在 / 已隐藏 / 无权限”一律返回完全一致的 denied，杜绝存在性侧信道（Zero Existence Oracle）。',
      blockedAtProject: (reason) =>
        `继承阻断不变量：${reason}。未配置 Device Policy lock: true 时，下层无法看见该 Thing，API 只返回不可区分的 opaque denied（Zero Existence Oracle）。`,
      punchedThroughByLock:
        '设备策略锁不变量（lock: true）：Device Policy 锁定的 Thing 会强行穿透 Quiet Place (showsThings = false)、Project 隐藏及 override: true 覆盖，确保全局安全与合规工具在任何会话都不可被静默摘除。',
      hereUncapped:
        'Rule (c) 与 here: true 精细授权：人类会话/项目 Editor 打开来自 Global 的 Machine 时，Thing 本体角色受 Rule (c) 封顶为 participant（无法 Edit），但 Machine.use 声明了 atLeast: editor, here: true，因此按当前工作区未封顶的 through.role = editor 授予 Use；对比切换为 Participant 时则因未达 atLeast: editor 而只得 Read。',
      autoMarkedPrivate:
        'Agent 提权自动封闭不变量（elevations.ts closeOutside）：为会话自有 Agent 在其 Session 之上的工作区（Project / Global）授予 Elevation Admin 后，系统自动将该 Session 标为 Private，防止外部非 Admin 借由共享会话间接驱动高权 Agent；人类提权不会触发自动 Private。',
      elevated:
        '临时提权不变量（Elevation Admin）：提权瞬间解除 Rule (c) 上限并放开 txCheckWrite 写入；仅当被提权方为 session agent 且作用域在 Session 之上时才自动将 Session 设为 Private。',
      overriddenAtProject:
        'Additive vs override: true：编码工具集声明了 override: true，因此 Project (webshop) 可用项目定制版本覆盖 Global 定义；若为 Additive 类型，则同级叠加而不可原地篡改。',
      sessionAgent:
        '会话自有 Agent（audience: agents · Session Editor）位于 Session 边界内不受 Private 阻断；打开上游 Thing 时同样受 Rule (c) 封顶至 participant（txCheckWrite 拒绝写上游 Thing），并在 Machine 上通过 for: "agents" 的 Work tick 运行命令。',
      ruleCCapped:
        'Rule (c) 封顶生效：子工作区的 Editor 打开祖先工作区的普通 Thing 时，有效角色被封顶为 participant（仅 Read/Use，txCheckWrite: denied），无法修改上游定义；切换到 Machine 可观察 here: true 如何按未封顶 through.role 授予 Use。',
      participant:
        'Participant 角色在当前工作区本身就低于 editor：它既无权写上游 Thing，也无法拿到 Machine 的 Use（要求 atLeast: editor, here: true），因此在 Machine 上仅获只读 Read。',
      owner:
        '所有者（Owner / Admin）继承全树最高权限：Admin 不受 Session Private 围栏拦截，可读取、使用并写入所有可见 Thing（txCheckWrite: allow）。',
    },
  },
  ja: {
    presets: {
      groupAria: '権限と継承の典型シナリオプリセット',
      label: 'クイック体験',
      ruleCMachine: 'Rule (c) vs here: true',
      privateFence: 'Private フェンスで訪問者を遮断',
      deviceLock: 'Device Lock で Quiet Place を貫通',
      elevationLift: '一時昇格で上限を解除',
    },
    callers: {
      label: '呼び出し元アイデンティティ',
      aria: '呼び出し元のロール視点を選択',
      owner: '所有者 (Owner / Admin)',
      sessionEditor: 'プロジェクト編集者 (Human Editor)',
      participant: 'プロジェクト訪問者 (Participant)',
      sessionAgent: 'セッション固有 Agent (agents · Editor)',
    },
    things: {
      label: '対象の Thing',
      aria: '対象 Thing の種類を選択',
      projectDoc: 'プロジェクト仕様書 (Additive · Read/Edit)',
      codingTools: 'コーディングツール群 (override: true · Use/Edit)',
      machine: 'ローカル実行マシン (Machine · here: true Use)',
    },
    switches: {
      privateAria: 'Session を Private に設定',
      privatePrefix: 'Session を非公開に設定 (',
      privateSuffix: ')',
      quietAria: 'Project の継承をオフにして Quiet Place に設定',
      quietPrefix: 'Project の継承をオフ (',
      quietSuffix: ')',
      alterAria: 'Project でこの Thing を非表示または上書き',
      alterLabel: 'Project でこの Thing を非表示 / 上書き',
      lockAria: 'Device Policy lock: true を有効化',
      lockPrefix: 'Device Policy ロック (',
      lockSuffix: ')',
      elevationAria: '一時昇格 Elevation Admin を付与',
      elevationPrefix: '一時昇格を付与 (',
      elevationSuffix: ')',
    },
    thingKindLabels: {
      projectDoc: 'Additive · Home: Project (Read / Edit)',
      codingTools: 'override: true · Home: Global (Use / Edit)',
      machine: 'Machine · Home: Global (Read / Use[people, atLeast:editor, here:true] / Work[agents])',
    },
    hereUncappedTick: 'Use (here: true · キャップ前の through.role=editor で評価)',
    hiddenReasons: {
      quietPlace: 'Project が Quiet Place (showsThings = false) を有効化しており、Global からの継承を遮断しています',
      projectDisabledGlobal: 'Project がこの Global Thing を明示的に非表示または無効化しています',
      projectDisabledAdditive: 'Project がこの Additive ドキュメントを非表示または停止しています',
    },
    wires: {
      globalToProject: {
        startsAtProject: 'この Thing は Project 起点（Global 経路を通らない）',
        punchedThrough: 'Device Policy lock: true が Quiet Place / 上書き無効化を強制貫通',
        blocked: (quiet) =>
          `Project 境界で遮断（${quiet ? 'showsThings = false' : 'Project で無効化'}）`,
        overridden: 'override: true により Project で webshop カスタム版へ置換',
        normal: 'Global → Project 正常継承',
      },
      projectToSession: {
        upstreamBlocked: '上流で遮断済み、Session 側からは不可視（opaque denied を返却）',
        privateBlocked: 'Session Private フェンスが上から継承された外部の人間ロールを遮断',
        autoPrivateAdmin:
          'Agent が上流で Elevation Admin を取得したため、closeOutside() が Session に Private フェンスを自動付与',
        adminThroughPrivate: 'Admin ロールは Session Private フェンスを貫通',
        sessionAgentInside: 'Session 固有 Agent はフェンス内部に位置するため Private で遮断されない',
        normal: 'Project → Session 正常到達',
      },
    },
    cascadeAria: '3 階層ワークスペース継承チェーン',
    cascadeTitle: '3 階層ワークスペース継承チェーン（ACCESSHERE · GLOBAL → PROJECT → SESSION）',
    nodes: {
      thingHome: 'Thing ホスト',
      rootWorkspace: 'ルート空間',
      globalLockedDesc: 'Device Policy が強制ポリシーロック lock: true を発行',
      globalDefaultDesc: '既定シード Thing とグローバル Admin 所有者のスコープ',
      projectBlockedChip: '遮断済み',
      projectOverrideChip: 'override 上書き',
      projectQuietChip: 'Quiet Place',
      projectPassChip: '透過',
      projectParticipantDesc: 'Participant 訪問者ロールはこのワークスペースに付与',
      projectEditorDesc: '人間 Editor ロールはこのワークスペースに付与（Global ロールなし）',
      projectDefaultDesc: 'プロジェクトメンバーとローカル仕様書のスコープ',
      sessionPrivateChip: 'Private フェンス',
      sessionNormalChip: '通常継承',
      sessionAutoPrivateDesc:
        'Session Agent が上流で Elevation Admin を取得したため、closeOutside() が自動的に Private フェンスを展開',
      sessionAgentDesc: 'セッション固有 Agent (Editor) はこの境界内部で実行',
      sessionDefaultDesc: 'accessHere の最終判定ポイント',
    },
    answerTitle: 'ACCESSHERE リアルタイム評価結果 (ANSWER)',
    emptyTicks: 'なし（空集合）',
    oracle: {
      title: 'ZERO EXISTENCE ORACLE（ゼロ存在オラクル）',
      activeChip: '統一 denied が発火中',
      standbyChip: '拒否時に保護が作動',
      copyPrefix: '対象の Thing が',
      missingStrong: 'そもそも存在しない（missing）',
      mid1: '場合でも、Project で',
      hiddenStrong: 'Quiet Place や上書きにより非表示（hidden）',
      mid2: 'になっている場合でも、呼び出し元が ',
      unauthStrong: 'Private フェンスで遮断（unauthorized）',
      mid3: 'された場合でも、Pi Roam は外部へ完全に同一の ',
      copySuffix: ' エラーコードと空ペイロードのみを返します。',
      rowMissing: 'missing (ID 不在)',
      rowHidden: 'hidden (Quiet Place / 非表示)',
      rowUnauthorized: 'unauthorized (Private 遮断)',
      foot: 'これにより、権限のない訪問者や悪意ある拡張がエラーの違いを探ってプライベートワークスペースや非表示プラグインの存在を推測することを防ぎます。',
    },
    invariantPrefix: '権限継承の判定：',
    invariants: {
      blockedByPrivate:
        'Private フェンス不変条件：Session を非公開にすると、上位から継承された人間ロール（Editor / Participant）は入口で遮断され、Admin とセッション固有 Agent のみが可視のまま残ります。さらに accessHere は「不在・非表示・権限不足」のいずれにも完全に同一の denied を返し、存在推測のサイドチャネルを断ちます（Zero Existence Oracle）。',
      blockedAtProject: (reason) =>
        `継承遮断不変条件：${reason}。Device Policy lock: true が設定されていない場合、下位階層からはこの Thing が見えず、API は判別不能な opaque denied のみを返します（Zero Existence Oracle）。`,
      punchedThroughByLock:
        'Device Policy ロック不変条件（lock: true）：Device Policy でロックされた Thing は Quiet Place (showsThings = false)・Project 非表示・override: true による上書きを強制貫通し、グローバルなセキュリティおよびコンプライアンス用ツールがいかなるセッションからも黙って除外されないことを保証します。',
      hereUncapped:
        'Rule (c) と here: true の精密認可：人間のセッション／プロジェクト Editor が Global 由来の Machine を開くと、Thing 本体のロールは Rule (c) により participant へキャップされ Edit できませんが、Machine.use が atLeast: editor, here: true を宣言しているため、現在ワークスペースのキャップ前 through.role = editor に基づき Use が付与されます。Participant へ切り替えると atLeast: editor を満たさず Read のみになることを比較できます。',
      autoMarkedPrivate:
        'Agent 昇格の自動閉鎖不変条件（elevations.ts closeOutside）：セッション固有 Agent に対して自 Session より上位のワークスペース（Project / Global）で Elevation Admin を付与すると、システムは自動的にその Session を Private 化し、外部の非 Admin ユーザーが共有セッション経由で高権限 Agent を間接操作するのを防ぎます。人間の昇格では自動 Private 化は発動しません。',
      elevated:
        '一時昇格不変条件（Elevation Admin）：昇格の瞬間に Rule (c) の上限が解除され txCheckWrite の書き込みが開放されます。Session の自動 Private 化は、昇格対象が session agent かつスコープが自 Session より上位である場合にのみ発動します。',
      overriddenAtProject:
        'Additive と override: true の違い：コーディングツール群は override: true を宣言しているため、Project (webshop) がプロジェクト専用版で Global 定義を上書きできます。一方 Additive 型は同階層で積み重なるだけで、元定義をその場で書き換えることはできません。',
      sessionAgent:
        'セッション固有 Agent（audience: agents · Session Editor）は Session 境界内部にあるため Private で遮断されません。上流 Thing へアクセスする際は同じく Rule (c) で participant にキャップされ（txCheckWrite は上流 Thing への書き込みを拒否）、Machine 上では for: "agents" の Work tick を通じてコマンドを実行します。',
      ruleCCapped:
        'Rule (c) キャップ適用中：下位ワークスペースの Editor が祖先ワークスペースの通常 Thing を開くと、有効ロールは participant にキャップされ（Read/Use のみ、txCheckWrite: denied）、上流定義を変更できません。Machine へ切り替えると、here: true がキャップ前の through.role から Use を付与する挙動を確認できます。',
      participant:
        'Participant ロールは現在ワークスペース自体で editor 未満のため、上流 Thing への書き込み権限がなく、Machine の Use（atLeast: editor, here: true が必要）も得られないため、Machine 上では読み取り専用の Read のみ付与されます。',
      owner:
        '所有者（Owner / Admin）はツリー全体で最高権限を継承します。Admin は Session Private フェンスに遮断されず、可視なすべての Thing の読み取り・利用・書き込みが可能です（txCheckWrite: allow）。',
    },
  },
  ko: {
    presets: {
      groupAria: '권한 및 상속 대표 시나리오 프리셋',
      label: '빠른 체험',
      ruleCMachine: 'Rule (c) vs here: true',
      privateFence: 'Private 울타리로 방문자 차단',
      deviceLock: 'Device Lock으로 Quiet Place 관통',
      elevationLift: '임시 권한 상승으로 상한 해제',
    },
    callers: {
      label: '호출자 신원',
      aria: '호출자 신원 관점 선택',
      owner: '소유자 (Owner / Admin)',
      sessionEditor: '프로젝트 편집자 (Human Editor)',
      participant: '프로젝트 방문자 (Participant)',
      sessionAgent: '세션 고유 Agent (agents · Editor)',
    },
    things: {
      label: '대상 Thing',
      aria: '대상 Thing 유형 선택',
      projectDoc: '프로젝트 명세 문서 (Additive · Read/Edit)',
      codingTools: '코딩 도구 모음 (override: true · Use/Edit)',
      machine: '로컬 실행 머신 (Machine · here: true Use)',
    },
    switches: {
      privateAria: 'Session을 Private로 설정',
      privatePrefix: 'Session을 비공개로 설정 (',
      privateSuffix: ')',
      quietAria: 'Project 상속을 꺼서 Quiet Place로 설정',
      quietPrefix: 'Project 상속 끄기 (',
      quietSuffix: ')',
      alterAria: 'Project에서 이 Thing 숨기기 또는 덮어쓰기',
      alterLabel: 'Project에서 이 Thing 숨김 또는 덮어쓰기',
      lockAria: 'Device Policy lock: true 활성화',
      lockPrefix: 'Device Policy 잠금 (',
      lockSuffix: ')',
      elevationAria: '임시 Elevation Admin 부여',
      elevationPrefix: '임시 권한 상승 부여 (',
      elevationSuffix: ')',
    },
    thingKindLabels: {
      projectDoc: 'Additive · Home: Project (Read / Edit)',
      codingTools: 'override: true · Home: Global (Use / Edit)',
      machine: 'Machine · Home: Global (Read / Use[people, atLeast:editor, here:true] / Work[agents])',
    },
    hereUncappedTick: 'Use (here: true · 상한 미적용 through.role=editor 기준 계산)',
    hiddenReasons: {
      quietPlace: 'Project에서 Quiet Place (showsThings = false)를 활성화하여 Global로부터의 상속을 차단했습니다',
      projectDisabledGlobal: 'Project가 이 Global Thing을 명시적으로 숨기거나 비활성화했습니다',
      projectDisabledAdditive: 'Project가 이 Additive 문서를 숨기거나 비활성화했습니다',
    },
    wires: {
      globalToProject: {
        startsAtProject: '이 Thing은 Project에서 시작됨 (Global 경로를 거치지 않음)',
        punchedThrough: 'Device Policy lock: true가 Quiet Place / 덮어쓰기 차단을 강제 관통',
        blocked: (quiet) =>
          `Project 경계에서 차단 (${quiet ? 'showsThings = false' : 'Project 비활성화'})`,
        overridden: 'override: true로 Project에서 webshop 맞춤 버전으로 교체됨',
        normal: 'Global → Project 정상 상속',
      },
      projectToSession: {
        upstreamBlocked: '상위에서 이미 차단되어 Session 측에 보이지 않음 (opaque denied 반환)',
        privateBlocked: 'Session Private 울타리가 위에서 상속된 외부 사람 역할을 차단',
        autoPrivateAdmin:
          'Agent가 상위에서 Elevation Admin을 획득해 closeOutside()가 Session에 Private 울타리를 자동 부착',
        adminThroughPrivate: 'Admin 역할은 Session Private 울타리를 통과',
        sessionAgentInside: 'Session 고유 Agent는 울타리 내부에 있어 Private 차단을 받지 않음',
        normal: 'Project → Session 정상 도달',
      },
    },
    cascadeAria: '3단계 워크스페이스 상속 체인',
    cascadeTitle: '3단계 워크스페이스 상속 체인 (ACCESSHERE · GLOBAL → PROJECT → SESSION)',
    nodes: {
      thingHome: 'Thing 원본',
      rootWorkspace: '루트 공간',
      globalLockedDesc: 'Device Policy가 lock: true 강제 정책 잠금을 발급',
      globalDefaultDesc: '기본 시드 Thing과 전역 Admin 소유자 범위',
      projectBlockedChip: '차단됨',
      projectOverrideChip: 'override 덮어쓰기',
      projectQuietChip: 'Quiet Place',
      projectPassChip: '통과',
      projectParticipantDesc: 'Participant 방문자 역할이 이 워크스페이스에 부여됨',
      projectEditorDesc: '사람 Editor 역할이 이 워크스페이스에 부여됨 (Global 역할 없음)',
      projectDefaultDesc: '프로젝트 구성원과 로컬 명세 문서 범위',
      sessionPrivateChip: 'Private 울타리',
      sessionNormalChip: '일반 상속',
      sessionAutoPrivateDesc:
        'Session Agent가 상위에서 Elevation Admin을 획득해 closeOutside()가 Private 울타리를 자동 활성화',
      sessionAgentDesc: '세션 고유 Agent (Editor)가 이 경계 내부에서 실행됨',
      sessionDefaultDesc: 'accessHere 최종 판정 지점',
    },
    answerTitle: 'ACCESSHERE 실시간 평가 결과 (ANSWER)',
    emptyTicks: '없음 (빈 집합)',
    oracle: {
      title: 'ZERO EXISTENCE ORACLE (제로 존재 오라클)',
      activeChip: '동일 denied 발동 중',
      standbyChip: '거부 시 보호 활성화',
      copyPrefix: '대상 Thing이 ',
      missingStrong: '아예 존재하지 않거나(missing)',
      mid1: ', Project에서 ',
      hiddenStrong: 'Quiet Place 또는 덮어쓰기로 숨겨졌거나(hidden)',
      mid2: ', 호출자가 ',
      unauthStrong: 'Private 울타리에 의해 차단되었더라도(unauthorized)',
      mid3: ', Pi Roam은 외부에 완전히 동일한 ',
      copySuffix: ' 오류 코드와 빈 페이로드만 반환합니다.',
      rowMissing: 'missing (존재하지 않는 ID)',
      rowHidden: 'hidden (Quiet Place / 숨김)',
      rowUnauthorized: 'unauthorized (Private 차단)',
      foot: '따라서 권한 없는 방문자나 악성 확장이 오류 차이를 탐색해 비공개 워크스페이스나 숨겨진 플러그인의 존재를 추론할 수 없습니다.',
    },
    invariantPrefix: '권한 상속 판정: ',
    invariants: {
      blockedByPrivate:
        'Private 울타리 불변식: Session을 비공개로 설정하면 상위에서 상속된 사람 역할(Editor / Participant)은 입구에서 차단되고 Admin과 세션 고유 Agent만 접근할 수 있습니다. 또한 accessHere는 미존재·숨김·권한 부족 모두에 완전히 동일한 denied를 반환해 존재 여부 사이드 채널을 차단합니다 (Zero Existence Oracle).',
      blockedAtProject: (reason) =>
        `상속 차단 불변식: ${reason}. Device Policy lock: true가 설정되어 있지 않으면 하위 계층에서는 이 Thing을 볼 수 없으며 API는 구분 불가능한 opaque denied만 반환합니다 (Zero Existence Oracle).`,
      punchedThroughByLock:
        'Device Policy 잠금 불변식 (lock: true): Device Policy로 잠긴 Thing은 Quiet Place (showsThings = false), Project 숨김, override: true 덮어쓰기를 강제 관통하여 전역 보안 및 규정 준수 도구가 어떤 세션에서도 몰래 제거되지 않도록 보장합니다.',
      hereUncapped:
        'Rule (c)와 here: true 정밀 인가: 사람의 세션/프로젝트 Editor가 Global에서 내려온 Machine을 열면 Thing 자체 역할은 Rule (c)에 의해 participant로 제한되어 Edit가 불가능하지만, Machine.use가 atLeast: editor, here: true를 선언했으므로 현재 워크스페이스의 상한 미적용 through.role = editor를 기준으로 Use가 부여됩니다. Participant로 전환하면 atLeast: editor를 충족하지 못해 Read만 받는 차이를 확인할 수 있습니다.',
      autoMarkedPrivate:
        'Agent 권한 상승 자동 봉쇄 불변식 (elevations.ts closeOutside): 세션 고유 Agent에게 자신의 Session보다 상위 워크스페이스(Project / Global)의 Elevation Admin을 부여하면 시스템이 자동으로 해당 Session을 Private로 전환해 외부 비-Admin 사용자가 공유 세션을 통해 고권한 Agent를 간접 조종하는 것을 방지합니다. 사람의 권한 상승에는 자동 Private 전환이 발동하지 않습니다.',
      elevated:
        '임시 권한 상승 불변식 (Elevation Admin): 권한이 상승되는 즉시 Rule (c) 상한이 해제되고 txCheckWrite 쓰기가 허용됩니다. 승격 대상이 session agent이고 범위가 해당 Session보다 상위일 때만 Session이 자동으로 Private로 전환됩니다.',
      overriddenAtProject:
        'Additive vs override: true: 코딩 도구 모음은 override: true를 선언했으므로 Project (webshop)가 프로젝트 맞춤 버전으로 Global 정의를 덮어쓸 수 있습니다. 반면 Additive 유형은 상위 정의를 제자리에서 바꾸지 않고 같은 수준으로 누적됩니다.',
      sessionAgent:
        '세션 고유 Agent(audience: agents · Session Editor)는 Session 경계 내부에 있어 Private에 차단되지 않습니다. 상위 Thing에 접근할 때는 동일하게 Rule (c)로 participant까지 제한되며(txCheckWrite가 상위 Thing 쓰기를 거부), Machine에서는 for: "agents" 범위의 Work tick을 통해 명령을 실행합니다.',
      ruleCCapped:
        'Rule (c) 상한 적용 중: 하위 워크스페이스의 Editor가 조상 워크스페이스의 일반 Thing을 열면 유효 역할이 participant로 제한되어(Read/Use만 허용, txCheckWrite: denied) 상위 정의를 수정할 수 없습니다. Machine으로 전환하면 here: true가 상한 미적용 through.role을 기준으로 Use를 부여하는 방식을 확인할 수 있습니다.',
      participant:
        'Participant 역할은 현재 워크스페이스 자체에서도 editor보다 낮습니다. 상위 Thing 쓰기 권한이 없을 뿐 아니라 Machine의 Use(atLeast: editor, here: true 필요)도 얻을 수 없어 Machine에서는 읽기 전용 Read만 부여됩니다.',
      owner:
        '소유자(Owner / Admin)는 전체 트리에서 최고 권한을 상속받습니다. Admin은 Session Private 울타리에 차단되지 않으며 보이는 모든 Thing을 읽기·사용·쓰기할 수 있습니다 (txCheckWrite: allow).',
    },
  },
}
