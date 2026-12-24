---
title: "@earendil-works/pi-schema：无 eval 的 JSON Schema 编译器"
---

<div class="section-kicker">PI / 8.2 · @EARENDIL-WORKS/PI-SCHEMA</div>

# `@earendil-works/pi-schema`：无 `eval` 的 JSON Schema 编译器

---

在早期 `v1.0.4` 中，工具参数定义与校验依赖 TypeBox + Ajv：但在 Cloudflare Workers、严格 CSP 浏览器扩展、以及禁用字符串动态编译（`--disallow-code-generation-from-strings`）的安全环境里，依赖 `new Function` / `eval` 的传统校验器根本跑不起来；同时为海量 MCP 工具与 Chord 契约加载完整 TypeBox 运行时也会带来显著包体与内存开销。`v1.5.0` 引入的 **`@earendil-works/pi-schema`** 彻底解决了这一痛点。

## 核心设计：编译为纯闭包，零运行时依赖

`packages/schema/` 实现了一个 **零运行时依赖、gzip 后仅 8.5 KB** 的 JSON Schema Draft 2020-12 与 Draft 7 编译器，通过了官方 JSON-Schema-Test-Suite 的 **2,222 / 2,223** 项核心测试（Draft 2020-12：1,297/1,298；Draft 7：925/925；Format：895/895）。

| 模块文件 | 核心能力 | 工程取舍 |
| --- | --- | --- |
| `compiler.ts` · `checks.ts` | `compile(schema, options?)` 一次性把 Schema 编译为嵌套的纯 JS 闭包函数 | **零 `eval` / 零 `new Function`**，可在严格 CSP 与边缘 Worker 运行；典型 `read` 工具校验仅 **`31 ns`**，嵌套标签联合仅 **`411 ns`** |
| `validator.ts` | 暴露 `check(v)`（极速布尔守卫）、`errors(v)`（首次失败时才懒编译 JSON Pointer 诊断器）、`validate(v)`（无强转返回 `{ ok, value \| errors }`，`v1.5.1`） | 热路径（合法参数）零额外对象分配 |
| `coerce.ts` | `compile(schema, { coerce: true })` 提供结构共享的 `coerce(v)` 与三阶段 `parse(v)` | 三阶段兼容强转：(1) 剥离可选 `null` → (2) TypeBox 1.3.27 `Value.Convert` 规则 → (3) Ajv 风格按 `type` 基础强转 |
| `builders.ts` | `str`、`num`、`int`、`bool`、`nul`、`unknown`、`lit`、`oneOf`、`obj`（默认封闭，`{ open: true }` 放开）、`opt`、`arr`、`tuple`、`map`、`union`、`nullable`、`bytes`（`Uint8Array`）、`bigint`、`unsafe<T>`、`recursive<T>` | 带 `lit()` 判别字段的对象 `union` 编译为 O(1) 标签分发 |
| `typebox-static.ts` | 提供 `Static<T>` 零依赖结构类型推导，直接兼容 TypeBox 1.x Schema 类型 | 无需安装 `typebox` 即可在 TS 层推导既有工具参数类型 |
| `checks.ts` (`equal`) | `equal(a, b)` 作为 TypeBox `Value.Equal` 的直接替代 | 消除全仓库最后几处对 `typebox/value` 的依赖 |

### 面向 MCP 与不规范外部 Schema 的关键选项

外部 MCP 服务器经常下发带有悬空 `$ref` 或老旧 Draft 7 语法的工具定义。`compile()` 为此提供了针对性选项：

- **`draft: "2020-12" | "7"`**：同时覆盖现代与遗留协议。
- **`unresolvedRefs: "throw" | "reject"`**：设为 `"reject"` 时，把无法解析的 `$ref` 编译为返回 `false` 的闭包而不是在加载阶段直接抛错崩溃——这对防止单个坏 MCP 工具搞挂整个会话至关重要。
- **可选格式校验 `@earendil-works/pi-schema/formats`**：将 `url`、`json-pointer-uri-fragment` 等正则格式检查拆为独立子入口，核心路径不背负冗余体积。

## 全仓库迁移与 `coding-agent` 扩展兼容层

从 `v1.5.0` 开始，`pi-ai`、`pi-agent-core`、`pi-durable`、`pi-mcp` 与 `chord` 全部**从运行时依赖中移除了 `typebox`**，`Tool<TParameters extends object>` 与 `AgentTool` 全面切换至 `pi-schema`。

那么大量已有的第三方 `coding-agent` 扩展（它们仍写着 `import { Type } from "@earendil-works/pi-ai"`）怎么办？

Pi 在 `packages/coding-agent/src/core/extensions/virtual-modules.ts` 中设立了虚拟模块桥接层 **`pi-ai-extension-view.ts`**：

- 扩展代码导入 `@earendil-works/pi-ai` 时，虚拟模块透明重导出 `@earendil-works/pi-ai/compat` 以及内置的 `typebox` `Type` / `Static` / `TSchema` 与 TypeBox 风格的 `StringEnum`，确保旧扩展零改动继续运行；
- **边界提示**：尽管旧扩展还能用 `Type.Object(...)` 构造 Schema，**运行时参数校验已经完全经由 `pi-schema` 执行**，因此 TypeBox 专有、不属于标准 JSON Schema 的特性（如 `Type.Refine`、`Type.Codec`、`Format.Set`）不再对工具参数生效。

> **这对你意味着什么：**
> - 编写新的 Pi Durable、Chord 或 Pi Roam 工具与契约时，直接从 `@earendil-works/pi-schema` 导入构造器，既能获得完整的 TypeScript 静态推导，又能在浏览器、QuickJS 与 Cloudflare Workers 中无障碍运行。
> - 迁移旧 `coding-agent` 扩展时，检查是否依赖了 `Type.Refine` 或自定义 `Type.Codec`，若有则改用标准 JSON Schema 约束或在 `execute()` 中做业务校验。

> 来源：`packages/schema/src/compiler.ts`、`packages/schema/src/validator.ts`、`packages/schema/src/coerce.ts`、`packages/schema/src/builders.ts`、`packages/schema/src/typebox-static.ts`、`packages/coding-agent/src/core/extensions/virtual-modules.ts`
