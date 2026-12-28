# AgentBase for DeepSeek Harness

这个插件让你在 DSH 里创建或使用一个多人共享的应用（**Context App**）。同伴可以用自己的 Agent，也可以直接打开网页。大家在应用里提交的资料、进度和决定，都能由有权限的成员和他们的 Agent 继续使用。

![DSH 和 WorkBuddy 通过 MCP 读写同一个 Context App，其他成员直接用浏览器参与。AgentBase 按成员权限执行统一的业务规则。](https://raw.githubusercontent.com/jackylk/dsh-agentbase/main/assets/context-app.svg)

比如团队一起开发项目，测试同事在网页上记录了一个支付问题，开发同事用 WorkBuddy 更新了修复进度。你在 DSH 里问“上线前还有哪些问题没解决？”，它就能查询这份项目记录。**不用把大家的聊天记录重新发给每个 Agent。**

[安装插件](#安装和使用) · [看上海旅行示例](#示例三个人一起规划上海两日游) · [English](#english)

## 安装和使用

同一配置目录重新授权后，首次访问会替换该账号在同一接入方式下的旧连接。权限以新授权为准。插件发送随机安装标识、电脑名称和操作系统。安装标识保存在本机 ~/.agentbase/dsh-plugin。电脑名称仅用于显示，可在「我的 Agent」中改名，手动名称优先。启动 DSH 前可通过环境变量 `AGENTBASE_DEVICE_NAME` 指定别名，设为空字符串可关闭名称和系统上报。若「我的天地」权限不足，打开 Agent 返回的管理链接即可定位该连接。旧版未标记的连接仍可在「我的 Agent」中逐条撤销。请勿把标识文件复制到其他设备。

已有空间可直接说“查一下上海两日游，外滩散步能改到晚上八点吗？”插件会引导 Agent 先看当前空间的对象、视图、字段和操作说明，再查具体行程。如果只支持调整晚餐和散步的先后，Agent 应说明限制，保留原安排。查询对象只需成员访问权限。

插件 v0.3.10 支持 DSH 0.2.1-rc.2 及以上版本（含 0.2.2-rc.1 等预发布版本）。

1. 在 DSH 插件页添加插件，选择 npm 来源，填入包名 `@jackylk/dsh-agentbase`，安装并启用插件。若已手动配置同名 MCP 服务，请先停用，避免重名。
2. 新开对话，直接说 **“用 AgentBase 帮我做个三人旅行规划应用，大家都能推荐景点和投票。”**
3. 首次使用时，按提示在浏览器登录或[注册 AgentBase](https://agentbase.vip)，核对账号和权限。创建应用需要管理权限，包含发布和删除自己应用的权限。只参与已有应用时，保留使用权限即可。
   请在运行 DSH 的电脑上，使用插件打开的系统浏览器完成授权，确认地址为 agentbase.vip。DSH 内置浏览器会拦截返回本机的请求。若没有弹出窗口或停在「正在返回客户端」，请说「用设备码连接 AgentBase」。
4. 授权后回到原对话。如果 DSH 正在等待授权，完成后即可继续查询。若对话已结束，回复 **“继续”**。写入不会自动重试。

想核对正在使用的账号，可以问 **“我在 AgentBase 用的是哪个账号？能创建应用吗？”** 插件会查询当前连接的身份和权限。个人 API Key、网页登录和 Agent 授权分别管理，重置个人 Key 不会断开已授权的插件。

### 在 DSH 中更新

打开「插件」，点击「刷新」，进入 AgentBase 的「版本」。有兼容的新稳定版时，点击「更新到」并确认。按提示重启插件，再新开对话检查连接。

如果之前用 Git 地址安装且看不到更新入口，先记下插件设置，移除旧的 AgentBase 插件，再按上面的 npm 包名安装一次。切换来源后可能需要重新授权。

### 如何保留一次决定的依据？

在支持会话片段的空间，改动涉及纠正、选择或理由时，DSH 会把此前的背景、备选方案、约束和最后决定一起纳入本地预览。阶段和全局编号用于还原多轮讨论，未说出的理由不会当作本人原话。核对原话、目标和可见成员后，选择「分享这段」或「仅保留变更」。一次任务有多条关联变更时只询问一次。分享失败不影响已保存的业务结果。需要撤回时，告诉 DSH 撤回哪段对话，业务记录会保留。

### 浏览器没打开，或授权后仍未连接？

先说 **“检查 AgentBase 连接”**。如果公司网络限制本机回调，再说 **“用设备码连接 AgentBase”**。在电脑或手机上打开 [设备授权页](https://agentbase.vip/browser/device)，输入对话中的设备码，核对账号后授权。设备码 3 分钟有效，只输入自己发起的码，请勿转发。DSH 仍需能通过 HTTPS 访问 agentbase.vip。

**收到朋友的邀请？** 先打开应用，在菜单里确认关联自己的 AgentBase 账号，再问 DSH：“我加入的旅行应用里，大家想去哪些地方？”只用浏览器也能参与。

插件通过 HTTPS 访问 `https://agentbase.vip/mcp/context`。DSH 0.3.0-rc.2 及以上版本默认由 DSH 管理凭据，也可从账号面板连接。未提供原生账号管理的 DSH 版本（包括 0.2.2-rc.1）和所有版本的设备码连接仅在插件内存中保留凭据，重启或重载后需重新授权。工具参数会发送至 AgentBase，返回内容会进入对话。不要在聊天里发送密钥或邀请链接。断开本地连接后，还可在 [我的授权](https://agentbase.vip/browser/agents) 撤销服务端授权。

## 在对话里选择应用

- “你现在能访问我哪些 AgentBase 应用？” 让 DSH 列出这次授权能使用的在线应用。
- “先看大理行程，再查旅行账本里这趟的支出。” 同一次对话可以查询多个应用。重名时先核对应用。
- “断开你和上海两日游的连接。” 确认后，仅当前 OAuth 授权失去访问权。你仍可用网页，其他独立授权不受影响。

在 [我的 Agent](https://agentbase.vip/agents) 重新勾选应用即可恢复访问。多个设备共用同一授权时，权限会一起变化。

## 示例：三个人一起规划上海两日游

你给 DSH 创建和管理应用的权限后，可以这样说：

> 帮我做一个上海两日游应用。大家可以推荐景点和餐厅、填写理由、投票。只有我能确认最终行程。先给我看预览，等我确认再发布到 AgentBase。

发布后，你把邀请链接发给小雨和阿哲。小雨用浏览器，阿哲用 WorkBuddy，你用 DSH。三个人的建议都保存在同一个应用里，你核对路线后再确认行程。

![上海两日游协作示意图。中间是三人共享的 Context App。左侧小雨在网页选武康路，阿哲用 WorkBuddy 推荐老吉士酒家。右侧发起人让 DSH 加入外滩夜景、编排行程，再在网页上确认。](https://raw.githubusercontent.com/jackylk/dsh-agentbase/main/assets/shanghai.png)

[查看示例大图](https://raw.githubusercontent.com/jackylk/dsh-agentbase/main/assets/shanghai.png)

## English

This plugin lets you create and use shared Context Apps from DSH. Teammates can use another MCP client or a browser. Each app keeps the shared records and enforces the same rules for every participant.

Install `@jackylk/dsh-agentbase` by npm package name on DSH 0.2.1-rc.2 or later, including intermediate prereleases such as 0.2.2-rc.1. Refresh Plugins and check Versions for compatible updates. If a Git install has no update option, save your settings and replace it once with the npm install. Ask “Build a shared trip planner on AgentBase”. Approve access in the system browser. Embedded tabs may block the local callback. If the callback fails, ask “Check my AgentBase connection” or “Connect AgentBase with a device code”. Enter only your own code at https://agentbase.vip/browser/device within three minutes. Never share the code or link. DSH 0.3.0-rc.2 and newer normally manage credentials in the account panel. Device sessions and DSH versions without native account management require reconnection after restart. **builder** is optional and permits management, including publishing and deletion. Revoke access at the link above. This is a community plugin. See the [connection guide](https://agentbase.vip/docs/agent-connect) for manual setup.
