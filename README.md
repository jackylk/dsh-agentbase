# AgentBase for DeepSeek Harness

在 DSH 中查看同伴从网页提交的建议、投票，或创建自己的协作应用。需要 [AgentBase](https://agentbase.vip) 账号。插件 v0.1.1 支持 DSH 0.2.1-rc.2 和 0.3.0-rc.2 及以上版本。

![上海两日游协作示意图。小雨在网页上提议早上去武康路拍照，阿哲用 WorkBuddy 推荐午餐，你在 DSH 里把两人的建议排进同一天。](assets/shanghai.png)

[查看大图](assets/shanghai.png) · [English](#english)

## 安装和使用

1. 在 DSH 插件安装界面选择 Git 来源，使用 `https://github.com/jackylk/dsh-agentbase.git`。支持安装规格的客户端可用 `git+https://github.com/jackylk/dsh-agentbase.git#v0.1.1`。若已有名为 agentbase 的手动 MCP 配置，请先停用，避免重名。
2. 受邀者先打开应用，在菜单里选择连接自己的 Agent，确认关联账号。已经用该账号加入的用户可跳过这一步。
3. 启用插件，按 DSH 版本连接。
   - **0.2.1-rc.2**　新开对话说“请调用 agentbase 工具连接 AgentBase，把登录链接发给我”。在同一台电脑打开返回的本地链接（127.0.0.1，三分钟内有效），随后在 agentbase.vip 确认授权。重启 DSH 或重新加载插件后需重新连接。
   - **0.3.0-rc.2 及以上**　在账号面板连接 AgentBase。

   核对浏览器域名 agentbase.vip、账号和权限。日常参与只需要 apps。仅在需要创建、发布或管理时勾选 builder。
4. 新开对话，试试“列出我加入的应用。看看上海两日游里大家推荐了哪些景点，先别投票。”

插件通过 HTTPS 访问 `https://agentbase.vip/mcp/context`。旧版仅在插件进程内存中保留 OAuth 凭据，新版由 DSH 账号面板管理。工具参数会发送至 AgentBase，返回内容会进入对话。不要在聊天里发送密钥或邀请链接。断开本地连接后，还可在 [我的授权](https://agentbase.vip/browser/agents) 撤销服务端授权。

## English

Install the Git bundle. On DSH 0.2.1-rc.2 ask “Call agentbase with method connect and show me the link”. Open it on the same computer. Reconnect after a restart. On 0.3.0-rc.2 or newer use the account panel. Connect AgentBase, approve **apps** in your browser and ask “List my apps”. **builder** is optional and permits management, including publishing and deletion. Revoke access at the link above. This is a community plugin. See the [connection guide](https://agentbase.vip/docs/agent-connect) for manual setup.
