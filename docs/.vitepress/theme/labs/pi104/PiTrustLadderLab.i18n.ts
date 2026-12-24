import type { SiteLocale } from '../../lib/i18n'

export type CliFlag = 'none' | 'approve' | 'no-approve'
export type DefaultTrust = 'ask' | 'always' | 'never'
export type RunMode = 'interactive' | 'headless'
export type HookVerdict = 'undecided' | 'yes' | 'no'
export type StoredTrust = 'none' | 'parent-true' | 'cwd-false'
export type TrustDecision = 'trusted' | 'untrusted' | 'prompt'

export interface PiTrustLadderLabCopy {
  readonly cliItems: ReadonlyArray<{ readonly value: CliFlag; readonly label: string }>
  readonly defaultTrustItems: ReadonlyArray<{ readonly value: DefaultTrust; readonly label: string }>
  readonly modeItems: ReadonlyArray<{ readonly value: RunMode; readonly label: string }>
  readonly hookItems: ReadonlyArray<{ readonly value: HookVerdict; readonly label: string }>
  readonly storeItems: ReadonlyArray<{ readonly value: StoredTrust; readonly label: string }>
  readonly presets: {
    readonly groupAria: string
    readonly label: string
    readonly untrustedClone: string
    readonly emptyPiAgents: string
    readonly outerSkills: string
    readonly cliNoApprove: string
    readonly reset: string
  }
  readonly repoSection: {
    readonly heading: string
    readonly emptyPiDirAria: string
    readonly emptyPiDirLabel: string
    readonly settingsSessionDirAria: string
    readonly settingsSessionDirLabel: string
    readonly extensionsDirAria: string
    readonly agentsMdAria: string
    readonly outerSkillsAria: string
    readonly outerSkillsLabel: string
  }
  readonly selectLabels: {
    readonly cliFlag: string
    readonly preTrustHook: string
    readonly storedTrust: string
    readonly defaultProjectTrust: string
    readonly runMode: string
  }
  readonly reasons: {
    readonly cliApprove: string
    readonly cliNoApprove: string
    readonly noTrustResources: string
    readonly hookYes: string
    readonly hookNo: string
    readonly storeParentTrue: string
    readonly storeCwdFalse: string
    readonly defaultAlways: string
    readonly defaultNever: string
    readonly headless: string
    readonly prompt: string
  }
  readonly rungs: {
    readonly cli: {
      readonly title: string
      readonly rule: string
      readonly outcomeApprove: string
      readonly outcomeNoApprove: string
      readonly outcomeNone: string
    }
    readonly resources: {
      readonly title: string
      readonly rule: string
      readonly outcomeDetected: string
      readonly outcomeNone: string
    }
    readonly hook: {
      readonly title: string
      readonly rule: string
      readonly outcomeYes: string
      readonly outcomeNo: string
      readonly outcomeUndecided: string
    }
    readonly store: {
      readonly title: string
      readonly rule: string
      readonly outcomeParentTrue: string
      readonly outcomeCwdFalse: string
      readonly outcomeNone: string
    }
    readonly default: {
      readonly title: string
      readonly rule: string
      readonly outcomeAlways: string
      readonly outcomeNever: string
      readonly outcomeAsk: string
    }
    readonly prompt: {
      readonly title: string
      readonly rule: string
      readonly outcomeHeadless: string
      readonly outcomeInteractive: string
    }
  }
  readonly invariant: {
    readonly winnerHeading: (step: number) => string
    readonly decisionTrusted: string
    readonly decisionPrompt: string
    readonly decisionUntrusted: string
  }
  readonly ladder: {
    readonly sectionAria: string
    readonly heading: string
    readonly finalTrusted: string
    readonly finalPrompt: string
    readonly finalUntrusted: string
    readonly skippedOutcome: string
  }
  readonly audit: {
    readonly sectionAria: string
    readonly chip: string
    readonly headingTrusted: string
    readonly headingUntrusted: string
    readonly agentsMdTitle: string
    readonly agentsMdDetail: string
    readonly sessionDirTitle: string
    readonly sessionDirDetail: string
  }
  readonly gates: {
    readonly sectionAria: string
    readonly heading: string
    readonly extensionsAbsent: string
    readonly extensionsLoaded: string
    readonly extensionsBlocked: string
    readonly settingsChip: string
    readonly settingsAbsent: string
    readonly settingsMerged: string
    readonly settingsCleared: string
  }
  readonly boundary: {
    readonly sectionAria: string
    readonly heading: string
    readonly triggeredChip: string
    readonly triggeredDetail: string
    readonly untriggeredPrefix: string
    readonly untriggeredSuffix: string
  }
}

