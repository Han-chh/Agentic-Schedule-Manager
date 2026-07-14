#!/usr/bin/env node
import { Command } from "commander";
import { createSuccessEnvelope } from "../../../packages/shared/src/api/envelope";
import { getServerConfig } from "../../../packages/shared/src/config/env";

const program = new Command();

program.name("schedule-cli").description("Local schedule manager CLI");

program
  .command("health")
  .option("--json", "Print JSON response")
  .action((options: { json?: boolean }) => {
    const config = getServerConfig();
    const payload = createSuccessEnvelope({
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
    });

    if (options.json) {
      console.log(JSON.stringify(payload, null, 2));
      return;
    }

    console.log(`CLI OK | server ${config.host}:${config.port} | db ${config.databaseUrl}`);
  });

program.parseAsync(process.argv).catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
