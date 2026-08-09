# Agentic Schedule Manager

一个本地优先的计划管理工作区，将日程、待办、目标、复盘与智能体自动化接口统一在一起。

[English](README.md)

## 项目概述

Agentic Schedule Manager 面向单用户，支持周、日、月、年多个时间尺度的计划与复盘，并避免将日程数据发送到托管服务。固定时间事件、灵活任务、分层目标和复盘内容共享同一套 SQLite 领域模型。

## 演示

[![周计划、日历视图、设置与备份流程的动态演示](assets/visual-demos/weekly-planning-workflow.gif)](https://han-chh.github.io/Agentic-Schedule-Manager/demo.html)

[▶ 在线观看完整演示](https://han-chh.github.io/Agentic-Schedule-Manager/demo.html)

真实项目录屏展示已填充的周/日/月/年视图、待办、目标、日程冲突拒绝、备份、运行设置和语言切换。

## 截图

![包含日程与待办状态的周计划视图](assets/screenshots/agentic-schedule-manager.png)

## 主要能力

- 周、日、月及年度复盘视图
- 冲突检测的固定时间事件与灵活待办
- 日/周/月/年目标和复盘
- 本地 SQLite 持久化、导入导出与备份
- 面向自动化的 REST API 与 JSON CLI
- 中英文界面

## 架构

React/Vite 前端与 Fastify API 通过工作区包共享校验和计划规则；SQLite 迁移负责本地持久化，CLI 与浏览器复用同一领域服务。

## 运行

```bash
./start
```

或手动构建并启动：

```bash
npm ci
npm run build
npm run start
```

## 安全边界

本应用面向单机单用户，应保持仅监听 localhost；当前不提供多用户身份认证。
