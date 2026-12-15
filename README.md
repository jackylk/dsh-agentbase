# AgentBase for DeepSeek Harness

这个插件让你在 DSH 里创建或使用一个多人共享的应用（**Context App**）。同伴可以用自己的 Agent，也可以直接打开网页。大家在应用里提交的资料、进度和决定，都能由有权限的成员和他们的 Agent 继续使用。

![DSH 和 WorkBuddy 通过 MCP 读写同一个 Context App，其他成员直接用浏览器参与。AgentBase 按成员权限执行统一的业务规则。](assets/context-app.svg)

比如团队一起开发项目，测试同事在网页上记录了一个支付问题，开发同事用 WorkBuddy 更新了修复进度。你在 DSH 里问“上线前还有哪些问题没解决？”，它就能查询这份项目记录。**不用把大家的聊天记录重新发给每个 Agent。**

[安装插件](#安装和使用) · [看上海旅行示例](#示例三个人一起规划上海两日游) · [English](#english)

## 安装和使用

插件 v0.1.3 支持 DSH 0.2.1-rc.2 和 0.3.0-rc.2 及以上版本。

1. 在 DSH 插件页选择 Git 来源，填入 `https://github.com/jackylk/dsh-agentbase`，安装并启用插件。若已手动配置同名 MCP 服务，请先停用，避免重名。
2. 新开对话，直接说 **“用 AgentBase 帮我做个三人旅行规划应用，大家都能推荐景点和投票。”**
3. 首次使用时，按提示在浏览器登录或[注册 AgentBase](https://agentbase.vip)，核对账号和权限。创建应用需要管理权限，包含发布和删除自己应用的权限。只参与已有应用时，保留使用权限即可。
   - **DSH 0.2.1-rc.2**　在运行 DSH 的电脑上点击「登录并授权 AgentBase」，确认打开的是 agentbase.vip。链接三分钟内有效。授权后浏览器会短暂访问本机回调地址，将结果交给插件。重启 DSH 或重新加载插件后需重新授权。
   - **DSH 0.3.0-rc.2 及以上**　在插件账号面板选择「连接 AgentBase」。
4. 授权后回到原对话。如果 DSH 正在等待授权，完成后即可继续查询。若对话已结束，回复 **“继续”**。

**收到朋友的邀请？** 先打开应用，在菜单里确认关联自己的 AgentBase 账号，再问 DSH：“我加入的旅行应用里，大家想去哪些地方？”只用浏览器也能参与。

插件通过 HTTPS 访问 `https://agentbase.vip/mcp/context`。旧版仅在插件进程内存中保留 OAuth 凭据，新版由 DSH 账号面板管理。工具参数会发送至 AgentBase，返回内容会进入对话。不要在聊天里发送密钥或邀请链接。断开本地连接后，还可在 [我的授权](https://agentbase.vip/browser/agents) 撤销服务端授权。

## 示例：三个人一起规划上海两日游

你给 DSH 创建和管理应用的权限后，可以这样说：

> 帮我做一个上海两日游应用。大家可以推荐景点和餐厅、填写理由、投票。只有我能确认最终行程。先给我看预览，等我确认再发布到 AgentBase。

发布后，你把邀请链接发给小雨和阿哲。小雨用浏览器，阿哲用 WorkBuddy，你用 DSH。三个人的建议都保存在同一个应用里，你核对路线后再确认行程。

![上海两日游协作示意图。中间是三人共享的 Context App。左侧小雨在网页选武康路，阿哲用 WorkBuddy 推荐老吉士酒家。右侧发起人让 DSH 加入外滩夜景、编排行程，再在网页上确认。](assets/shanghai.png)

[查看示例大图](assets/shanghai.png)

## English

This plugin lets you create and use shared Context Apps from DSH. Teammates can use another MCP client or a browser. Each app keeps the shared records and enforces the same rules for every participant.

Install the Git bundle. Ask “Build a shared trip planner on AgentBase”. On DSH 0.2.1-rc.2 open the agentbase.vip sign-in link on the same computer and approve access. If the turn has ended, reply “Continue”. Reconnect after a restart. On 0.3.0-rc.2 or newer use the account panel. Connect AgentBase, approve **apps** in your browser and ask “List my apps”. **builder** is optional and permits management, including publishing and deletion. Revoke access at the link above. This is a community plugin. See the [connection guide](https://agentbase.vip/docs/agent-connect) for manual setup.
