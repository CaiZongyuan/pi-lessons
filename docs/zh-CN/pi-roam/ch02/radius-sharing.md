---
title: "通过 Radius 的跨网共享与通道绑定认证"
---

<div class="section-kicker">PI ROAM / 2.3 · RADIUS SHARING</div>

# 通过 Radius 的跨网共享与通道绑定认证

---

“一人一台 Pi”意味着服务器跑在你自己的笔记本或台式机上，但你仍希望在手机上随时查看进度，或把某个项目工作区分享给同事协同对话。Pi Roam 通过可选插件 **`plugins/radius/`** 对接 Radius 托管中继（主机协议 **`pi-server.host.v6`**，取代了 `p2` 的 v5），在不开放公网端口、也不把权限决策权交给云端的前提下，实现跨网安全接入。

## 两条核心不变量

在 `apps/roam/docs/radius-sharing.md` 中，Pi Roam 与 Radius 之间的边界被压缩为两条不可违背的规则：

### 规则一：Pi 裁决，Radius 仅作镜像（Pi Decides, Radius Mirrors）

Pi Roam 是唯一权限真相源（Source of Truth）。云端中继不维护独立的 ACL 逻辑，而是由 Pi 在权限变更时整表推送当前可访问集合：

```text
PUT /v1/servers/:id/access
{
  "users": [...],
  "admissions": [...]
}
```

主机协议 `pi-server.host.v6` 在连接建立时返回 `x-radius-origin` 与 `x-radius-join-url`。如果中继侧出现任何未在 Pi 授权集合内的请求，网关层直接拦截；即便请求放行到 Pi，Pi 自身的 World 引擎仍会做最终准入裁决。

### 规则二：通道身份绑定（Channel-Bound Sign-In）

通过中继转发进来的连接，除了携带 Pi 的登录令牌外，还由中继在传输通道头上标注了经过云端校验的 Radius 身份分类：

| 通道身份类型 | 含义与校验规则 |
| --- | --- |
| `owner` | Pi 拥有者本人经 Radius 接入；令牌必须归属 Owner |
| `user` | 已加入的实名 Radius 用户；令牌必须与该通道的 `user` 身份一致 |
| `admission` | 经匿名邀请准入的访客通道；仅接受对应 `admission` 记录绑定的令牌 |
| `joining` / `joiningUser` | 正在兑换一次性邀请链接的初始握手态 |

**关键防劫持效果**：即使攻击者设法窃取了某个用户的 `pi.token`，也无法通过另一条 Radius 通道或匿名通道复用该令牌——服务端在认证环节强制校验**令牌主体与当前通道声明的 Radius 身份完全一致**。

## 匿名邀请兑换的原子换票

当拥有者把某个工作区的邀请链接发给未注册 Radius 账号的外部协作者时，系统必须同时完成两件事：在 Radius 边缘层发放访客准入票据，以及在 Pi 本地为该访客铸造绑定身份的登录令牌。

Pi Roam 在单次邀请兑换响应上附加响应头 **`x-radius-admit: <id>`**，由 Radius 边缘代理在转发该响应时原子性地种下边缘准入凭据并与响应体里的 Pi 令牌一同送达浏览器，避免了“边缘放行了但令牌没铸成”或“令牌铸成了但边缘拦住下一跳”的半成功状态。

## 零耦合边界：三个 Chord 注册表 + 一个 Things 本地对象

Pi Roam 刻意保证**核心底座与 `plugins/sign-in` 对 Radius 一无所知**——卸载或禁用 `plugins/radius` 后，本地 Pi 照常工作，不会残留任何硬编码分支。两者仅通过四个抽象契约解耦（3 个 Chord 注册表 + 1 个 Things 层的 `local` 对象）：

1. **`PublicAddresses`（Chord 注册表）**：登记可供外部访问的公网入口（可由 `plugins/radius` 或自建反代插件 `plugins/public-address` 贡献）。
2. **`PiRelays`（Chord 注册表）**：登记活跃的中继隧道实例与状态。
3. **`RelayedIdentities`（Chord 注册表）**：让外部中继插件校验并绑定入站连接的通道身份。
4. **`RolePersons`（Things 层 `local` 对象，`src/things/contract.server.ts:1224`）**：并非注册表，而是由 World 驱动的本机实时对象，按工作区持续汇报该子树下拥有角色的人员列表，供 `plugins/radius` 计算并同步 `PUT /v1/servers/:id/access` 镜像集合。

代码仓库甚至专门维护了一份边界守护测试 **`apps/roam/test/radius-boundary.test.ts`**，在 CI 中持续验证底座与其他插件没有偷偷直接导入 `plugins/radius`。

> **这对你意味着什么：**
> - 远程访问自己的 Pi 无需配置内网穿透或把 API Key 上传到云端：密钥与 SQLite 数据始终留在本机，Radius 只是一层可替换的加密转发与边缘门禁。
> - 如果你有自建 Tailscale / Cloudflare Tunnel / Nginx 反代，只需按同样三个注册表与 `RolePersons` 本地对象接入，就能获得与 Radius 同等地位的公网入口支持。

> 来源：`apps/roam/docs/radius-sharing.md`、`apps/roam/plugins/radius/`、`apps/roam/test/radius-boundary.test.ts`
