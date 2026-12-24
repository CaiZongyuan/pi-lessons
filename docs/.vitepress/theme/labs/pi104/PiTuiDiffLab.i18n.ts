import type { SiteLocale } from '../../lib/i18n'

export interface DecisionRow {
  readonly index: number
  readonly condition: string
  readonly action: string
  readonly wipesScrollback: boolean
}

export interface PiTuiDiffLabCopy {
  readonly rendererModeLabel: string
  readonly rendererModeAria: string
  readonly overwidthFrameAria: string
  readonly overwidthFrame1: string
  readonly overwidthFrame2: string
  readonly clearOnShrinkAria: string
  readonly presetLabel: string
  readonly presetToolbarAria: string
  readonly presets: {
    readonly 'edit-viewport': string
    readonly 'edit-scrollback': string
    readonly 'resize-width': string
    readonly overwidth: string
    readonly 'shrink-clear': string
  }
  readonly terminalTitle: (widthCols: number) => string
  readonly scrollbackWipedTag: string
  readonly scrollbackNormalTag: string
  readonly viewportMainTag: string
  readonly viewportAltTag: string
  readonly crashBanner: string
  readonly ladderTitleMain: string
  readonly ladderTitleAlt: string
  readonly altBanner: string
  readonly ansiHeading: string
  readonly shrunkRow5: string
  readonly shrunkRow6: string
  readonly decisionRows: readonly DecisionRow[]
  readonly outcomes: {
    readonly editViewportRegular: {
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly editViewportAlt: {
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly editScrollbackRegular: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly editScrollbackAlt: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly resizeWidthRegular: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly resizeWidthAlt: {
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly overwidthRegularFrame1: {
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly overwidthRegularFrame2: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly overwidthAlt: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly shrinkRegularClear: {
      readonly ansiOutput: string
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly shrinkRegularKeep: {
      readonly bytesHint: string
      readonly invariantText: string
    }
    readonly shrinkAlt: {
      readonly bytesHint: string
      readonly invariantText: string
    }
  }
}

export const PI_TUI_DIFF_LAB_COPY: Record<SiteLocale, PiTuiDiffLabCopy> = {
  en: {
    rendererModeLabel: 'Renderer mode',
    rendererModeAria: 'TUI renderer mode',
    overwidthFrameAria: 'Overwidth line render frame',
    overwidthFrame1: 'Frame 1 (initial full)',
    overwidthFrame2: 'Frame 2 (diff update)',
    clearOnShrinkAria: 'Enable PI_CLEAR_ON_SHRINK scrollback clear',
    presetLabel: 'Frame mutation preset',
    presetToolbarAria: 'Terminal frame mutation actions',
    presets: {
      'edit-viewport': 'Edit 1 line in viewport',
      'edit-scrollback': 'Edit history above viewport',
      'resize-width': 'Resize terminal width',
      overwidth: 'Emit 25-col overwidth line (Frame 1 vs Frame 2)',
      'shrink-clear': 'Shrink content + PI_CLEAR_ON_SHRINK',
    },
    terminalTitle: (widthCols) => `Virtual terminal ${widthCols} × 6 viewport`,
    scrollbackWipedTag: 'SCROLLBACK · wiped via CSI 3J',
    scrollbackNormalTag: 'SCROLLBACK · history (cursor unreachable)',
    viewportMainTag: 'VIEWPORT · main screen 6 rows',
    viewportAltTag: 'ALT SCREEN (\\x1b[?1049h) · 6 rows',
    crashBanner: 'TUI stopped · Rendered line 3 exceeds terminal width (25 > 20)',
    ladderTitleMain: 'TuiMainScreen 8-rule decision ladder (first match wins)',
    ladderTitleAlt: 'TuiAltScreen alternate-screen path (vs. main-screen 8 rules)',
    altBanner:
      'TuiAltScreen bypasses the main-screen scrollback-clearing ladder: it always clips overwidth lines with sliceByColumn inside \\x1b[?1049h and updates changed rows with CSI <row>;1H + CSI 2K.',
    ansiHeading: 'Emitted ANSI sequence / error result',
    shrunkRow5: '(row 5 shrunk)      ',
    shrunkRow6: '(row 6 shrunk)      ',
    decisionRows: [
      { index: 1, condition: '1 · first frame', action: 'write every line, no clear (CSI ?2026h … l)', wipesScrollback: false },
      { index: 2, condition: '2 · width changed', action: 'full redraw: clear screen & scrollback (CSI 2J H 3J)', wipesScrollback: true },
      { index: 3, condition: '3 · height changed, not Termux', action: 'full redraw (except Termux keyboard popup)', wipesScrollback: true },
      { index: 4, condition: '4 · clearOnShrink, fewer lines, no overlay', action: 'full redraw (PI_CLEAR_ON_SHRINK=1)', wipesScrollback: true },
      { index: 5, condition: '5 · diff finds no changed line', action: 'move the hardware cursor only', wipesScrollback: false },
      { index: 6, condition: '6 · only deleted lines changed', action: 'move to new end · \\r\\x1b[2K each surplus row', wipesScrollback: false },
      { index: 7, condition: '7 · first change above the viewport', action: 'full redraw (cursor cannot reach scrollback)', wipesScrollback: true },
      { index: 8, condition: '8 · otherwise', action: 'move with CSI n A/B · rewrite changed rows', wipesScrollback: false },
    ],
    outcomes: {
      editViewportRegular: {
        bytesHint: '55 bytes · redraws row 2 only (scrollback preserved)',
        invariantText:
          'TuiMainScreen matches Rule 8 (otherwise): inside a synchronized output block (CSI ? 2026 h/l), it moves up with relative CSI 1A + clears the line with CSI 2K, rewrites only the changed row, and appends SEGMENT_RESET (\\x1b[0m\\x1b]8;;\\x07) — measured at just 55 bytes.',
      },
      editViewportAlt: {
        bytesHint: 'Absolute positioning CSI 2;1H + CSI 2K (alt screen)',
        invariantText:
          'TuiAltScreen diffs line by line inside the alternate screen (\\x1b[?1049h), overwriting row 2 directly via absolute coordinates CSI 2;1H plus CSI 2K, also wrapped in a CSI ? 2026 h/l synchronized output block.',
      },
      editScrollbackRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Juser> list files*   \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(full rewrite of all 8 lines)…\\u001b[?2026l"',
        bytesHint: 'Full redraw · emits CSI 3J wiping scrollback',
        invariantText:
          'TuiMainScreen matches rose Rule 7 (first change above the viewport): the hardware cursor cannot move back into lines already scrolled into scrollback, so it must emit CSI 2J CSI H CSI 3J to clear the screen and wipe scrollback history!',
      },
      editScrollbackAlt: {
        ansiOutput:
          '"(Off-screen ScrollView buffer updated; the 6 visible rows are unchanged, 0 bytes emitted)"',
        bytesHint: '0 visible bytes written · main scrollback untouched',
        invariantText:
          'TuiAltScreen manages conversation history in an in-memory ScrollView: editing history lines above the viewport only updates the off-screen buffer without triggering a full clear or wiping main-screen scrollback.',
      },
      resizeWidthRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha           \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(full redraw at 16 columns)…\\u001b[?2026l"',
        bytesHint: 'Width 20→16 · Rule 2 full redraw + CSI 3J',
        invariantText:
          'TuiMainScreen matches rose Rule 2 (width changed): changing terminal column width invalidates all existing line wraps, so it immediately emits CSI 2J CSI H CSI 3J to clear screen and scrollback and redraws every component at the new width.',
      },
      resizeWidthAlt: {
        bytesHint: 'Alt screen reflows 6 rows at 16 cols · main scrollback intact',
        invariantText:
          'TuiAltScreen re-invokes Component.render(16) at the new width and overwrites each row via absolute positioning in the alternate screen; when Pi exits, the original main-screen history remains intact.',
      },
      overwidthRegularFrame1: {
        bytesHint: 'DOC ≠ CODE #15: Frame 1 skips width check and writes all 25 cols!',
        invariantText:
          'DOC ≠ CODE #15 (Frame 1): TuiMainScreen only enforces its width assertion on the diff path (tui-main-screen.ts:517). The initial full frame (Rule 1) and full redraws skip width checks, letting the 25-column overwidth line silently escape on Frame 1!',
      },
      overwidthRegularFrame2: {
        ansiOutput:
          'CRASH → writes pi-tui-crash.log and calls stop()\nError: Rendered line 3 exceeds terminal width (25 > 20).\n  at TuiMainScreen.doRender (tui/tui-main-screen.ts:517)',
        bytesHint: 'DOC ≠ CODE #15: Frame 2 diff path triggers crash!',
        invariantText:
          'DOC ≠ CODE #15 (Frame 2): once execution enters the diff path (Rule 8), TuiMainScreen checks visibleWidth on every line — detecting 25 > 20, it writes pi-tui-crash.log, stops the TUI, and throws! Always use truncateToWidth() and test in regular mode.',
      },
      overwidthAlt: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[3;1H\\u001b[2K12345678901234567890\\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"  // trailing 5 cols "OVER!" silently clipped by sliceByColumn',
        bytesHint: 'DOC ≠ CODE #15: TuiAltScreen clips silently; neither frame throws',
        invariantText:
          'DOC ≠ CODE #15 (default fullscreen mode): Pi enables TuiAltScreen by default, which silently clips the 25-column overwidth line to 20 columns via sliceByColumn (tui-alt-screen.ts:1692), masking component overflow bugs until a user switches to tuiMode: "regular"!',
      },
      shrinkRegularClear: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(rewrite remaining 4 lines)…\\u001b[?2026l"',
        bytesHint: 'PI_CLEAR_ON_SHRINK=1 & no overlay → Rule 4 full redraw + CSI 3J',
        invariantText:
          'With PI_CLEAR_ON_SHRINK=1 (or terminal.clearOnShrink) enabled and no overlay active, shrinking line count matches rose Rule 4, triggering a full redraw that wipes scrollback; turn it off to compare Rule 6’s gentle line erase.',
      },
      shrinkRegularKeep: {
        bytesHint: 'PI_CLEAR_ON_SHRINK=0 → Rule 6 erases 2 surplus rows only (scrollback preserved)',
        invariantText:
          'With clearOnShrink off, shrinking content matches Rule 6 (only deleted lines changed): it moves the cursor to the new end and erases surplus rows 5 and 6 with \\r\\x1b[2K while preserving terminal scrollback.',
      },
      shrinkAlt: {
        bytesHint: 'Alt screen erases rows 5 & 6 only',
        invariantText:
          'TuiAltScreen directly clears the now-unused rows 5 and 6 using absolute coordinates in the alternate screen, never touching the scrollback buffer.',
      },
    },
  },
  'zh-CN': {
    rendererModeLabel: '渲染器模式',
    rendererModeAria: 'TUI 渲染器模式',
    overwidthFrameAria: '超宽行渲染帧次',
    overwidthFrame1: '第 1 帧（全量首次）',
    overwidthFrame2: '第 2 帧（差分更新）',
    clearOnShrinkAria: '启用 PI_CLEAR_ON_SHRINK 清除回滚',
    presetLabel: '帧变更预设',
    presetToolbarAria: '终端帧变更操作',
    presets: {
      'edit-viewport': '修改视口内 1 行',
      'edit-scrollback': '修改视口上方历史行',
      'resize-width': '缩放终端宽度',
      overwidth: '输出 25 列超宽行 (第1帧 vs 第2帧)',
      'shrink-clear': '内容收缩 + PI_CLEAR_ON_SHRINK',
    },
    terminalTitle: (widthCols) => `虚拟终端 ${widthCols} × 6 视口`,
    scrollbackWipedTag: 'SCROLLBACK · 已执行 CSI 3J 擦除',
    scrollbackNormalTag: 'SCROLLBACK · 历史区（光标不可达）',
    viewportMainTag: 'VIEWPORT · 主屏幕 6 行',
    viewportAltTag: 'ALT SCREEN (\\x1b[?1049h) · 6 行',
    crashBanner: 'TUI 已停止 · 渲染行 3 超过终端宽度（25 > 20）',
    ladderTitleMain: 'TuiMainScreen 8 规则决策阶梯（首匹配生效）',
    ladderTitleAlt: 'TuiAltScreen 备用屏幕路径（对照主屏幕 8 规则）',
    altBanner:
      'TuiAltScreen 不走主屏幕回滚清屏阶梯：始终在 \\x1b[?1049h 内用 sliceByColumn 裁切超宽行，并以 CSI <row>;1H + CSI 2K 更新差异行。',
    ansiHeading: '实际写出 ANSI 序列 / 异常结果',
    shrunkRow5: '(原第 5 行已收缩)   ',
    shrunkRow6: '(原第 6 行已收缩)   ',
    decisionRows: [
      { index: 1, condition: '1 · 首次渲染 (first frame)', action: '逐行写出全部内容，不清屏（CSI ?2026h … l）', wipesScrollback: false },
      { index: 2, condition: '2 · 宽度变化 (width changed)', action: '全量重绘：清空屏幕与回滚历史（CSI 2J H 3J）', wipesScrollback: true },
      { index: 3, condition: '3 · 高度变化且非 Termux (height changed)', action: '全量重绘（Termux 键盘弹出除外）', wipesScrollback: true },
      { index: 4, condition: '4 · clearOnShrink · 行数减少且无浮层', action: '全量重绘（PI_CLEAR_ON_SHRINK=1）', wipesScrollback: true },
      { index: 5, condition: '5 · diff 未发现变更行', action: '仅移动硬件光标', wipesScrollback: false },
      { index: 6, condition: '6 · 仅删除行变化 (only deleted lines)', action: '移至新末尾 · 对多余行逐行执行 \\r\\x1b[2K', wipesScrollback: false },
      { index: 7, condition: '7 · 首个变更位于视口上方 (above viewport)', action: '全量重绘（光标无法触及回滚区）', wipesScrollback: true },
      { index: 8, condition: '8 · 其余情况 (otherwise)', action: '用 CSI n A/B 相对移动 · 重写变更行', wipesScrollback: false },
    ],
    outcomes: {
      editViewportRegular: {
        bytesHint: '55 字节 · 仅重绘第 2 行（保留回滚历史）',
        invariantText:
          'TuiMainScreen 命中规则 8（otherwise）：在同步输出块 CSI ? 2026 h/l 内用相对上移 CSI 1A + 清行 CSI 2K 仅重写变更行并追加 SEGMENT_RESET（\\x1b[0m\\x1b]8;;\\x07），原书实测仅 55 字节。',
      },
      editViewportAlt: {
        bytesHint: '绝对定位 CSI 2;1H + CSI 2K（备用屏幕）',
        invariantText:
          'TuiAltScreen 在备用屏幕（\\x1b[?1049h）内逐行 diff，直接以绝对坐标 CSI 2;1H 加 CSI 2K 覆写第 2 行，同样包裹在 CSI ? 2026 h/l 同步输出块中。',
      },
      editScrollbackRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Juser> list files*   \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(全量重写全部 8 行)…\\u001b[?2026l"',
        bytesHint: '全量重绘 · 执行 CSI 3J 清空回滚历史',
        invariantText:
          'TuiMainScreen 命中玫瑰色规则 7（first change above the viewport）：终端硬件光标无法移回已经滚入回滚缓冲区的历史行，只能发出 CSI 2J CSI H CSI 3J 全量清屏并擦除回滚历史！',
      },
      editScrollbackAlt: {
        ansiOutput:
          '"(视口外 ScrollView 缓冲区已更新；当前可见 6 行无变化，本次输出 0 字节)"',
        bytesHint: '0 字节可见写入 · 主屏幕回滚未受影响',
        invariantText:
          'TuiAltScreen 由内存中的 ScrollView 管理对话历史：修改视口上方历史行只需更新离屏缓冲区，不会触发全量清屏，更不会抹除主屏幕回滚历史。',
      },
      resizeWidthRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha           \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(按 16 列全量重绘)…\\u001b[?2026l"',
        bytesHint: '宽度 20→16 · 触发规则 2 全量重绘 + CSI 3J',
        invariantText:
          'TuiMainScreen 命中玫瑰色规则 2（width changed）：终端列宽改变会使既有换行全部错位，因此立即发出 CSI 2J CSI H CSI 3J 清除屏幕与回滚历史，并按新宽度重绘全部组件。',
      },
      resizeWidthAlt: {
        bytesHint: '备用屏幕按 16 列重排 6 行 · 不清主屏回滚',
        invariantText:
          'TuiAltScreen 以新宽度 16 重新调用 Component.render(16)，在备用屏幕内逐行绝对定位覆写；退出 Pi 时主屏幕原有历史完好无损。',
      },
      overwidthRegularFrame1: {
        bytesHint: 'DOC ≠ CODE #15：第 1 帧不做宽度校验，直接写出 25 列！',
        invariantText:
          'DOC ≠ CODE #15（第 1 帧）：TuiMainScreen 的宽度断言只存在于差分路径（tui-main-screen.ts:517），首次全量帧（规则 1）和全量重绘不会检查宽度，导致 25 列超宽行在第 1 帧静默逃逸！',
      },
      overwidthRegularFrame2: {
        ansiOutput:
          'CRASH → 写入 pi-tui-crash.log 并调用 stop()\nError: 渲染行 3 超过终端宽度（25 > 20）。\n  at TuiMainScreen.doRender (tui/tui-main-screen.ts:517)',
        bytesHint: 'DOC ≠ CODE #15：第 2 帧差分路径触发崩溃！',
        invariantText:
          'DOC ≠ CODE #15（第 2 帧）：一旦进入差分路径（规则 8），TuiMainScreen 立刻校验每行 visibleWidth：发现 25 > 20，写入 pi-tui-crash.log、停止 TUI 并抛错！务必用 truncateToWidth() 并在 regular 模式下测试。',
      },
      overwidthAlt: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[3;1H\\u001b[2K12345678901234567890\\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"  // 后 5 列 "OVER!" 已被 sliceByColumn 静默裁切',
        bytesHint: 'DOC ≠ CODE #15：TuiAltScreen 静默裁切，两帧均不报错',
        invariantText:
          'DOC ≠ CODE #15（fullscreen 默认模式）：Pi 默认启用 TuiAltScreen，它通过 sliceByColumn 将 25 列超宽行静默裁切至 20 列（tui-alt-screen.ts:1692），因此会掩盖组件超宽缺陷，直到用户切到 tuiMode: "regular" 才崩溃！',
      },
      shrinkRegularClear: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(重写剩余 4 行)…\\u001b[?2026l"',
        bytesHint: 'PI_CLEAR_ON_SHRINK=1 且无浮层 → 规则 4 全量重绘 + CSI 3J',
        invariantText:
          '开启 PI_CLEAR_ON_SHRINK=1（或 terminal.clearOnShrink）且当前无浮层时，内容行数减少命中玫瑰色规则 4，触发全量重绘并清除回滚历史；关闭它即可对比规则 6 的温和清行。',
      },
      shrinkRegularKeep: {
        bytesHint: 'PI_CLEAR_ON_SHRINK=0 → 规则 6 仅清除多余 2 行（保留回滚）',
        invariantText:
          '未开启 clearOnShrink 时，内容收缩落入规则 6（only deleted lines changed）：只移动光标到新末尾，用 \\r\\x1b[2K 逐行擦除多余的第 5、6 行，完好保留终端回滚历史。',
      },
      shrinkAlt: {
        bytesHint: '备用屏幕仅擦除第 5、6 行',
        invariantText:
          'TuiAltScreen 在备用屏幕直接用绝对坐标擦除不再占用的第 5、6 行，不涉及回滚缓冲区清理。',
      },
    },
  },
  ja: {
    rendererModeLabel: 'レンダラーモード',
    rendererModeAria: 'TUI レンダラーモード',
    overwidthFrameAria: '幅超過行の描画フレーム',
    overwidthFrame1: '第 1 フレーム（初回フル描画）',
    overwidthFrame2: '第 2 フレーム（差分更新）',
    clearOnShrinkAria: 'PI_CLEAR_ON_SHRINK によるスクロールバック消去を有効化',
    presetLabel: 'フレーム変更プリセット',
    presetToolbarAria: '端末フレーム変更操作',
    presets: {
      'edit-viewport': 'ビューポート内 1 行を変更',
      'edit-scrollback': 'ビューポート上の履歴行を変更',
      'resize-width': '端末幅をリサイズ',
      overwidth: '25 列の幅超過行を出力 (第 1 vs 第 2 フレーム)',
      'shrink-clear': 'コンテンツ縮小 + PI_CLEAR_ON_SHRINK',
    },
    terminalTitle: (widthCols) => `仮想端末 ${widthCols} × 6 ビューポート`,
    scrollbackWipedTag: 'SCROLLBACK · CSI 3J で消去済み',
    scrollbackNormalTag: 'SCROLLBACK · 履歴領域（カーソル到達不可）',
    viewportMainTag: 'VIEWPORT · メインスクリーン 6 行',
    viewportAltTag: 'ALT SCREEN (\\x1b[?1049h) · 6 行',
    crashBanner: 'TUI 停止 · 描画行 3 が端末幅を超過しました（25 > 20）',
    ladderTitleMain: 'TuiMainScreen 8 ルール判定ラダー（最初の一致を採用）',
    ladderTitleAlt: 'TuiAltScreen 代替スクリーン経路（メインスクリーン 8 ルールとの対比）',
    altBanner:
      'TuiAltScreen はメインスクリーンのスクロールバック消去ラダーを通りません。常に \\x1b[?1049h 内で sliceByColumn により幅超過行を切り詰め、CSI <row>;1H + CSI 2K で差分行を更新します。',
    ansiHeading: '出力された ANSI シーケンス / エラー結果',
    shrunkRow5: '(元の5行目は縮小)   ',
    shrunkRow6: '(元の6行目は縮小)   ',
    decisionRows: [
      { index: 1, condition: '1 · 初回フレーム (first frame)', action: '画面消去なしで全行を出力（CSI ?2026h … l）', wipesScrollback: false },
      { index: 2, condition: '2 · 幅の変更 (width changed)', action: 'フル再描画：画面とスクロールバックを消去（CSI 2J H 3J）', wipesScrollback: true },
      { index: 3, condition: '3 · 高さの変更・Termux 以外 (height changed)', action: 'フル再描画（Termux キーボード表示時を除く）', wipesScrollback: true },
      { index: 4, condition: '4 · clearOnShrink・行数減少・オーバーレイなし', action: 'フル再描画（PI_CLEAR_ON_SHRINK=1）', wipesScrollback: true },
      { index: 5, condition: '5 · diff で変更行なし', action: 'ハードウェアカーソルのみ移動', wipesScrollback: false },
      { index: 6, condition: '6 · 削除行のみ変更 (only deleted lines)', action: '新しい末尾へ移動 · 余剰行ごとに \\r\\x1b[2K', wipesScrollback: false },
      { index: 7, condition: '7 · ビューポートより上に最初の変更 (above viewport)', action: 'フル再描画（カーソルがスクロールバックへ到達不可）', wipesScrollback: true },
      { index: 8, condition: '8 · それ以外 (otherwise)', action: 'CSI n A/B で移動 · 変更行のみ再描画', wipesScrollback: false },
    ],
    outcomes: {
      editViewportRegular: {
        bytesHint: '55 バイト · 2 行目のみ再描画（スクロールバック保持）',
        invariantText:
          'TuiMainScreen はルール 8（otherwise）に一致します。同期出力ブロック CSI ? 2026 h/l 内で相対カーソル上移動 CSI 1A と行消去 CSI 2K により変更行だけを書き換え、SEGMENT_RESET（\\x1b[0m\\x1b]8;;\\x07）を付与します。実測はわずか 55 バイトです。',
      },
      editViewportAlt: {
        bytesHint: '絶対位置指定 CSI 2;1H + CSI 2K（代替スクリーン）',
        invariantText:
          'TuiAltScreen は代替スクリーン（\\x1b[?1049h）内で行ごとに差分比較し、絶対座標 CSI 2;1H と CSI 2K で 2 行目を直接上書きします。こちらも CSI ? 2026 h/l 同期出力ブロックで囲まれます。',
      },
      editScrollbackRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Juser> list files*   \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(全 8 行をフル書き換え)…\\u001b[?2026l"',
        bytesHint: 'フル再描画 · CSI 3J でスクロールバックを消去',
        invariantText:
          'TuiMainScreen はローズ色のルール 7（first change above the viewport）に一致します。端末のハードウェアカーソルはすでにスクロールバックバッファへ流れた履歴行に戻せないため、CSI 2J CSI H CSI 3J で画面全体を消去しスクロールバック履歴も消去するしかありません。',
      },
      editScrollbackAlt: {
        ansiOutput:
          '"(ビューポート外の ScrollView バッファを更新済み。表示中の 6 行は変化なし、出力 0 バイト)"',
        bytesHint: '表示への書き込み 0 バイト · メイン画面履歴は無傷',
        invariantText:
          'TuiAltScreen はメモリ上の ScrollView で会話履歴を管理します。ビューポートより上の履歴行を変更してもオフスクリーンバッファを更新するだけで済み、画面のフル消去もメインスクリーンのスクロールバック消失も起きません。',
      },
      resizeWidthRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha           \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(16 列幅でフル再描画)…\\u001b[?2026l"',
        bytesHint: '幅 20→16 · ルール 2 フル再描画 + CSI 3J',
        invariantText:
          'TuiMainScreen はローズ色のルール 2（width changed）に一致します。端末の列幅が変わると既存の折り返しがすべてずれるため、直ちに CSI 2J CSI H CSI 3J を送って画面とスクロールバックを消去し、新しい幅で全コンポーネントを再描画します。',
      },
      resizeWidthAlt: {
        bytesHint: '代替スクリーンで 16 列 6 行を再配置 · メイン履歴は保持',
        invariantText:
          'TuiAltScreen は新しい幅 16 で Component.render(16) を再呼び出しし、代替スクリーン内の各行を絶対座標で上書きします。Pi を終了してもメインスクリーンの履歴は無傷のまま残ります。',
      },
      overwidthRegularFrame1: {
        bytesHint: 'DOC ≠ CODE #15：第 1 フレームは幅検証をスキップし 25 列そのまま出力！',
        invariantText:
          'DOC ≠ CODE #15（第 1 フレーム）：TuiMainScreen の幅アサーションは差分パス（tui-main-screen.ts:517）にしか存在しません。初回フルフレーム（ルール 1）とフル再描画では幅を検査しないため、25 列の幅超過行が第 1 フレームで静かに通過します。',
      },
      overwidthRegularFrame2: {
        ansiOutput:
          'CRASH → pi-tui-crash.log を書き出して stop() を呼び出し\nError: 描画行 3 が端末幅を超過しました（25 > 20）。\n  at TuiMainScreen.doRender (tui/tui-main-screen.ts:517)',
        bytesHint: 'DOC ≠ CODE #15：第 2 フレームの差分パスでクラッシュ発生！',
        invariantText:
          'DOC ≠ CODE #15（第 2 フレーム）：差分パス（ルール 8）に入ると、TuiMainScreen は直ちに各行の visibleWidth を検証します。25 > 20 を検出すると pi-tui-crash.log に書き出して TUI を停止し例外を送出するため、必ず truncateToWidth() を使い regular モードで検証してください。',
      },
      overwidthAlt: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[3;1H\\u001b[2K12345678901234567890\\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"  // 末尾 5 列 "OVER!" は sliceByColumn が暗黙に切り詰め',
        bytesHint: 'DOC ≠ CODE #15：TuiAltScreen が暗黙に切り詰め、両フレームともエラーなし',
        invariantText:
          'DOC ≠ CODE #15（既定の fullscreen モード）：Pi はデフォルトで TuiAltScreen を有効にし、sliceByColumn で 25 列の幅超過行を 20 列へ暗黙に切り詰めます（tui-alt-screen.ts:1692）。そのためコンポーネントの幅超過バグが隠れてしまい、ユーザーが tuiMode: "regular" に切り替えた途端にクラッシュします。',
      },
      shrinkRegularClear: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(残りの 4 行を書き換え)…\\u001b[?2026l"',
        bytesHint: 'PI_CLEAR_ON_SHRINK=1 かつオーバーレイなし → ルール 4 フル再描画 + CSI 3J',
        invariantText:
          'PI_CLEAR_ON_SHRINK=1（または terminal.clearOnShrink）が有効かつオーバーレイ非表示のとき、行数が減るとローズ色のルール 4 に一致し、フル再描画とスクロールバック消去が走ります。オフにしてルール 6 の穏やかな行消去と比較できます。',
      },
      shrinkRegularKeep: {
        bytesHint: 'PI_CLEAR_ON_SHRINK=0 → ルール 6 で余剰 2 行のみ消去（履歴保持）',
        invariantText:
          'clearOnShrink が無効な場合、コンテンツ縮小はルール 6（only deleted lines changed）に該当します。カーソルを新しい末尾へ移動し、\\r\\x1b[2K で余剰な 5・6 行目だけを順次消去してスクロールバック履歴を保持します。',
      },
      shrinkAlt: {
        bytesHint: '代替スクリーンで 5・6 行目のみ消去',
        invariantText:
          'TuiAltScreen は代替スクリーン上で不要になった 5・6 行目を絶対座標で直接消去するため、スクロールバックバッファの消去は発生しません。',
      },
    },
  },
  ko: {
    rendererModeLabel: '렌더러 모드',
    rendererModeAria: 'TUI 렌더러 모드',
    overwidthFrameAria: '너비 초과 행 렌더링 프레임',
    overwidthFrame1: '1프레임 (최초 전체)',
    overwidthFrame2: '2프레임 (diff 업데이트)',
    clearOnShrinkAria: 'PI_CLEAR_ON_SHRINK 스크롤백 지우기 활성화',
    presetLabel: '프레임 변경 프리셋',
    presetToolbarAria: '터미널 프레임 변경 작업',
    presets: {
      'edit-viewport': '뷰포트 내 1행 수정',
      'edit-scrollback': '뷰포트 위 과거 행 수정',
      'resize-width': '터미널 너비 조정',
      overwidth: '25컬럼 너비 초과 행 출력 (1프레임 vs 2프레임)',
      'shrink-clear': '콘텐츠 축소 + PI_CLEAR_ON_SHRINK',
    },
    terminalTitle: (widthCols) => `가상 터미널 ${widthCols} × 6 뷰포트`,
    scrollbackWipedTag: 'SCROLLBACK · CSI 3J로 삭제됨',
    scrollbackNormalTag: 'SCROLLBACK · 과거 영역 (커서 도달 불가)',
    viewportMainTag: 'VIEWPORT · 기본 화면 6행',
    viewportAltTag: 'ALT SCREEN (\\x1b[?1049h) · 6행',
    crashBanner: 'TUI 중단됨 · 렌더링된 3번 행이 터미널 너비를 초과했습니다 (25 > 20)',
    ladderTitleMain: 'TuiMainScreen 8규칙 결정 사다리 (첫 일치 적용)',
    ladderTitleAlt: 'TuiAltScreen 대체 화면 경로 (기본 화면 8규칙과 비교)',
    altBanner:
      'TuiAltScreen은 기본 화면의 스크롤백 삭제 사다리를 타지 않습니다. 항상 \\x1b[?1049h 안에서 sliceByColumn으로 너비 초과 행을 잘라내고 CSI <row>;1H + CSI 2K로 변경된 행만 갱신합니다.',
    ansiHeading: '출력된 ANSI 시퀀스 / 오류 결과',
    shrunkRow5: '(기존 5행 축소됨)   ',
    shrunkRow6: '(기존 6행 축소됨)   ',
    decisionRows: [
      { index: 1, condition: '1 · 첫 프레임 (first frame)', action: '화면 지우기 없이 모든 행 출력 (CSI ?2026h … l)', wipesScrollback: false },
      { index: 2, condition: '2 · 너비 변경 (width changed)', action: '전체 다시 그리기: 화면과 스크롤백 지우기 (CSI 2J H 3J)', wipesScrollback: true },
      { index: 3, condition: '3 · 높이 변경 · Termux 제외 (height changed)', action: '전체 다시 그리기 (Termux 키보드 팝업 제외)', wipesScrollback: true },
      { index: 4, condition: '4 · clearOnShrink · 행 수 감소 · 오버레이 없음', action: '전체 다시 그리기 (PI_CLEAR_ON_SHRINK=1)', wipesScrollback: true },
      { index: 5, condition: '5 · diff에서 변경된 행 없음', action: '하드웨어 커서만 이동', wipesScrollback: false },
      { index: 6, condition: '6 · 삭제된 행만 변경 (only deleted lines)', action: '새 끝 위치로 이동 · 초과 행마다 \\r\\x1b[2K', wipesScrollback: false },
      { index: 7, condition: '7 · 뷰포트 위쪽에서 첫 변경 (above viewport)', action: '전체 다시 그리기 (커서가 스크롤백에 도달 불가)', wipesScrollback: true },
      { index: 8, condition: '8 · 그 외 (otherwise)', action: 'CSI n A/B로 이동 · 변경된 행만 다시 쓰기', wipesScrollback: false },
    ],
    outcomes: {
      editViewportRegular: {
        bytesHint: '55바이트 · 2번 행만 다시 그림 (스크롤백 유지)',
        invariantText:
          'TuiMainScreen이 규칙 8(otherwise)에 일치합니다. 동기 출력 블록 CSI ? 2026 h/l 안에서 상대 이동 CSI 1A + 행 지우기 CSI 2K로 변경된 행만 다시 쓰고 SEGMENT_RESET(\\x1b[0m\\x1b]8;;\\x07)을 덧붙입니다. 실측 크기는 단 55바이트입니다.',
      },
      editViewportAlt: {
        bytesHint: '절대 위치 CSI 2;1H + CSI 2K (대체 화면)',
        invariantText:
          'TuiAltScreen은 대체 화면(\\x1b[?1049h) 안에서 행 단위로 diff를 수행해 절대 좌표 CSI 2;1H와 CSI 2K로 2번 행을 직접 덮어씁니다. 마찬가지로 CSI ? 2026 h/l 동기 출력 블록으로 감쌉니다.',
      },
      editScrollbackRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Juser> list files*   \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(전체 8행 모두 다시 쓰기)…\\u001b[?2026l"',
        bytesHint: '전체 다시 그리기 · CSI 3J로 스크롤백 삭제',
        invariantText:
          'TuiMainScreen이 장미색 규칙 7(first change above the viewport)에 일치합니다. 터미널 하드웨어 커서는 이미 스크롤백 버퍼로 밀려난 과거 행으로 되돌아갈 수 없으므로, CSI 2J CSI H CSI 3J를 보내 화면 전체와 스크롤백 기록을 모두 지워야 합니다!',
      },
      editScrollbackAlt: {
        ansiOutput:
          '"(뷰포트 밖 ScrollView 버퍼만 갱신됨; 현재 보이는 6개 행은 변화 없어 출력 0바이트)"',
        bytesHint: '가시 출력 0바이트 · 기본 화면 스크롤백 유지',
        invariantText:
          'TuiAltScreen은 메모리 내 ScrollView로 대화 기록을 관리합니다. 뷰포트 위쪽의 과거 행을 수정해도 오프스크린 버퍼만 갱신하므로 전체 화면 지우기가 발생하지 않으며 기본 화면의 스크롤백 기록도 건드리지 않습니다.',
      },
      resizeWidthRegular: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha           \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(16컬럼 폭으로 전체 다시 그리기)…\\u001b[?2026l"',
        bytesHint: '너비 20→16 · 규칙 2 전체 다시 그리기 + CSI 3J',
        invariantText:
          'TuiMainScreen이 장미색 규칙 2(width changed)에 일치합니다. 터미널 컬럼 너비가 바뀌면 기존 줄바꿈이 모두 어긋나므로 즉시 CSI 2J CSI H CSI 3J를 전송해 화면과 스크롤백을 지우고 새 너비로 모든 컴포넌트를 다시 그립니다.',
      },
      resizeWidthAlt: {
        bytesHint: '대체 화면에서 16컬럼 6행 재배치 · 기본 스크롤백 유지',
        invariantText:
          'TuiAltScreen은 새 너비 16으로 Component.render(16)을 다시 호출해 대체 화면의 각 행을 절대 좌표로 덮어씁니다. Pi를 종료해도 기본 화면의 기존 기록은 그대로 보존됩니다.',
      },
      overwidthRegularFrame1: {
        bytesHint: 'DOC ≠ CODE #15: 1프레임은 너비 검사를 건너뛰고 25컬럼을 그대로 출력!',
        invariantText:
          'DOC ≠ CODE #15 (1프레임): TuiMainScreen의 너비 단언은 diff 경로(tui-main-screen.ts:517)에만 존재합니다. 첫 전체 프레임(규칙 1)과 전체 다시 그리기에서는 너비를 검사하지 않아 25컬럼 너비 초과 행이 1프레임에서 조용히 통과합니다!',
      },
      overwidthRegularFrame2: {
        ansiOutput:
          'CRASH → pi-tui-crash.log 기록 후 stop() 호출\nError: 렌더링된 3번 행이 터미널 너비를 초과했습니다 (25 > 20).\n  at TuiMainScreen.doRender (tui/tui-main-screen.ts:517)',
        bytesHint: 'DOC ≠ CODE #15: 2프레임 diff 경로에서 크래시 발생!',
        invariantText:
          'DOC ≠ CODE #15 (2프레임): diff 경로(규칙 8)에 진입하자마자 TuiMainScreen이 모든 행의 visibleWidth를 검사합니다. 25 > 20을 감지하면 pi-tui-crash.log를 남기고 TUI를 중단한 뒤 예외를 던집니다! 반드시 truncateToWidth()를 사용하고 regular 모드에서 테스트하세요.',
      },
      overwidthAlt: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[3;1H\\u001b[2K12345678901234567890\\u001b[0m\\u001b]8;;\\u0007\\u001b[?2026l"  // 마지막 5컬럼 "OVER!"는 sliceByColumn이 조용히 잘라냄',
        bytesHint: 'DOC ≠ CODE #15: TuiAltScreen이 조용히 잘라내 두 프레임 모두 오류 없음',
        invariantText:
          'DOC ≠ CODE #15 (기본 fullscreen 모드): Pi는 기본적으로 TuiAltScreen을 활성화하며 sliceByColumn으로 25컬럼 너비 초과 행을 20컬럼으로 조용히 잘라냅니다(tui-alt-screen.ts:1692). 이 때문에 컴포넌트 너비 초과 버그가 가려졌다가 사용자가 tuiMode: "regular"로 전환하는 순간 크래시가 발생합니다!',
      },
      shrinkRegularClear: {
        ansiOutput:
          '"\\u001b[?2026h\\u001b[2J\\u001b[H\\u001b[3Jalpha               \\u001b[0m\\u001b]8;;\\u0007\\r\\n…(남은 4행 다시 쓰기)…\\u001b[?2026l"',
        bytesHint: 'PI_CLEAR_ON_SHRINK=1 및 오버레이 없음 → 규칙 4 전체 다시 그리기 + CSI 3J',
        invariantText:
          'PI_CLEAR_ON_SHRINK=1(또는 terminal.clearOnShrink)이 켜져 있고 활성 오버레이가 없을 때 행 수가 줄어들면 장미색 규칙 4에 일치해 전체 다시 그리기와 스크롤백 삭제가 실행됩니다. 스위치를 꺼서 규칙 6의 부드러운 행 지우기와 비교해 보세요.',
      },
      shrinkRegularKeep: {
        bytesHint: 'PI_CLEAR_ON_SHRINK=0 → 규칙 6으로 초과 2행만 지움 (스크롤백 유지)',
        invariantText:
          'clearOnShrink가 꺼져 있으면 콘텐츠 축소가 규칙 6(only deleted lines changed)으로 처리됩니다. 커서를 새 끝 위치로 옮긴 뒤 \\r\\x1b[2K로 초과된 5, 6번 행만 차례로 지워 터미널 스크롤백 기록을 그대로 보존합니다.',
      },
      shrinkAlt: {
        bytesHint: '대체 화면에서 5, 6번 행만 지움',
        invariantText:
          'TuiAltScreen은 대체 화면에서 더 이상 쓰지 않는 5, 6번 행을 절대 좌표로 직접 지우므로 스크롤백 버퍼를 건드리지 않습니다.',
      },
    },
  },
}
