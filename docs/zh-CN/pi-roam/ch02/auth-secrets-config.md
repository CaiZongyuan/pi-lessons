---
title: "零 Cookie 令牌认证、Secrets 密钥库与双层策略"
---

<div class="section-kicker">PI ROAM / 2.2 · AUTH, SECRETS & POLICY</div>

# 零 Cookie 令牌认证、Secrets 密钥库与双层策略

---

个人智能体平台运行在 `127.0.0.1` 上，又可能通过反向代理或 Radius 暴露给手机与协作者，同时还要保管模型 API Key、OAuth 刷新令牌与外部服务密钥。Pi Roam 的安全体系围绕三条硬约束展开：**浏览器绝不使用 Cookie**、**Agent 绝不能碰触 Secrets 原文**、**设备级策略（Device Policy）在写入提交点原子强制执行**。

## 为什么彻底放弃 Cookie？

浏览器 Cookie 仅按主机名（Host）隔离而**不按端口隔离**。在同一台机器的 `localhost` 上运行多个本地开发服务时，Cookie 会跨端口泄漏并成为 CSRF 攻击面。因此，Pi Roam（`src/app.ts`、`src/web/page.tsx`、`plugins/sign-in/`）在浏览器端实行严格的**零 Cookie 令牌协议**：

1. **存储与标签页钉死**：登录成功后，不透明令牌存入 `localStorage`（键 `pi.sign-in`），并在每个标签页初始化时钉入该标签页的 `sessionStorage`（`pi-roam.page-sign-in`），避免多标签页切换身份互相污染。
2. **WebSocket 子协议鉴权**：连接 `/chord` 时，浏览器通过第二个 WebSocket 子协议携带令牌：`["pi-roam", "pi.token.<token>"]`；Server 握手回执仅回显 `"pi-roam"`。
3. **重连前校验与精准吊销**：断链重连前先用 `Authorization: Bearer <token>` 探测 `GET /_pi-roam/signed-in`；登出调用 `POST /_pi-roam/sign-out`，服务端通过 `SignInLinks`（`src/links.ts`）**仅关闭归属该次登录的活跃连接**，不影响同一用户的其他设备。
4. **两类 10 分钟一次性仅存哈希链接 vs 协作者邀请链接**：
   - **2 类 10 分钟一次性短效链接（服务端仅存密钥哈希，用完即焚）**：
     - Owner 登录链接：`/_pi-roam/sign-in/owner/`（本机一次性登录为 Owner）；
     - 绑定新设备链接：`/_pi-roam/sign-in/link/`（`plugins/sign-in/device-link.ts:36`，`DEVICE_LINK_MS = 10 * 60_000`，为同一用户绑定另一台设备，新生成会覆盖未使用的旧链接）。
   - **协作者邀请链接**（`/_pi-roam/invite/#<id>.<secret>`，`src/things/invites.ts:48`）：默认有效期 **7 天**（可配置 **1 分钟–90 天**，使用次数支持 **1 次到无限次**），密钥置于 URL Fragment `#` 后绝不进入 HTTP 请求日志或代理记录；与上面两类不同，服务端在校验哈希的同时**保留明文 `secret`**，以便拥有 Share 权限的成员日后随时重新复制链接。

当使用 `--host 0.0.0.0` 与 `--public-host` 部署在反向代理之后时，Chord 的 `createHttp` 会强制执行完整的 `Host` 白名单、Fetch-Metadata、`Origin` 与 CSP 基线，并将所有非回环请求按 HTTPS 安全上下文处理。

## Secrets 密钥库：加密隔离与外置主密钥

`plugins/secrets/` 负责保管所有敏感凭据（提供商 API Key、OAuth 令牌、外部系统密钥）：

- **存储方式**：密文使用 **AES-256-GCM** 加密后存于 Server 的 SQLite 表，并通过 Things 层的 `ThingRecords` / `ThingCleanups` 与对应 Thing 的生命周期原子绑定——删除一个模型提供商 Thing 时，关联密钥自动清理。
- **主密钥外置**：加密主密钥刻意存放在数据目录与备份范围**之外**——在 POSIX/通用路径下位于数据目录同级的单点隐藏目录 `<dirname(dataDir)>/.<basename(dataDir)>.secrets-key-<sha256(vault)>/key`（见 `plugins/secrets/file-vault.ts:208`，目录 `0700`、文件 `0600`），在 macOS 上支持托管于系统 Keychain（通过 `security` CLI 按需读取，不在内存常驻明文副本）；并支持导出 Crockford Base32 恢复密钥用于跨机迁移。
- **硬边界**：**Session Worker 与任何 Agent 工具都无法读取 Secrets**。模型调用等需要使用密钥的操作均由具备权限的服务端能力代为注入，Agent 永不接触明文凭据。

## 双层配置与不可绕过的 Device Policy

企业或共享设备常常需要限制某些插件来源、锁定工具默认值或禁用高危能力。Pi Roam 在 `src/config/` 中实现了严格的两层配置叠加：**Device Policy（高优先级）> Pi Config（用户配置）**。

| 配置层级 | 平台路径 | 归属与容错语义 |
| --- | --- | --- |
| **Device Policy**（管理员策略） | Linux `/etc/pi/<file>` + `<stem>.d/*.json`<br>macOS `/Library/Application Support/Pi/...` 与托管偏好 `com.earendil.pi`<br>Windows `HKLM\SOFTWARE\Policies\Pi\Policy` | Root/管理员所有；**解析失败时 Fail-Closed**（直接拒绝启动，绝不降级放行） |
| **Pi Config**（用户配置） | `<config>/pi.json`、`mcp.json`、`models.json`、`keybindings.json` | 用户所有；面向 Nix / `home-manager` 只读挂载友好（代码明确不对其执行 `chmod`） |

Device Policy 提供两类在运行时层层兜底的约束：

- **`policy.restrict`**：针对特定 Thing Kind 或 Interface 声明 `make` / `allow` / `deny` 规则，控制谁能创建或启用哪些能力。
- **`policy.value` + `lock: true`**：对 Global 中预置的 Seed Kind 施加锁定值。该锁一方面在 Things 继承求值中**穿透一切隐藏开关与 Quiet Place**，另一方面由 `checkLocks` 嵌入 Chord 存储事务的 `tx.check`——任何试图修改锁定值的写操作都在 SQLite 提交前被原子拒绝。

> **这对你意味着什么：**
> - 本地打开多个开发服务器时，不必担心 `localhost` Cookie 串站导致 Pi 会话被劫持。
> - 备份 `<data>` 目录不会泄露明文 Secrets，因为主密钥独立存放；同理，恢复备份时请同时妥善保管 Crockford Base32 恢复密钥。

> 来源：`apps/roam/src/app.ts`、`apps/roam/src/links.ts`、`apps/roam/src/config/`、`apps/roam/plugins/sign-in/`、`apps/roam/plugins/secrets/`、`apps/roam/plugins/public-address/`
