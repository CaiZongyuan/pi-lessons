---
title: 参与翻译与共建
---

<div class="section-kicker">PI 技术文库 · 协作规范</div>

# 参与翻译与共建

Pi 技术文库采用 [MIT 许可](https://github.com/CaiZongyuan/pi-lessons/blob/main/LICENSE) 开源。欢迎任何形式的贡献：**补充更多语言翻译**、**跟进最新 Pi 源码对齐**、**完善 Zero-to-Hero 案例**或**新增 `@ui-sdk/vue` 交互实验室**。

## 四步新增一种语言

1. **添加界面文案**：编辑 `docs/.vitepress/theme/lib/i18n.ts`（将语言代码加入 `SiteLocale`、`normalizeLocale()` 与 `MESSAGES`），按需补充 `glossary.ts` 与 `ZeroToHeroEvolutionLab.vue`。
2. **注册 VitePress Locale**：在 `docs/.vitepress/config.mts` 的 `locales` 中注册新语言的导航、侧边栏与页脚文案。
3. **创建本地化页面**：在 `docs/<locale>/` 下建立 `index.md`、`changelog.md`、`contributing.md` 及三本书的 `index.md` 与 `zero-to-hero.md`（以及更多深读章节）。
4. **同步多语言 README**：在仓库根目录添加 `README.<locale>.md` 并在顶部语言切换栏补上链接。

> **翻译与校对原则**
> 代码标识符、文件路径、CLI 标志与协议常量请保留英文原名（如 `runLoop`、`SIGKILL`、`tx.check`、`Rule (c)`、`pi-env hold`）；保留真实的源码路径引用，并延续“先看痛点与故障 → 再看最小代码解 → 实验室验证”的渐进叙事节奏。

## 提交 PR 前的本地校验

```sh
pnpm install --frozen-lockfile
pnpm prepare:figures
pnpm check:assets
pnpm typecheck
pnpm test
PI_PAGES_BASE=/pi-lessons/ pnpm build
PI_PAGES_BASE=/pi-lessons/ pnpm test:e2e
```

## Commit 与 PR 规范

所有 Commit 信息与 PR 标题均请使用 **英文 Conventional Commits**（如 `feat(i18n): add French Zero-to-Hero edition`、`docs(pi-durable): align Ch 06 with Pi v1.12.0`），并同步更新 `CHANGELOG.md` 与站内更新日志。完整英文协作指南见 [`CONTRIBUTING.md`](https://github.com/CaiZongyuan/pi-lessons/blob/main/CONTRIBUTING.md)。
