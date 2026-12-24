---
title: "容器化与 Gondolin 微型虚拟机隔离"
---

<div class="section-kicker">PI / 8.3 · CONTAINERIZATION & GONDOLIN</div>

# 容器化与 Gondolin 微型虚拟机隔离

---

在第 7.2 节（早期 `v1.0.4` 安全模型）中曾介绍过基于 `@anthropic-ai/sandbox-runtime` 的宿主机 OS 沙箱示例。在 **`v1.5.0`** 中，官方彻底**移除了 `examples/extensions/sandbox/`**，并在 `packages/coding-agent/docs/containerization.md` 中将隔离实践收敛为四套边界清晰、各司其职的容器与微型虚拟机方案。

## 为什么放弃宿主机 OS 沙箱示例？

宿主机级进程沙箱依赖各操作系统的差异化规则（Seatbelt / Bubblewrap），配置脆弱，且容易给使用者制造“环境变量里的 API Key 已被隔离”的错觉。`v1.11.0` 官方文档明确建议：**如果需要硬隔离，直接隔离整个进程或把工具执行放进真正的 Linux 微型虚拟机。**

## 四种官方隔离方案矩阵

| 方案 | 隔离粒度 | 凭据边界 | 核心命令 / 实现位置 | 适用场景 |
| --- | --- | --- | --- | --- |
| **1. 原生 Docker** | 整个 `pi` 进程跑在容器内 | 容器内独立挂载具名卷 `pi-agent-home`（**严禁直接绑定宿主机 `~/.pi/agent`**） | 基于 `node:24-bookworm-slim` 构建 `Dockerfile.pi`，`npm install -g --ignore-scripts @earendil-works/pi-coding-agent` | 通用开发隔离、CI 批处理与可复现环境 |
| **2. Docker Sandboxes** | 容器沙箱 + 宿主机代理 | **强凭据隔离**：真实密钥留在宿主机代理，经 `sbx secret set` / `sbx secret set-custom` 在出站请求时动态注入 | `sbx run --kit "docker.io/sbx/pi-kit:latest" pi` | 既要隔离本地文件系统、又绝不想把 API Key 放进智能体可见环境变量 |
| **3. NVIDIA OpenShell** | 策略驱动沙箱（FS / 进程 / 网络 / 凭据全受控） | 由策略与远端网关显式控制，文件通过 `upload` / `download` 显式进出 | `openshell sandbox create --name pi-sandbox --from pi -- pi` | 企业级强网络白名单与细粒度出站审计 |
| **4. Gondolin 微型虚拟机扩展** | **工具级隔离**：`pi` 留在宿主机，内置工具委派至本地 QEMU Linux Micro-VM | **非环境变量凭据边界**（继承宿主机环境变量）；但内核、文件系统与进程空间完全 VM 隔离 | `packages/coding-agent/examples/extensions/gondolin/`（`@earendil-works/gondolin@0.14.0`，Node `>= 23.6` + QEMU） | 需要宿主机完整 TUI/扩展体验，同时隔离高风险 `bash` 与文件改动 |

## Gondolin Micro-VM 扩展的真实边界

理解 Gondolin 扩展（`examples/extensions/gondolin/`）最关键的是区分**哪些操作进了 VM，哪些仍留在宿主机**：

- **进入微型虚拟机（将当前 `cwd` 挂载为 `/workspace`）**：`read`、`write`、`edit`、`bash`、`grep`、`find`、`ls` 七大内置工具以及交互式 `!` Shell 命令。
- **留在宿主机**：`pi` 主进程本身、TUI 界面、模型网络请求，以及**其他第三方扩展自己注册的工具**（它们并不会自动路由进 Gondolin VM）。

> **易踩的坑**
> Gondolin 扩展在文档中被明确警告：**不要把它当成环境变量密钥的隔离墙**（VM 继承宿主机环境配置），也不要以为装上它就能自动框住所有第三方扩展的宿主机副作用。如果你的威胁模型包含“防提示词注入窃取 API Key”，应选择 **Docker Sandboxes（宿主机代理替换密钥）**、**NVIDIA OpenShell**，或采用 **Pi Roam 的 Server Secrets Vault + 隔离 Worker 架构**。

> 来源：`packages/coding-agent/docs/containerization.md`、`packages/coding-agent/examples/extensions/gondolin/`、`packages/coding-agent/CHANGELOG.md`（v1.5.0）
