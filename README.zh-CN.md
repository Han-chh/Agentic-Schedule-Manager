# Agentic Schedule Manager

Agentic Schedule Manager 是一个本地优先的单用户日程管理系统，包含 React 浏览器界面、Fastify REST API、SQLite 本地持久化，以及适合 AI agent 和自动化脚本使用的 CLI。所有入口共用同一套领域规则。

英文文档：[README.md](README.md)

## 系统功能

- 周计划：七天日历视图。
- 日执行：事件、待办、目标、复盘和完成统计。
- 日、周、月、年的目标和复盘。
- 固定时间事件的冲突检测。
- SQLite 本地存储和迁移。
- 数据导入、导出和 SQLite 备份。
- 设置、分类和标签。
- GitHub 更新检查，以及带自动数据备份和安全校验的原地更新。
- 供浏览器和集成使用的 REST API。
- 面向本地 AI agent 和自动化的 CLI。

计划语义：

- 事件：必须有日期、开始时间和结束时间的固定时间块。
- 待办：绑定到日期、但没有固定时间窗口的弹性任务。
- 目标：日、周、月、年范围内的结果目标。
- 复盘：日、周、月、年范围内的自由文本回顾。

## 技术栈

- React + Vite + TypeScript
- Fastify + Node 24 `node:sqlite` + SQL 迁移
- Commander CLI
- Vitest + Playwright

## 环境要求

- Node.js 24+
- npm 11+

## 配置

需要自定义运行配置时，将 `.env.example` 复制为 `.env`：

```bash
cp .env.example .env
```

可配置项：

```text
APP_HOST=127.0.0.1
APP_PORT=3001
WEB_HOST=127.0.0.1
WEB_PORT=5173
TIMEZONE=Asia/Shanghai
ALLOW_LAN=false
DATABASE_URL=./data/schedule-manager.db
```

开发模式默认绑定 `127.0.0.1`。如果只是个人本地使用，建议保持这个默认值。

## 快速启动

macOS/Linux：

```bash
./start
```

Windows：

```bat
start.cmd
```

启动脚本会识别操作系统、检查 Node.js 和 npm、安装依赖，然后同时启动 Web 和 API 服务。

打开：

```text
http://127.0.0.1:5173
```

关闭本地服务：

```bash
./shutdown
```

Windows：

```bat
shutdown.cmd
```

关闭脚本会停止配置的 `WEB_PORT` 和 `APP_PORT` 上的服务，默认端口是 `5173` 和 `3001`。

## 开发命令

```bash
npm install
npm run dev
npm run build
npm run start
npm run test
npm run lint
npm run typecheck
```

`npm run dev` 会同时启动 Vite 和 Fastify API。`npm run build` 会构建 Web、Server 和 CLI。`npm run start` 会运行构建后的服务端，由一个 Fastify 进程同时提供 API 和静态 Web 页面。

在 Windows 上，`start.cmd` 支持中文路径：脚本开头会切换到 UTF-8 代码页；只有 Windows 所需的 `concurrently.cmd` 和 `vite.cmd` 均存在时才会跳过重复安装，否则会通过当前平台的 npm 重新生成依赖和命令包装；安装依赖时使用 `--ignore-scripts`，避免触发原生编译脚本。启动失败时窗口会暂停并保留错误信息。

## 使用文档

日常使用建议通过浏览器 UI：

- 周页面：创建和查看固定时间事件、弹性待办。
- 日页面：查看当天计划、完成任务、管理每日目标、填写每日复盘。
- 月页面：查看月度计划和进度。
- 复盘页面：管理周、月、年的目标和复盘。
- 设置页面：管理时区、语言、布局、分类、标签、导入导出和备份。

自动化和 agent 场景使用 CLI：

```bash
npm run cli -- health --json
npm run cli -- day get --date 2026-07-14 --json
npm run cli -- week get --scope-key 2026-W29 --json
```

常用示例：

```bash
npm run cli -- event create --date 2026-07-14 --title "Focus block" --start 09:00 --end 10:00 --json
npm run cli -- todo create --date 2026-07-14 --title "Organize meeting notes" --priority HIGH --json
npm run cli -- goal create --scope weekly --scope-key 2026-W29 --title "Finish the first release" --json
npm run cli -- reflection set --scope daily --scope-key 2026-07-14 --content-file reflection.md --json
npm run cli -- import tests/fixtures/import-plan.json --dry-run --json
npm run cli -- export --output data/exports/schedule-export.json --json
npm run cli -- backup --json
```

