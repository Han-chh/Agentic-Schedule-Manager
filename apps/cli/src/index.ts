#!/usr/bin/env node
import fs from "node:fs";
import { Command } from "commander";
import { PlannerService } from "../../../packages/domain/src/services/planner-service";
import { AppError } from "../../../packages/domain/src/errors";
import { PlannerRepository } from "../../../packages/database/src/planner-repository";
import { getDatabase } from "../../../packages/database/src/schema";
import { createErrorEnvelope, createSuccessEnvelope } from "../../../packages/shared/src/api/envelope";
import { getServerConfig } from "../../../packages/shared/src/config/env";
import { UpdateService } from "../../server/src/update-service";

const program = new Command();
const service = new PlannerService(new PlannerRepository(getDatabase()));
const updateService = new UpdateService(service);

function getExitCode(error: unknown): number {
  if (error instanceof AppError) {
    switch (error.code) {
      case "SCHEDULE_CONFLICT":
        return 4;
      case "NOT_FOUND":
        return 3;
      case "VALIDATION_ERROR":
        return 2;
      case "IMPORT_PARTIAL_FAILURE":
        return 5;
      default:
        return 1;
    }
  }

  return 1;
}

function handleError(error: unknown, json = false): never {
  const appError =
    error instanceof AppError
      ? error
      : new AppError(
          error instanceof Error ? error.message : "Unexpected CLI error.",
          "INTERNAL_ERROR"
        );

  if (json) {
    console.log(
      JSON.stringify(createErrorEnvelope(appError.code, appError.message, appError.details), null, 2)
    );
  } else {
    console.error(`${appError.code}: ${appError.message}`);
  }

  process.exit(getExitCode(error));
}

