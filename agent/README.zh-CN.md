# 日程 Agent 接口

本文档说明 AI agent 如何连接、操作和部署 Agentic Schedule Manager。

英文文档：[README.md](README.md)

## 连接方式

推荐的 agent 连接方式是本地 CLI：

```bash
npm run cli -- <command> --json
```

请在仓库根目录执行命令。始终传入 `--json`，这样 agent 可以收到稳定的响应 envelope：

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

CLI 会直接调用与 API 相同的领域服务和 SQLite 数据库。使用 CLI 时，不要求浏览器或服务端正在运行。

如果需要 MCP 集成，可以把每个 MCP tool 包装为一个 CLI 命令，并始终传入 `--json`。建议的 MCP 工具面记录在 [MCP.md](MCP.md)。可复用的 agent skill 记录在 [SKILL.md](SKILL.md)。

启动新的自主 agent 时，可以使用 [BOOTSTRAP_PROMPT.md](BOOTSTRAP_PROMPT.md)。该 prompt 会要求 agent 自行阅读仓库文档、验证 CLI、在自身 workspace 支持时安装或同步 MCP/skill 资源，并持续记录 git 审计信息。

## 面向 Agent 的部署方法

开发部署：

```bash
./start
```

Windows：

```bat
start.cmd
```

本地生产式部署：

```bash
npm install
npm run build
npm run start
```

验证 CLI 接口：

```bash
npm run cli -- health --json
```

验证完整 agent CLI 工作流：

```bash
npm run test -- tests/integration/cli.test.ts
```

需要关闭本地服务时：

```bash
./shutdown
```

Windows：

```bat
shutdown.cmd
```

## Agent 功能

agent 可以通过 CLI 安全操作以下计划资源：

- 事件：创建、列表、详情、更新、完成、重新打开、取消、删除。
- 待办：创建、列表、详情、更新、完成、重新打开、删除。
- 目标：创建、列表、详情、更新、完成、重新打开、删除。
- 复盘：设置、读取、清空。
- 聚合读取：读取日、周、月、年计划。
- 设置：读取和更新计划设置。
- 分类和标签：创建和列表。
- 数据操作：导入、导出、备份。

核心计划语义：

- 事件：固定日期 + 固定开始/结束时间。
- 待办：绑定日期但不要求固定时间块的弹性任务。
- 目标：日、周、月、年范围内的结果目标。
- 复盘：日、周、月、年范围内的回顾文本。

Scope key 格式：

- 日：`YYYY-MM-DD`，例如 `2026-07-14`。
- 周：ISO 周 key `YYYY-Www`，例如 `2026-W29`。
- 月：`YYYY-MM`，例如 `2026-07`。
- 年：`YYYY`，例如 `2026`。

## 命令示例

事件：

```bash
npm run cli -- event create --date 2026-07-14 --title "Doctor visit" --start 08:00 --end 09:00 --json
npm run cli -- event list --date 2026-07-14 --json
npm run cli -- event complete --id evt_x --json
npm run cli -- event cancel --id evt_x --json
```

待办：

```bash
npm run cli -- todo create --date 2026-07-14 --title "Buy batteries" --priority HIGH --json
npm run cli -- todo list --date 2026-07-14 --json
npm run cli -- todo complete --id todo_x --json
```

目标：

```bash
npm run cli -- goal create --scope daily --scope-key 2026-07-14 --title "Finish daily plan" --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Ship calendar improvements" --json
npm run cli -- goal complete --id goal_x --json
```

复盘：

```bash
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content "Kept fixed-time work separate from flexible todos." --json
npm run cli -- reflection get --scope daily --scope-key 2026-07-14 --json
```

聚合读取：

```bash
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- week get --scope-key 2026-W29 --json
npm run cli -- month get --scope-key 2026-07 --json
npm run cli -- year get --scope-key 2026 --json
```

数据操作：

```bash
npm run cli -- import tests/fixtures/import-plan.json --dry-run --json
npm run cli -- export --output data/exports/schedule-export.json --json
npm run cli -- backup --json
```

## 能力边界

agent 必须遵守以下边界：

- 用户没有提供固定日期、开始时间和结束时间时，不要创建事件。
- 不要为了让弹性任务出现在日历上而把它创建为事件。
- 不要静默解决或隐藏日程冲突。
- 不要把冲突事件静默转换成待办。
- 当用户请求含糊时，不要编造日期、时间、标题或 scope key。
- 除非用户明确要求，不要删除、取消或覆盖已有项目。
- 不要直接修改数据库文件；应使用 CLI/API 操作。
- 除非用户明确要求网络访问并接受当前版本没有认证，否则不要把服务暴露到 localhost 之外。
- 不要声称支持重复事件、云同步、多用户协作、外部日历集成、提醒或通知。这些不属于当前版本范围。

错误处理：

- 退出码 `2`：校验错误。应要求用户补充或修正字段。
- 退出码 `3`：资源不存在。重试前应刷新列表或详情。
- 退出码 `4`：日程冲突。应询问用户改时间、更新现有事件，还是记录为弹性待办。
- 退出码 `5`：导入部分失败。应报告失败记录并保留导入摘要。

## 周视图每日对比规则

进行周内每日对比时：

1. 调用 `week get` 获取周级聚合。
2. 对周内每一天调用 `day get` 获取每日目标。
3. 每日行只统计每日目标。
4. 周目标应单独展示，因为它们属于整周。