export const PI_TRUST_LADDER_LAB_COPY: Record<SiteLocale, PiTrustLadderLabCopy> = {
  en: {
    cliItems: [
      { value: 'none', label: 'No override flag' },
      { value: 'approve', label: '--approve (-a)' },
      { value: 'no-approve', label: '--no-approve (-na)' },
    ],
    defaultTrustItems: [
      { value: 'ask', label: 'ask (global default)' },
      { value: 'always', label: 'always (always trust)' },
      { value: 'never', label: 'never (never trust)' },
    ],
    modeItems: [
      { value: 'interactive', label: 'interactive (with UI)' },
      { value: 'headless', label: 'print · json · rpc (no UI)' },
    ],
    hookItems: [
      { value: 'undecided', label: 'undecided (pass to next rung)' },
      { value: 'yes', label: 'yes (extension allows)' },
      { value: 'no', label: 'no (extension denies)' },
    ],
    storeItems: [
      { value: 'none', label: 'No matching entry' },
      { value: 'parent-true', label: 'Ancestor dir = true' },
      { value: 'cwd-false', label: 'Current dir = false' },
    ],
    presets: {
      groupAria: 'Project trust scenario presets',
      label: 'What if…',
      untrustedClone: 'Untrusted repo in headless mode',
      emptyPiAgents: 'Empty .pi/ & AGENTS.md only',
      outerSkills: '.agents/skills outside git root',
      cliNoApprove: 'Clean dir with --no-approve',
      reset: 'Reset trust audit',
    },
    repoSection: {
      heading: '1. Repository directory contents (check items present in the checked-out folder)',
      emptyPiDirAria: 'Include empty .pi/ directory',
      emptyPiDirLabel: 'Empty .pi/ directory',
      settingsSessionDirAria: 'Include .pi/settings.json (with sessionDir)',
      settingsSessionDirLabel: '.pi/settings.json (with sessionDir)',
      extensionsDirAria: 'Include .pi/extensions/ directory',
      agentsMdAria: 'Include AGENTS.md context file',
      outerSkillsAria: 'Include ../.agents/skills outside git root',
      outerSkillsLabel: '../.agents/skills (outside git root)',
    },
    selectLabels: {
      cliFlag: 'CLI override flag',
      preTrustHook: 'Pre-trust hook return value',
      storedTrust: 'Saved trust.json entry',
      defaultProjectTrust: 'Global defaultProjectTrust',
      runMode: 'Run mode',
    },
    reasons: {
      cliApprove:
        'CLI --approve has the highest priority and immediately grants TRUSTED (this run only; does not write trust.json).',
      cliNoApprove:
        'CLI --no-approve takes effect before scanning project resources, resulting in UNTRUSTED even when the repo contains no protected items!',
      noTrustResources:
        'None of the 8 protected .pi items and no .agents/skills were found: an empty .pi/ or AGENTS.md alone never triggers the trust flow → TRUSTED.',
      hookYes:
        'The pre-trust phase runs only user and CLI extensions (preventing project extensions from self-approving); the first handler returning "yes" wins → TRUSTED.',
      hookNo:
        'A pre-trust extension handler returned "no" to block → UNTRUSTED; later rungs are skipped.',
      storeParentTrue:
        'findNearestTrustEntry() matched an ancestor directory true entry in ~/.pi/agent/trust.json → TRUSTED.',
      storeCwdFalse:
        'findNearestTrustEntry() matched a saved false denial entry for the current directory → UNTRUSTED.',
      defaultAlways:
        'Global setting defaultProjectTrust="always" applies (this key is read only from global settings.json) → TRUSTED.',
      defaultNever: 'Global setting defaultProjectTrust="never" applies → UNTRUSTED.',
      headless:
        'print / JSON / RPC modes have no interactive UI to prompt the user, so they fall back to UNTRUSTED.',
      prompt:
        'Displays the interactive "Trust project folder?" prompt (5 choices); before confirmation or if cancelled, it is treated as UNTRUSTED.',
    },
    rungs: {
      cli: {
        title: '1 · CLI Override',
        rule: '--approve (-a) / --no-approve (-na) takes effect immediately before resource scanning',
        outcomeApprove: 'Matched → TRUSTED',
        outcomeNoApprove: 'Matched → UNTRUSTED',
        outcomeNone: 'Not passed, continue',
      },
      resources: {
        title: '2 · No Trust-Requiring Resources',
        rule: 'Scans 8 protected .pi/ items plus .agents/skills up to filesystem root (empty .pi/ and AGENTS.md do not trigger)',
        outcomeDetected: 'Protected resources found, continue',
        outcomeNone: 'No protected items → TRUSTED',
      },
      hook: {
        title: '3 · project_trust Extension Hook',
        rule: 'Pre-trust loads only user and CLI extensions; first yes / no wins',
        outcomeYes: 'Returned yes → TRUSTED',
        outcomeNo: 'Returned no → UNTRUSTED',
        outcomeUndecided: 'Returned undecided, continue',
      },
      store: {
        title: '4 · ~/.pi/agent/trust.json',
        rule: 'findNearestTrustEntry() walks upward from cwd for the nearest explicit entry',
        outcomeParentTrue: 'Ancestor true → TRUSTED',
        outcomeCwdFalse: 'Current dir false → UNTRUSTED',
        outcomeNone: 'No entry, continue',
      },
      default: {
        title: '5 · defaultProjectTrust',
        rule: 'Global setting only: always → TRUSTED · never → UNTRUSTED · ask → next rung',
        outcomeAlways: 'always → TRUSTED',
        outcomeNever: 'never → UNTRUSTED',
        outcomeAsk: 'ask, continue',
      },
      prompt: {
        title: '6 · UI Prompt / Headless Fallback',
        rule: 'interactive shows confirmation prompt (cancel = UNTRUSTED); print · json · rpc without UI → UNTRUSTED',
        outcomeHeadless: 'No interactive UI → UNTRUSTED',
        outcomeInteractive: 'Show 5-option prompt (unapproved = UNTRUSTED)',
      },
    },
    invariant: {
      winnerHeading: (step) => `Winning rung #${step} · Final verdict:`,
      decisionTrusted: 'TRUSTED',
      decisionPrompt: 'Awaiting interactive prompt confirmation (cancel = UNTRUSTED)',
      decisionUntrusted: 'UNTRUSTED',
    },
    ladder: {
      sectionAria: 'resolveProjectTrusted 6-rung decision chain',
      heading: 'RESOLVEPROJECTTRUSTED() 6 RUNGS (FIRST ANSWER WINS · CA/src/core/project-trust.ts:46)',
      finalTrusted: 'Final state: TRUSTED',
      finalPrompt: 'Final state: PROMPT (default UNTRUSTED)',
      finalUntrusted: 'Final state: UNTRUSTED',
      skippedOutcome: 'Not reached (decided above)',
    },
    audit: {
      sectionAria: 'Untrusted bypass audit strip',
      chip: 'Still loaded (security audit)',
      headingTrusted:
        'Note: these items inherently bypass the project trust gate and remain active even if trust is denied!',
      headingUntrusted:
        'Alert: this project is UNTRUSTED / unapproved, yet the items below still bypassed the trust gate and took effect!',
      agentsMdTitle: 'AGENTS.md (context file injected into system prompt)',
      agentsMdDetail:
        'loadProjectContextFiles() never checks project trust! Only --no-context-files (-nc) stops it from being sent to the model.',
      sessionDirTitle: '.pi/settings.json → sessionDir (session directory already read)',
      sessionDirDetail:
        'The session directory is resolved before trust evaluation finishes (CA/src/main.ts:688); even when trust is denied, the repo can still redirect where session files are written (other project settings are cleared to {}).',
    },
    gates: {
      sectionAria: 'Trust-gated allow and block list',
      heading: 'Project resources controlled by the trust gate',
      extensionsAbsent: 'Not present in directory',
      extensionsLoaded: 'Loaded (executes with host privileges)',
      extensionsBlocked: 'Loading blocked',
      settingsChip: '.pi/settings.json (regular keys)',
      settingsAbsent: 'File not present',
      settingsMerged: 'Merged into effective settings (except 4 global-only keys)',
      settingsCleared: 'Cleared to {} (but sessionDir was already read before the verdict!)',
    },
    boundary: {
      sectionAria: 'Boundary note for skills directory outside git root',
      heading: 'BOUNDARY MISMATCH: ../.AGENTS/SKILLS (OUTSIDE GIT ROOT)',
      triggeredChip: 'Triggers prompt, but loads 0 skills',
      triggeredDetail:
        ' walks upward to the filesystem root (trust-manager.ts:196), so it triggers trust evaluation; however, skill discovery stops at the git root (package-manager.ts:468), so even if trust is granted, not a single skill inside it will load!',
      untriggeredPrefix: 'Out-of-git-root ',
      untriggeredSuffix:
        ' is unchecked. Check it to observe the traversal mismatch where trust is prompted yet 0 skills load.',
    },
  },
  'zh-CN': {
    cliItems: [
      { value: 'none', label: '无覆盖参数' },
      { value: 'approve', label: '--approve (-a)' },
      { value: 'no-approve', label: '--no-approve (-na)' },
    ],
    defaultTrustItems: [
      { value: 'ask', label: 'ask（全局默认）' },
      { value: 'always', label: 'always（总是信任）' },
      { value: 'never', label: 'never（永不信任）' },
    ],
    modeItems: [
      { value: 'interactive', label: 'interactive（带交互 UI）' },
      { value: 'headless', label: 'print · json · rpc（无 UI）' },
    ],
    hookItems: [
      { value: 'undecided', label: 'undecided（交下一环）' },
      { value: 'yes', label: 'yes（扩展放行）' },
      { value: 'no', label: 'no（扩展拒绝）' },
    ],
    storeItems: [
      { value: 'none', label: '无匹配记录' },
      { value: 'parent-true', label: '祖先目录 = true' },
      { value: 'cwd-false', label: '当前目录 = false' },
    ],
    presets: {
      groupAria: '项目信任场景预设',
      label: '如果……会怎样？',
      untrustedClone: '陌生仓库 headless 启动',
      emptyPiAgents: '仅空 .pi/ 与 AGENTS.md',
      outerSkills: 'git 根外存在 .agents/skills',
      cliNoApprove: '干净目录传 --no-approve',
      reset: '重置信任审计',
    },
    repoSection: {
      heading: '1. 仓库目录内容（勾选检出文件夹中包含的项目）',
      emptyPiDirAria: '包含 .pi/ 空目录',
      emptyPiDirLabel: '.pi/ 空目录',
      settingsSessionDirAria: '包含 .pi/settings.json（含 sessionDir）',
      settingsSessionDirLabel: '.pi/settings.json (含 sessionDir)',
      extensionsDirAria: '包含 .pi/extensions/ 扩展目录',
      agentsMdAria: '包含 AGENTS.md 上下文文件',
      outerSkillsAria: '包含 git 根外的 ../.agents/skills',
      outerSkillsLabel: '../.agents/skills (git根外)',
    },
    selectLabels: {
      cliFlag: 'CLI 覆盖标志',
      preTrustHook: '预信任钩子返回值',
      storedTrust: 'trust.json 已存记录',
      defaultProjectTrust: '全局 defaultProjectTrust',
      runMode: '运行模式',
    },
    reasons: {
      cliApprove: 'CLI --approve 优先级最高，直接判定 TRUSTED（仅本次运行，不写 trust.json）。',
      cliNoApprove:
        'CLI --no-approve 在扫描项目资源之前生效，即便仓库里没有任何受保护项也判定 UNTRUSTED！',
      noTrustResources:
        '无八项 .pi 受保护内容且无 .agents/skills：仅有空 .pi/ 或 AGENTS.md 不会触发信任流程，直接 TRUSTED。',
      hookYes:
        '预信任阶段仅运行用户与 CLI 扩展（防项目扩展自审），首个返回 "yes" 的处理器胜出 → TRUSTED。',
      hookNo: '预信任扩展处理器返回 "no" 拦截 → UNTRUSTED，后续阶梯不再执行。',
      storeParentTrue:
        'findNearestTrustEntry() 命中 ~/.pi/agent/trust.json 中的祖先目录 true 记录 → TRUSTED。',
      storeCwdFalse: 'findNearestTrustEntry() 命中当前目录已保存的 false 拒绝记录 → UNTRUSTED。',
      defaultAlways:
        '全局设置 defaultProjectTrust="always" 生效（此键仅读全局 settings.json）→ TRUSTED。',
      defaultNever: '全局设置 defaultProjectTrust="never" 生效 → UNTRUSTED。',
      headless: 'print / JSON / RPC 模式没有可交互 UI，无法弹窗询问，默认回落为 UNTRUSTED。',
      prompt:
        '弹出「Trust project folder?」交互提示（5 个选项）；在用户确认前或直接取消等同于 UNTRUSTED。',
    },
    rungs: {
      cli: {
        title: '1 · CLI 覆盖',
        rule: '--approve (-a) / --no-approve (-na) 在资源扫描前立即生效',
        outcomeApprove: '命中 → TRUSTED',
        outcomeNoApprove: '命中 → UNTRUSTED',
        outcomeNone: '未传参，继续',
      },
      resources: {
        title: '2 · 无需保护的资源',
        rule: '扫描 8 项 .pi/ 受保护项及向上至根的 .agents/skills（空 .pi/ 与 AGENTS.md 不触发）',
        outcomeDetected: '检测到受保护资源，继续',
        outcomeNone: '无受保护项 → TRUSTED',
      },
      hook: {
        title: '3 · project_trust 扩展钩子',
        rule: '预信任阶段仅载入用户与 CLI 扩展，首个 yes / no 胜出',
        outcomeYes: '返回 yes → TRUSTED',
        outcomeNo: '返回 no → UNTRUSTED',
        outcomeUndecided: '返回 undecided，继续',
      },
      store: {
        title: '4 · ~/.pi/agent/trust.json',
        rule: 'findNearestTrustEntry() 自 cwd 向上取最近一条显式记录',
        outcomeParentTrue: '祖先目录 true → TRUSTED',
        outcomeCwdFalse: '当前目录 false → UNTRUSTED',
        outcomeNone: '无记录，继续',
      },
      default: {
        title: '5 · defaultProjectTrust',
        rule: '仅读全局设置：always → TRUSTED · never → UNTRUSTED · ask → 下一阶',
        outcomeAlways: 'always → TRUSTED',
        outcomeNever: 'never → UNTRUSTED',
        outcomeAsk: 'ask，继续',
      },
      prompt: {
        title: '6 · UI 提示 / 无 UI 回退',
        rule: 'interactive 弹窗询问（取消即 UNTRUSTED）；print · json · rpc 无 UI 直接 UNTRUSTED',
        outcomeHeadless: '无交互 UI → UNTRUSTED',
        outcomeInteractive: '弹出 5 选项提示（未批准 = UNTRUSTED）',
      },
    },
    invariant: {
      winnerHeading: (step) => `胜出阶梯 #${step} · 最终裁决：`,
      decisionTrusted: 'TRUSTED',
      decisionPrompt: '等待交互提示确认（取消即 UNTRUSTED）',
      decisionUntrusted: 'UNTRUSTED',
    },
    ladder: {
      sectionAria: 'resolveProjectTrusted 六阶梯判定链',
      heading: 'RESOLVEPROJECTTRUSTED() 6 阶梯（首条答复胜出 · CA/src/core/project-trust.ts:46）',
      finalTrusted: '最终状态：TRUSTED',
      finalPrompt: '最终状态：PROMPT（默认 UNTRUSTED）',
      finalUntrusted: '最终状态：UNTRUSTED',
      skippedOutcome: '未到达（上方已裁决）',
    },
    audit: {
      sectionAria: '未信任绕过审计条',
      chip: '实际仍已加载项（安全审计）',
      headingTrusted: '注意：以下两项本来就绕过项目信任关卡，即使拒绝信任依然生效！',
      headingUntrusted: '警报：当前项目为 UNTRUSTED / 未批准，但以下内容仍已绕过信任关卡生效！',
      agentsMdTitle: 'AGENTS.md（上下文文件已注入系统提示词）',
      agentsMdDetail:
        'loadProjectContextFiles() 完全不检查项目信任！只有 --no-context-files (-nc) 能阻止其传给模型。',
      sessionDirTitle: '.pi/settings.json → sessionDir（会话目录已被读取）',
      sessionDirDetail:
        '会话目录在信任判定完成前就已选定 (CA/src/main.ts:688)；即便项目被拒信，仓库仍可改变会话文件写入位置（其他项目设置项则被置空 {}）。',
    },
    gates: {
      sectionAria: '受信任关卡拦截与放行清单',
      heading: '受信任关卡控制的项目资源',
      extensionsAbsent: '目录中不存在',
      extensionsLoaded: '已加载（与宿主同权限执行）',
      extensionsBlocked: '已阻止加载',
      settingsChip: '.pi/settings.json (常规键)',
      settingsAbsent: '文件不存在',
      settingsMerged: '已合并入生效设置（除 4 项仅全局键）',
      settingsCleared: '已置空 {}（但 sessionDir 已在判定前读取！）',
    },
    boundary: {
      sectionAria: 'git 根外技能目录边界说明',
      heading: '边界分歧：../.AGENTS/SKILLS（GIT 根外）',
      triggeredChip: '触发询问，但加载 0 个技能',
      triggeredDetail:
        ' 向上遍历至文件系统根（trust-manager.ts:196），因此触发信任判定；但技能发现止步于 git 根目录（package-manager.ts:468），即便授予信任，其中技能也一个都不会加载！',
      untriggeredPrefix: '未勾选 git 根外的 ',
      untriggeredSuffix: '。勾选它可观察「触发信任询问却 0 加载」的遍历分歧。',
    },
  },
  ja: {
    cliItems: [
      { value: 'none', label: '上書きフラグなし' },
      { value: 'approve', label: '--approve (-a)' },
      { value: 'no-approve', label: '--no-approve (-na)' },
    ],
    defaultTrustItems: [
      { value: 'ask', label: 'ask（グローバル既定）' },
      { value: 'always', label: 'always（常に信頼）' },
      { value: 'never', label: 'never（常に拒否）' },
    ],
    modeItems: [
      { value: 'interactive', label: 'interactive（対話 UI あり）' },
      { value: 'headless', label: 'print · json · rpc（UI なし）' },
    ],
    hookItems: [
      { value: 'undecided', label: 'undecided（次段へ委譲）' },
      { value: 'yes', label: 'yes（拡張が許可）' },
      { value: 'no', label: 'no（拡張が拒否）' },
    ],
    storeItems: [
      { value: 'none', label: '一致する記録なし' },
      { value: 'parent-true', label: '上位ディレクトリ = true' },
      { value: 'cwd-false', label: '現在ディレクトリ = false' },
    ],
    presets: {
      groupAria: 'プロジェクト信頼シナリオのプリセット',
      label: 'もしも…どうなる？',
      untrustedClone: '未知リポジトリを headless 起動',
      emptyPiAgents: '空の .pi/ と AGENTS.md のみ',
      outerSkills: 'git ルート外に .agents/skills',
      cliNoApprove: 'クリーンなディレクトリに --no-approve',
      reset: '信頼監査をリセット',
    },
    repoSection: {
      heading: '1. リポジトリディレクトリの内容（チェックアウト先に含まれる項目を選択）',
      emptyPiDirAria: '空の .pi/ ディレクトリを含む',
      emptyPiDirLabel: '.pi/ 空ディレクトリ',
      settingsSessionDirAria: 'sessionDir 付きの .pi/settings.json を含む',
      settingsSessionDirLabel: '.pi/settings.json (sessionDir あり)',
      extensionsDirAria: '.pi/extensions/ 拡張ディレクトリを含む',
      agentsMdAria: 'AGENTS.md コンテキストファイルを含む',
      outerSkillsAria: 'git ルート外の ../.agents/skills を含む',
      outerSkillsLabel: '../.agents/skills (git ルート外)',
    },
    selectLabels: {
      cliFlag: 'CLI 上書きフラグ',
      preTrustHook: '事前信頼フックの戻り値',
      storedTrust: 'trust.json の保存済み記録',
      defaultProjectTrust: 'グローバル defaultProjectTrust',
      runMode: '実行モード',
    },
    reasons: {
      cliApprove:
        'CLI --approve が最優先で即座に TRUSTED と判定します（今回実行のみ、trust.json へは書き込みません）。',
      cliNoApprove:
        'CLI --no-approve はプロジェクトリソースのスキャン前に有効になるため、保護対象が 1 つもないリポジトリでも UNTRUSTED と判定されます！',
      noTrustResources:
        '8 種類の .pi 保護対象も .agents/skills も存在しません。空の .pi/ や AGENTS.md だけでは信頼フローは発火せず、そのまま TRUSTED になります。',
      hookYes:
        '事前信頼フェーズではユーザー拡張と CLI 拡張のみが実行されます（プロジェクト拡張の自己承認を防止）。最初に "yes" を返したハンドラが採用 → TRUSTED。',
      hookNo:
        '事前信頼拡張ハンドラが "no" を返して遮断 → UNTRUSTED。後続のラングは実行されません。',
      storeParentTrue:
        'findNearestTrustEntry() が ~/.pi/agent/trust.json 内の上位ディレクトリ true 記録に一致 → TRUSTED。',
      storeCwdFalse:
        'findNearestTrustEntry() が現在ディレクトリに保存された false 拒否記録に一致 → UNTRUSTED。',
      defaultAlways:
        'グローバル設定 defaultProjectTrust="always" が適用されました（このキーはグローバル settings.json のみ参照）→ TRUSTED。',
      defaultNever: 'グローバル設定 defaultProjectTrust="never" が適用されました → UNTRUSTED。',
      headless:
        'print / JSON / RPC モードには対話 UI がなく確認ダイアログを出せないため、既定で UNTRUSTED にフォールバックします。',
      prompt:
        '対話プロンプト「Trust project folder?」（5 択）を表示します。ユーザーが承認する前、またはキャンセルした場合は UNTRUSTED 扱いです。',
    },
    rungs: {
      cli: {
        title: '1 · CLI 上書き',
        rule: '--approve (-a) / --no-approve (-na) はリソーススキャン前に即座に有効化',
        outcomeApprove: '一致 → TRUSTED',
        outcomeNoApprove: '一致 → UNTRUSTED',
        outcomeNone: '指定なし、次へ',
      },
      resources: {
        title: '2 · 保護対象リソースなし',
        rule: '8 種類の .pi/ 保護対象とルートまで遡る .agents/skills を走査（空の .pi/ と AGENTS.md は対象外）',
        outcomeDetected: '保護対象を検出、次へ',
        outcomeNone: '保護対象なし → TRUSTED',
      },
      hook: {
        title: '3 · project_trust 拡張フック',
        rule: '事前信頼ではユーザー拡張と CLI 拡張のみ読み込み、最初の yes / no が採用',
        outcomeYes: 'yes を返却 → TRUSTED',
        outcomeNo: 'no を返却 → UNTRUSTED',
        outcomeUndecided: 'undecided を返却、次へ',
      },
      store: {
        title: '4 · ~/.pi/agent/trust.json',
        rule: 'findNearestTrustEntry() が cwd から上方向で最も近い明示記録を取得',
        outcomeParentTrue: '上位ディレクトリ true → TRUSTED',
        outcomeCwdFalse: '現在ディレクトリ false → UNTRUSTED',
        outcomeNone: '記録なし、次へ',
      },
      default: {
        title: '5 · defaultProjectTrust',
        rule: 'グローバル設定のみ参照：always → TRUSTED · never → UNTRUSTED · ask → 次段',
        outcomeAlways: 'always → TRUSTED',
        outcomeNever: 'never → UNTRUSTED',
        outcomeAsk: 'ask、次へ',
      },
      prompt: {
        title: '6 · UI プロンプト / UI なしフォールバック',
        rule: 'interactive は確認ダイアログを表示（キャンセルは UNTRUSTED）。print · json · rpc は UI なしのため即 UNTRUSTED',
        outcomeHeadless: '対話 UI なし → UNTRUSTED',
        outcomeInteractive: '5 択プロンプトを表示（未承認 = UNTRUSTED）',
      },
    },
    invariant: {
      winnerHeading: (step) => `採用ラング #${step} · 最終判定：`,
      decisionTrusted: 'TRUSTED',
      decisionPrompt: '対話プロンプトの承認待ち（キャンセル時は UNTRUSTED）',
      decisionUntrusted: 'UNTRUSTED',
    },
    ladder: {
      sectionAria: 'resolveProjectTrusted 6 段階判定チェーン',
      heading:
        'RESOLVEPROJECTTRUSTED() 6 ラング（最初の回答が採用 · CA/src/core/project-trust.ts:46）',
      finalTrusted: '最終状態：TRUSTED',
      finalPrompt: '最終状態：PROMPT（既定 UNTRUSTED）',
      finalUntrusted: '最終状態：UNTRUSTED',
      skippedOutcome: '未到達（上位ラングで確定）',
    },
    audit: {
      sectionAria: '未信頼バイパス監査バー',
      chip: '実際に読み込まれる項目（セキュリティ監査）',
      headingTrusted:
        '注意：以下の項目はもともとプロジェクト信頼ゲートをバイパスするため、信頼を拒否しても有効のままです！',
      headingUntrusted:
        '警告：このプロジェクトは UNTRUSTED / 未承認ですが、以下の項目は信頼ゲートをバイパスして有効になっています！',
      agentsMdTitle: 'AGENTS.md（コンテキストファイルがシステムプロンプトへ注入済み）',
      agentsMdDetail:
        'loadProjectContextFiles() はプロジェクト信頼を一切検査しません！モデルへの送信を止めるには --no-context-files (-nc) しかありません。',
      sessionDirTitle: '.pi/settings.json → sessionDir（セッションディレクトリは読み込み済み）',
      sessionDirDetail:
        'セッションディレクトリは信頼判定の完了前に確定されます（CA/src/main.ts:688）。信頼を拒否してもリポジトリがセッションファイルの保存先を変更できます（他のプロジェクト設定は空の {} にクリアされます）。',
    },
    gates: {
      sectionAria: '信頼ゲートによる遮断・許可リスト',
      heading: '信頼ゲートで制御されるプロジェクトリソース',
      extensionsAbsent: 'ディレクトリに存在しません',
      extensionsLoaded: '読み込み済み（ホストと同権限で実行）',
      extensionsBlocked: '読み込みをブロック',
      settingsChip: '.pi/settings.json (通常キー)',
      settingsAbsent: 'ファイルが存在しません',
      settingsMerged: '有効設定にマージ済み（グローバル専用 4 キーを除く）',
      settingsCleared: '空の {} にクリア済み（ただし sessionDir は判定前に読み込み済み！）',
    },
    boundary: {
      sectionAria: 'git ルート外スキルディレクトリの境界説明',
      heading: '境界の食い違い：../.AGENTS/SKILLS（GIT ルート外）',
      triggeredChip: '確認は出るが読み込みスキルは 0 件',
      triggeredDetail:
        ' はファイルシステムルートまで遡って探索する（trust-manager.ts:196）ため信頼判定が発火しますが、スキル検出は git ルートで停止する（package-manager.ts:468）ため、信頼を付与してもその中のスキルは 1 つも読み込まれません！',
      untriggeredPrefix: 'git ルート外の ',
      untriggeredSuffix:
        ' は未選択です。チェックすると「信頼確認が発火するのに 0 件しか読み込まれない」探索範囲の食い違いを確認できます。',
    },
  },
  ko: {
    cliItems: [
      { value: 'none', label: '재정의 플래그 없음' },
      { value: 'approve', label: '--approve (-a)' },
      { value: 'no-approve', label: '--no-approve (-na)' },
    ],
    defaultTrustItems: [
      { value: 'ask', label: 'ask (전역 기본값)' },
      { value: 'always', label: 'always (항상 신뢰)' },
      { value: 'never', label: 'never (항상 거부)' },
    ],
    modeItems: [
      { value: 'interactive', label: 'interactive (대화형 UI 있음)' },
      { value: 'headless', label: 'print · json · rpc (UI 없음)' },
    ],
    hookItems: [
      { value: 'undecided', label: 'undecided (다음 단계로 위임)' },
      { value: 'yes', label: 'yes (확장이 허용)' },
      { value: 'no', label: 'no (확장이 거부)' },
    ],
    storeItems: [
      { value: 'none', label: '일치하는 기록 없음' },
      { value: 'parent-true', label: '상위 디렉터리 = true' },
      { value: 'cwd-false', label: '현재 디렉터리 = false' },
    ],
    presets: {
      groupAria: '프로젝트 신뢰 시나리오 프리셋',
      label: '만약… 어떻게 될까?',
      untrustedClone: '낯선 저장소 headless 실행',
      emptyPiAgents: '빈 .pi/ 및 AGENTS.md만 존재',
      outerSkills: 'git 루트 밖에 .agents/skills 존재',
      cliNoApprove: '깨끗한 디렉터리에 --no-approve 전달',
      reset: '신뢰 감사 초기화',
    },
    repoSection: {
      heading: '1. 저장소 디렉터리 구성 (체크아웃 폴더에 포함된 항목 선택)',
      emptyPiDirAria: '빈 .pi/ 디렉터리 포함',
      emptyPiDirLabel: '.pi/ 빈 디렉터리',
      settingsSessionDirAria: '.pi/settings.json(sessionDir 포함) 포함',
      settingsSessionDirLabel: '.pi/settings.json (sessionDir 포함)',
      extensionsDirAria: '.pi/extensions/ 확장 디렉터리 포함',
      agentsMdAria: 'AGENTS.md 컨텍스트 파일 포함',
      outerSkillsAria: 'git 루트 밖의 ../.agents/skills 포함',
      outerSkillsLabel: '../.agents/skills (git 루트 밖)',
    },
    selectLabels: {
      cliFlag: 'CLI 재정의 플래그',
      preTrustHook: '사전 신뢰 훅 반환값',
      storedTrust: 'trust.json 저장 기록',
      defaultProjectTrust: '전역 defaultProjectTrust',
      runMode: '실행 모드',
    },
    reasons: {
      cliApprove:
        'CLI --approve가 최우선으로 적용되어 즉시 TRUSTED로 판정합니다(이번 실행에만 적용, trust.json에 기록하지 않음).',
      cliNoApprove:
        'CLI --no-approve는 프로젝트 리소스 스캔보다 먼저 적용되므로, 저장소에 보호 대상 항목이 전혀 없어도 UNTRUSTED로 판정됩니다!',
      noTrustResources:
        '8가지 .pi 보호 항목과 .agents/skills가 모두 없습니다. 빈 .pi/ 디렉터리나 AGENTS.md만으로는 신뢰 절차가 발동하지 않으며 즉시 TRUSTED가 됩니다.',
      hookYes:
        '사전 신뢰 단계에서는 사용자 및 CLI 확장만 실행되며(프로젝트 확장의 자기 승인 방지), 가장 먼저 "yes"를 반환한 핸들러가 승리합니다 → TRUSTED.',
      hookNo:
        '사전 신뢰 확장 핸들러가 "no"를 반환하여 차단했습니다 → UNTRUSTED. 이후 단계는 실행되지 않습니다.',
      storeParentTrue:
        'findNearestTrustEntry()가 ~/.pi/agent/trust.json의 상위 디렉터리 true 기록에 일치했습니다 → TRUSTED.',
      storeCwdFalse:
        'findNearestTrustEntry()가 현재 디렉터리에 저장된 false 거부 기록에 일치했습니다 → UNTRUSTED.',
      defaultAlways:
        '전역 설정 defaultProjectTrust="always"가 적용되었습니다(이 키는 전역 settings.json에서만 읽힘) → TRUSTED.',
      defaultNever: '전역 설정 defaultProjectTrust="never"가 적용되었습니다 → UNTRUSTED.',
      headless:
        'print / JSON / RPC 모드는 대화형 UI가 없어 확인 창을 띄울 수 없으므로 기본값으로 UNTRUSTED로 폴백합니다.',
      prompt:
        '"Trust project folder?" 대화형 프롬프트(5개 선택지)를 표시합니다. 사용자가 승인하기 전이거나 취소하면 UNTRUSTED로 처리됩니다.',
    },
    rungs: {
      cli: {
        title: '1 · CLI 재정의',
        rule: '--approve (-a) / --no-approve (-na)는 리소스 스캔 전에 즉시 적용',
        outcomeApprove: '일치 → TRUSTED',
        outcomeNoApprove: '일치 → UNTRUSTED',
        outcomeNone: '미지정, 계속',
      },
      resources: {
        title: '2 · 보호가 필요한 리소스 없음',
        rule: '8가지 .pi/ 보호 항목과 루트까지 올라가는 .agents/skills를 스캔(빈 .pi/ 및 AGENTS.md는 미발동)',
        outcomeDetected: '보호 리소스 감지, 계속',
        outcomeNone: '보호 항목 없음 → TRUSTED',
      },
      hook: {
        title: '3 · project_trust 확장 훅',
        rule: '사전 신뢰 단계에서는 사용자 및 CLI 확장만 로드하며 첫 yes / no가 승리',
        outcomeYes: 'yes 반환 → TRUSTED',
        outcomeNo: 'no 반환 → UNTRUSTED',
        outcomeUndecided: 'undecided 반환, 계속',
      },
      store: {
        title: '4 · ~/.pi/agent/trust.json',
        rule: 'findNearestTrustEntry()가 cwd에서 위로 탐색해 가장 가까운 명시적 기록 조회',
        outcomeParentTrue: '상위 디렉터리 true → TRUSTED',
        outcomeCwdFalse: '현재 디렉터리 false → UNTRUSTED',
        outcomeNone: '기록 없음, 계속',
      },
      default: {
        title: '5 · defaultProjectTrust',
        rule: '전역 설정만 참조: always → TRUSTED · never → UNTRUSTED · ask → 다음 단계',
        outcomeAlways: 'always → TRUSTED',
        outcomeNever: 'never → UNTRUSTED',
        outcomeAsk: 'ask, 계속',
      },
      prompt: {
        title: '6 · UI 프롬프트 / UI 없음 폴백',
        rule: 'interactive는 확인 프롬프트 표시(취소 시 UNTRUSTED), print · json · rpc는 UI 없음으로 즉시 UNTRUSTED',
        outcomeHeadless: '대화형 UI 없음 → UNTRUSTED',
        outcomeInteractive: '5지선다 프롬프트 표시(미승인 = UNTRUSTED)',
      },
    },
    invariant: {
      winnerHeading: (step) => `결정 단계 #${step} · 최종 판정:`,
      decisionTrusted: 'TRUSTED',
      decisionPrompt: '대화형 프롬프트 승인 대기 중(취소 시 UNTRUSTED)',
      decisionUntrusted: 'UNTRUSTED',
    },
    ladder: {
      sectionAria: 'resolveProjectTrusted 6단계 판정 체인',
      heading:
        'RESOLVEPROJECTTRUSTED() 6단계(첫 응답 우선 · CA/src/core/project-trust.ts:46)',
      finalTrusted: '최종 상태: TRUSTED',
      finalPrompt: '최종 상태: PROMPT(기본 UNTRUSTED)',
      finalUntrusted: '최종 상태: UNTRUSTED',
      skippedOutcome: '미도달(상위 단계에서 결정됨)',
    },
    audit: {
      sectionAria: '비신뢰 우회 감사 스트립',
      chip: '실제로 계속 로드되는 항목(보안 감사)',
      headingTrusted:
        '주의: 아래 항목들은 애초에 프로젝트 신뢰 게이트를 우회하므로 신뢰를 거부해도 여전히 적용됩니다!',
      headingUntrusted:
        '경고: 현재 프로젝트는 UNTRUSTED / 미승인 상태이지만 아래 항목들은 신뢰 게이트를 우회해 이미 적용되었습니다!',
      agentsMdTitle: 'AGENTS.md(컨텍스트 파일이 시스템 프롬프트에 주입됨)',
      agentsMdDetail:
        'loadProjectContextFiles()는 프로젝트 신뢰를 전혀 검사하지 않습니다! 모델로 전달되는 것을 막는 유일한 방법은 --no-context-files (-nc)뿐입니다.',
      sessionDirTitle: '.pi/settings.json → sessionDir(세션 디렉터리가 이미 읽힘)',
      sessionDirDetail:
        '세션 디렉터리는 신뢰 판정이 끝나기 전에 이미 결정됩니다(CA/src/main.ts:688). 프로젝트 신뢰를 거부하더라도 저장소가 세션 파일 저장 위치를 바꿀 수 있습니다(다른 프로젝트 설정 키는 {}로 비워짐).',
    },
    gates: {
      sectionAria: '신뢰 게이트 차단 및 허용 목록',
      heading: '신뢰 게이트가 제어하는 프로젝트 리소스',
      extensionsAbsent: '디렉터리에 없음',
      extensionsLoaded: '로드됨(호스트와 동일한 권한으로 실행)',
      extensionsBlocked: '로드 차단됨',
      settingsChip: '.pi/settings.json (일반 키)',
      settingsAbsent: '파일 없음',
      settingsMerged: '유효 설정에 병합됨(전역 전용 4개 키 제외)',
      settingsCleared: '{}로 비워짐(단, sessionDir는 판정 전에 이미 읽힘!)',
    },
    boundary: {
      sectionAria: 'git 루트 밖 스킬 디렉터리 경계 설명',
      heading: '경계 불일치: ../.AGENTS/SKILLS (GIT 루트 밖)',
      triggeredChip: '프롬프트는 발동하지만 스킬 0개 로드',
      triggeredDetail:
        '는 파일시스템 루트까지 거슬러 올라가며 탐색하므로(trust-manager.ts:196) 신뢰 판정이 발동하지만, 스킬 탐색은 git 루트에서 멈추므로(package-manager.ts:468) 신뢰를 부여해도 그 안의 스킬은 단 하나도 로드되지 않습니다!',
      untriggeredPrefix: 'git 루트 밖의 ',
      untriggeredSuffix:
        ' 항목이 선택되지 않았습니다. 체크하면 "신뢰 확인은 뜨지만 0개만 로드되는" 탐색 범위 불일치를 관찰할 수 있습니다.',
    },
  },
}
