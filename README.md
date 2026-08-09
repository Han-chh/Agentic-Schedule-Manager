# Agentic Schedule Manager

A local-first planning workspace that unifies calendar events, flexible todos, goals, reflections, and agent-friendly automation.

[中文说明](README.zh-CN.md)

## Overview

Agentic Schedule Manager helps one user plan across week, day, month, and year views without sending schedule data to a hosted service. Fixed-time events, flexible work, scoped goals, and reflections share one domain model backed by SQLite.

## Demo

[![Animated walkthrough of the weekly planner, calendar views, settings, and backup workflow](assets/visual-demos/weekly-planning-workflow.gif)](https://han-chh.github.io/Agentic-Schedule-Manager/demo.html)

[▶ Watch the full demo online](https://han-chh.github.io/Agentic-Schedule-Manager/demo.html)

The direct application recording covers populated week/day/month/year views, todos, goals, conflict rejection, backup, runtime settings, and language switching.

## Screenshot

![A populated weekly planner with calendar events and todo context](assets/screenshots/agentic-schedule-manager.png)

## Highlights

- Week, day, month, and yearly review views
- Conflict-aware fixed-time events and flexible todos
- Daily, weekly, monthly, and yearly goals/reflections
- Local SQLite persistence, import/export, and backup
- REST API and JSON-oriented CLI for automation
- English and Chinese interface

## Architecture

The React/Vite frontend and Fastify API share validation and planning rules through workspace packages. SQLite migrations provide local persistence, while the CLI and browser use the same domain services.

## Run

```bash
./start
```

For a manual production build:

```bash
npm ci
npm run build
npm run start
```

## Safety and scope

The application is designed for a single local user and should remain bound to localhost. It does not provide multi-user authentication.
