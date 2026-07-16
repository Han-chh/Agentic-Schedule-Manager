import { spawnSync } from "node:child_process";
import path from "node:path";

const vitestEntry = path.resolve("node_modules/vitest/vitest.mjs");
const existingNodeOptions = process.env.NODE_OPTIONS?.trim();
const sqliteWarningFlag = "--no-warnings=ExperimentalWarning";
const nodeOptions = existingNodeOptions
  ? `${existingNodeOptions} ${sqliteWarningFlag}`
  : sqliteWarningFlag;

const result = spawnSync(process.execPath, [vitestEntry, "run", ...process.argv.slice(2)], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NODE_OPTIONS: nodeOptions
  },
  stdio: "inherit"
});

process.exit(result.status ?? 1);