主要 CLI 模块：

- `event`：创建、列表、详情、更新、完成、重新打开、取消、删除事件。
- `todo`：创建、列表、详情、更新、完成、重新打开、删除待办。
- `goal`：创建、列表、详情、更新、完成、重新打开、删除目标。
- `reflection`：设置、读取、清空复盘。
- `day`、`week`、`month`、`year`：聚合读取。
- `settings`：读取和更新计划设置。
- `category`、`tag`：创建和列出分类/标签。
- `import`、`export`、`backup`：数据迁移和安全备份。

脚本和 agent 应优先使用 `--json`。成功输出格式如下：

```json
{
  "success": true,
  "data": {},
  "error": null
}
```

## 与 Agent 连接

agent 应通过 CLI 连接：

```bash
npm run cli -- <command> --json
```

CLI 直接使用与 API 相同的应用服务和 SQLite 数据库，因此不要求 Web 服务正在运行。

如果需要 MCP 形式的集成，可以把每个 MCP tool 映射到一个 CLI 命令，并始终传入 `--json`。预期的 MCP 工具面记录在 [agent/MCP.md](agent/MCP.md)。agent 操作规则记录在 [agent/README.md](agent/README.md) 和 [agent/SKILL.md](agent/SKILL.md)。

启动新的 agent 时，使用 [agent/BOOTSTRAP_PROMPT.md](agent/BOOTSTRAP_PROMPT.md)。该 prompt 会要求 agent 通过仓库文档自学日程管理器，在自身 workspace 支持时安装或同步 MCP/skill 资源，验证 CLI，并在工作过程中保留可追踪的 git 历史。

agent 安全规则：

- 没有固定开始和结束时间时，不要创建事件。
- 弹性任务应创建为待办。
- 不要隐藏日程冲突。
- 切换完成状态时优先使用明确的 `complete` 和 `reopen` 命令。
- 缺少必要排期字段时，应向用户澄清。

## 部署方法

本项目面向可信本机的本地部署。

本地生产构建：

```bash
npm install
npm run build
npm run start
```

构建后，Fastify 服务会提供：

- `/api` 下的 REST API
- `apps/web/dist` 中的 Web 静态页面

默认生产访问地址：

```text
http://127.0.0.1:3001
```

推荐步骤：

1. 复制 `.env.example` 为 `.env`，确认 host、port、timezone 和 database path。
2. 运行 `npm install`。
3. 运行 `npm run build`。
4. 运行 `npm run start`。
5. 用 `npm run cli -- health --json` 验证状态。
6. 导入正式数据前先备份：`npm run cli -- backup --json`。

除非你明确需要网络访问，否则保持 `APP_HOST=127.0.0.1`。当前版本不包含认证、用户账户、云同步或多用户权限控制。

## 数据管理

- 默认 SQLite 数据库：`./data/schedule-manager.db`
- SQLite 引擎：Node 24 内置 `node:sqlite` `DatabaseSync`。Windows 安装不再需要 `better-sqlite3`、GitHub 预编译包下载、Visual Studio Build Tools 或 C++ 编译链。
- JSON 导出：`npm run cli -- export --output data/exports/schedule-export.json --json`
- JSON 导入预检：`npm run cli -- import <file> --dry-run --json`
- JSON 导入执行：`npm run cli -- import <file> --json`
- SQLite 备份：`npm run cli -- backup --json`

导入支持 dry-run 验证、默认原子导入、`--continue-on-error`、`--source` 和 `externalId` 幂等。

## 软件更新

设置页面可以比较当前安装的 Git commit 与 `origin/main`、展示待更新提交，并安装可快进更新。只有应用位于 `main` 分支且工作区没有未提交改动时，自动安装才会启用。修改源码前，更新器会同时创建 SQLite 备份和 JSON 导出，然后安装依赖、构建新版本，并重新打开原数据库以执行待处理迁移。更新成功后需要重启应用。

## 验证

```bash
npm run test
npm run lint
npm run typecheck
```

CLI agent 工作流由 `tests/integration/cli.test.ts` 覆盖。
