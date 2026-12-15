# AgentBase for DeepSeek Harness

在 DSH 中查看同伴从网页提交的建议、投票，或创建自己的协作应用。需要 [AgentBase](https://agentbase.vip) 账号及支持 MCP OAuth 和账号面板的 DSH（目标版本 0.3.0-rc.2 及以上）。

![上海两日游协作示意图。小雨在网页上提议早上去武康路拍照，阿哲用 WorkBuddy 推荐午餐，你在 DSH 里把两人的建议排进同一天。](assets/shanghai.png)

[查看大图](assets/shanghai.png) · [English](#english)

## 安装和使用

1. 在 DSH 插件安装界面选择 Git 来源，使用 `https://github.com/jackylk/dsh-agentbase.git`。支持安装规格的客户端可用 `git+https://github.com/jackylk/dsh-agentbase.git#v0.1.0`。若已有名为 agentbase 的手动 MCP 配置，请先停用，避免重名。
2. 受邀者先打开应用，在菜单里选择连接自己的 Agent，确认关联账号。已经用该账号加入的用户可跳过这一步。
3. 启用插件，在账号面板连接 AgentBase。确认浏览器域名为 agentbase.vip，核对账号和权限。日常参与只需要 apps。仅在需要创建、发布或管理时勾选 builder。
4. 新开对话，试试“列出我加入的应用。看看上海两日游里大家推荐了哪些景点，先别投票。”

插件通过 HTTPS 访问 `https://agentbase.vip/mcp/context`。DSH 管理 OAuth 凭据。工具参数会发送至 AgentBase，返回内容会进入对话。不要在聊天里发送密钥或邀请链接。断开本地连接后，还可在 [我的授权](https://agentbase.vip/browser/agents) 撤销服务端授权。

## English

Install this Git bundle in a DSH build with MCP OAuth and the account panel. Connect AgentBase, approve **apps** in your browser and ask “List my apps”. **builder** is optional and permits management, including publishing and deletion. Revoke access at the link above. This is a community plugin. See the [connection guide](https://agentbase.vip/docs/agent-connect) for manual setup.