function printResult<T>(data: T, json = false): void {
  if (json) {
    console.log(JSON.stringify(createSuccessEnvelope(data), null, 2));
    return;
  }

  console.log(JSON.stringify(data, null, 2));
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function waitForUpdateCompletion(intervalMs: number): Promise<ReturnType<UpdateService["getState"]>> {
  for (;;) {
    const state = updateService.getState();
    if (state.status !== "UPDATING" && state.status !== "CHECKING") {
      return state;
    }
    await delay(intervalMs);
  }
}

program.name("schedule-cli").description("Agentic Schedule Manager CLI");

program
  .command("health")
  .option("--json", "Print JSON response")
  .action((options: { json?: boolean }) => {
    const config = getServerConfig();
    printResult(
      {
        cli: {
          status: "ok"
        },
        server: {
          host: config.host,
          port: config.port
        },
        storage: {
          path: config.databaseUrl
        }
      },
      options.json
    );
  });

const eventCommand = program.command("event");

eventCommand
  .command("create")
  .requiredOption("--date <date>")
  .requiredOption("--title <title>")
  .requiredOption("--start <time>")
  .requiredOption("--end <time>")
  .option("--description <text>")
  .option("--location <text>")
  .option("--color <value>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.createEvent(options), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("list")
  .requiredOption("--date <date>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.listEvents(options.date), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("get")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getEvent(options.id), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("update")
  .requiredOption("--id <id>")
  .option("--date <date>")
  .option("--title <title>")
  .option("--start <time>")
  .option("--end <time>")
  .option("--description <text>")
  .option("--location <text>")
  .option("--color <value>")
  .option("--status <status>")
  .option("--json")
  .action((options) => {
    try {
      const { id, json, ...patch } = options;
      printResult(service.updateEvent(id, patch), json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("complete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateEvent(options.id, { status: "DONE" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("reopen")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateEvent(options.id, { status: "PLANNED" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("cancel")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateEvent(options.id, { status: "CANCELLED" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

eventCommand
  .command("delete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      service.deleteEvent(options.id);
      printResult({ id: options.id, deleted: true }, options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const todoCommand = program.command("todo");

todoCommand
  .command("create")
  .requiredOption("--date <date>")
  .requiredOption("--title <title>")
  .option("--priority <priority>")
  .option("--due-time <time>")
  .option("--description <text>")
  .option("--json")
  .action((options) => {
    try {
      printResult(
        service.createTodo({
          date: options.date,
          title: options.title,
          priority: options.priority,
          dueTime: options.dueTime,
          description: options.description
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("list")
  .requiredOption("--date <date>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.listTodos(options.date), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("get")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getTodo(options.id), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("update")
  .requiredOption("--id <id>")
  .option("--title <title>")
  .option("--date <date>")
  .option("--priority <priority>")
  .option("--due-time <time>")
  .option("--description <text>")
  .option("--status <status>")
  .option("--json")
  .action((options) => {
    try {
      printResult(
        service.updateTodo(options.id, {
          title: options.title,
          date: options.date,
          priority: options.priority,
          dueTime: options.dueTime,
          description: options.description,
          status: options.status
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("complete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateTodo(options.id, { status: "DONE" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("reopen")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateTodo(options.id, { status: "OPEN" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

todoCommand
  .command("delete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      service.deleteTodo(options.id);
      printResult({ id: options.id, deleted: true }, options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const goalCommand = program.command("goal");

goalCommand
  .command("create")
  .requiredOption("--scope <scopeType>")
  .requiredOption("--scope-key <scopeKey>")
  .requiredOption("--title <title>")
  .option("--description <text>")
  .option("--status <status>")
  .option("--json")
  .action((options) => {
    try {
      printResult(
        service.createGoal({
          scopeType: options.scope.toUpperCase(),
          scopeKey: options.scopeKey,
          title: options.title,
          description: options.description,
          status: options.status
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("list")
  .requiredOption("--scope <scopeType>")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.listGoals(options.scope.toUpperCase(), options.scopeKey), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("get")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getGoal(options.id), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("update")
  .requiredOption("--id <id>")
  .option("--scope <scopeType>")
  .option("--scope-key <scopeKey>")
  .option("--title <title>")
  .option("--description <text>")
  .option("--status <status>")
  .option("--json")
  .action((options) => {
    try {
      printResult(
        service.updateGoal(options.id, {
          scopeType: options.scope?.toUpperCase(),
          scopeKey: options.scopeKey,
          title: options.title,
          description: options.description,
          status: options.status
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("complete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateGoal(options.id, { status: "DONE" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("reopen")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.updateGoal(options.id, { status: "OPEN" }), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

goalCommand
  .command("delete")
  .requiredOption("--id <id>")
  .option("--json")
  .action((options) => {
    try {
      service.deleteGoal(options.id);
      printResult({ id: options.id, deleted: true }, options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const reflectionCommand = program.command("reflection");

reflectionCommand
  .command("set")
  .requiredOption("--scope <scopeType>")
  .requiredOption("--scope-key <scopeKey>")
  .option("--content <content>")
  .option("--content-file <path>")
  .option("--json")
  .action((options) => {
    try {
      const fileContent = options.contentFile
        ? fs.readFileSync(String(options.contentFile), "utf8")
        : undefined;
      printResult(
        service.setReflection({
          scopeType: options.scope.toUpperCase(),
          scopeKey: options.scopeKey,
          content: fileContent ?? options.content ?? ""
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

reflectionCommand
  .command("get")
  .requiredOption("--scope <scopeType>")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getReflection(options.scope.toUpperCase(), options.scopeKey), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

reflectionCommand
  .command("clear")
  .requiredOption("--scope <scopeType>")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      service.clearReflection(options.scope.toUpperCase(), options.scopeKey);
      printResult({ cleared: true }, options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const settingsCommand = program.command("settings");

settingsCommand
  .command("get")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getSettings(), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

settingsCommand
  .command("update")
  .option("--timezone <timezone>")
  .option("--locale <locale>")
  .option("--week-starts-on <day>")
  .option("--time-grid-start <minute>")
  .option("--time-grid-end <minute>")
  .option("--time-slot-interval <minute>")
  .option("--allow-lan <value>")
  .option("--json")
  .action((options) => {
    try {
      printResult(
        service.updateSettings({
          timezone: options.timezone,
          locale: options.locale,
          weekStartsOn:
            options.weekStartsOn !== undefined ? Number(options.weekStartsOn) : undefined,
          timeGridStartMinute:
            options.timeGridStart !== undefined ? Number(options.timeGridStart) : undefined,
          timeGridEndMinute:
            options.timeGridEnd !== undefined ? Number(options.timeGridEnd) : undefined,
          timeSlotIntervalMinute:
            options.timeSlotInterval !== undefined ? Number(options.timeSlotInterval) : undefined,
          allowLanAccess:
            options.allowLan !== undefined ? String(options.allowLan) === "true" : undefined
        }),
        options.json
      );
    } catch (error) {
      handleError(error, options.json);
    }
  });

const categoryCommand = program.command("category");

categoryCommand
  .command("create")
  .requiredOption("--name <name>")
  .option("--color <color>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.upsertCategory(options), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

categoryCommand
  .command("list")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.listCategories(), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const tagCommand = program.command("tag");

tagCommand
  .command("create")
  .requiredOption("--name <name>")
  .option("--color <color>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.upsertTag(options), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

tagCommand
  .command("list")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.listTags(), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("import")
  .argument("<file>")
  .option("--dry-run")
  .option("--atomic")
  .option("--continue-on-error")
  .option("--source <source>")
  .option("--json")
  .action((file: string, options) => {
    try {
      const payload = JSON.parse(fs.readFileSync(file, "utf8"));
      const result = service.importData(payload, {
        dryRun: Boolean(options.dryRun),
        atomic: options.continueOnError ? false : options.atomic !== false,
        continueOnError: Boolean(options.continueOnError),
        source: options.source
      });
      printResult(result, options.json);
      if (result.summary.failed > 0) {
        process.exit(5);
      }
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("export")
  .option("--output <file>")
  .option("--json")
  .action((options) => {
    try {
      const result = options.output
        ? service.exportDataToFile(options.output)
        : service.exportData();
      printResult(result, options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("backup")
  .option("--output-dir <directory>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.backupDatabase(options.outputDir), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

const updateCommand = program.command("update");

updateCommand
  .command("check")
  .option("--json")
  .action(async (options) => {
    try {
      printResult(await updateService.checkForUpdates(), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

updateCommand
  .command("status")
  .option("--json")
  .action((options) => {
    try {
      printResult(updateService.getState(), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

updateCommand
  .command("apply")
  .option("--poll-interval <ms>", "Status polling interval while waiting", "1000")
  .option("--json")
  .action(async (options: { pollInterval?: string; json?: boolean }) => {
    try {
      await updateService.startUpdate();
      const interval = Math.max(250, Number(options.pollInterval) || 1000);
      const finalState = await waitForUpdateCompletion(interval);
      printResult(finalState, options.json);
      if (finalState.status === "FAILED") {
        process.exit(1);
      }
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("day")
  .command("get")
  .requiredOption("--date <date>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getDayPlan(options.date), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("week")
  .command("get")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getWeekPlan(options.scopeKey), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("month")
  .command("get")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getMonthPlan(options.scopeKey), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program
  .command("year")
  .command("get")
  .requiredOption("--scope-key <scopeKey>")
  .option("--json")
  .action((options) => {
    try {
      printResult(service.getYearPlan(options.scopeKey), options.json);
    } catch (error) {
      handleError(error, options.json);
    }
  });

program.parseAsync(process.argv).catch((error) => {
  handleError(error, false);
});
