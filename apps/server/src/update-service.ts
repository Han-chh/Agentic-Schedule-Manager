import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type {
  UpdateCheckResult,
  UpdateCommit,
  UpdateState,
  UpdateStep
} from "../../../packages/shared/src/types";
import type { PlannerService } from "../../../packages/domain/src/services/planner-service";

const execFileAsync = promisify(execFile);
const repository = "Han-chh/Agentic-Schedule-Manager" as const;
const branch = "main" as const;

export type CommandRunner = (
  command: string,
  args: string[],
  cwd: string
) => Promise<string>;

async function defaultCommandRunner(
  command: string,
  args: string[],
  cwd: string
): Promise<string> {
  const result = await execFileAsync(command, args, {
    cwd,
    maxBuffer: 10 * 1024 * 1024,
    env: process.env
  });
  return result.stdout.trim();
}

function initialState(): UpdateState {
  return {
    status: "IDLE",
    step: "IDLE",
    progress: 0,
    check: null,
    backupPath: null,
    exportPath: null,
    startedAt: null,
    completedAt: null,
    restartRequired: false,
    error: null
  };
}

function parseVersion(packageJson: string): string {
  const parsed = JSON.parse(packageJson) as { version?: unknown };
  return typeof parsed.version === "string" ? parsed.version : "unknown";
}

function parseCountPair(value: string): { aheadCount: number; behindCount: number } {
  const [ahead = "0", behind = "0"] = value.trim().split(/\s+/);
  return {
    aheadCount: Number.parseInt(ahead, 10) || 0,
    behindCount: Number.parseInt(behind, 10) || 0
  };
}

function parseCommits(value: string): UpdateCommit[] {
  if (!value.trim()) {
    return [];
  }

  return value
    .split("\u001e")
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const [sha = "", shortSha = "", message = "", authoredAt = ""] = record.split("\u001f");
      return {
        sha,
        shortSha,
        message,
        authoredAt,
        url: `https://github.com/${repository}/commit/${sha}`
      };
    });
}

export class UpdateService {
  private state: UpdateState = initialState();

  constructor(
    private readonly plannerService: PlannerService,
    private readonly runner: CommandRunner = defaultCommandRunner,
    private readonly cwd = process.cwd()
  ) {}

  getState(): UpdateState {
    return this.state;
  }

  private setProgress(step: UpdateStep, progress: number): void {
    this.state = { ...this.state, step, progress };
  }

  private async run(command: string, args: string[]): Promise<string> {
    return this.runner(command, args, this.cwd);
  }

  private async succeeds(command: string, args: string[]): Promise<boolean> {
    try {
      await this.run(command, args);
      return true;
    } catch {
      return false;
    }
  }

  async checkForUpdates(): Promise<UpdateCheckResult> {
    if (this.state.status === "UPDATING") {
      throw new Error("An update is already in progress.");
    }

    this.state = { ...this.state, status: "CHECKING", step: "CHECKING", error: null };

    try {
      const remoteUrl = await this.run("git", ["remote", "get-url", "origin"]);
      const normalizedRemote = remoteUrl.toLowerCase().replace(/\.git$/, "");
      if (!normalizedRemote.includes("han-chh/agentic-schedule-manager")) {
        throw new Error(`The origin remote does not point to ${repository}.`);
      }

      await this.run("git", ["fetch", "origin", branch, "--prune"]);

      const [currentBranch, currentCommit, latestCommit, status, counts, currentPackage, latestPackage] =
        await Promise.all([
          this.run("git", ["branch", "--show-current"]),
          this.run("git", ["rev-parse", "HEAD"]),
          this.run("git", ["rev-parse", `origin/${branch}`]),
          this.run("git", ["status", "--porcelain"]),
          this.run("git", ["rev-list", "--left-right", "--count", `HEAD...origin/${branch}`]),
          this.run("git", ["show", "HEAD:package.json"]),
          this.run("git", ["show", `origin/${branch}:package.json`])
        ]);
      const { aheadCount, behindCount } = parseCountPair(counts);
      const fastForward = await this.succeeds("git", [
        "merge-base",
        "--is-ancestor",
        "HEAD",
        `origin/${branch}`
      ]);
      const log = await this.run("git", [
        "log",
        "--max-count=20",
        "--format=%H%x1f%h%x1f%s%x1f%cI%x1e",
        `HEAD..origin/${branch}`
      ]);
      const blockers: string[] = [];

      if (currentBranch !== branch) {
        blockers.push("Updates can only be installed while the application is on the main branch.");
      }
      if (status.trim()) {
        blockers.push("The working tree contains uncommitted changes.");
      }
      if (behindCount > 0 && !fastForward) {
        blockers.push("The local branch has diverged from origin/main and cannot be fast-forwarded.");
      }

      const result: UpdateCheckResult = {
        repository,
        branch,
        currentBranch,
        currentVersion: parseVersion(currentPackage),
        latestVersion: parseVersion(latestPackage),
        currentCommit,
        latestCommit,
        updateAvailable: behindCount > 0,
        canUpdate: behindCount > 0 && blockers.length === 0,
        aheadCount,
        behindCount,
        blockers,
        commits: parseCommits(log),
        checkedAt: new Date().toISOString()
      };

      this.state = { ...this.state, status: "IDLE", step: "IDLE", check: result };
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Update check failed.";
      this.state = { ...this.state, status: "FAILED", step: "FAILED", error: message };
      throw error;
    }
  }

  async startUpdate(): Promise<UpdateState> {
    if (this.state.status === "UPDATING") {
      throw new Error("An update is already in progress.");
    }

    const check = await this.checkForUpdates();
    if (!check.updateAvailable) {
      throw new Error("The application is already up to date.");
    }
    if (!check.canUpdate) {
      throw new Error(check.blockers.join(" ") || "The update cannot be installed safely.");
    }

    this.state = {
      ...initialState(),
      status: "UPDATING",
      step: "BACKING_UP",
      progress: 10,
      check,
      startedAt: new Date().toISOString()
    };
    void this.applyUpdate();
    return this.state;
  }

  private async applyUpdate(): Promise<void> {
    try {
      this.setProgress("BACKING_UP", 15);
      const backup = this.plannerService.backupDatabase("data/backups/updates");
      const exportFile = path.join(
        "data",
        "backups",
        "updates",
        `schedule-export-${new Date().toISOString().replace(/[:.]/g, "-")}.json`
      );
      const exported = this.plannerService.exportDataToFile(exportFile);
      this.state = { ...this.state, backupPath: backup.path, exportPath: exported.path };

      this.setProgress("PULLING", 30);
      await this.run("git", ["fetch", "origin", branch, "--prune"]);
      await this.run("git", ["merge", "--ff-only", `origin/${branch}`]);

      this.setProgress("INSTALLING", 50);
      const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
      await this.run(npmCommand, ["ci"]);

      this.setProgress("BUILDING", 70);
      await this.run(npmCommand, ["run", "build"]);

      this.setProgress("MIGRATING", 90);
      await this.run(npmCommand, ["run", "cli", "--", "health", "--json"]);

      this.state = {
        ...this.state,
        status: "SUCCEEDED",
        step: "COMPLETED",
        progress: 100,
        completedAt: new Date().toISOString(),
        restartRequired: true,
        error: null
      };
    } catch (error) {
      this.state = {
        ...this.state,
        status: "FAILED",
        step: "FAILED",
        completedAt: new Date().toISOString(),
        error: error instanceof Error ? error.message : "Update failed."
      };
    }
  }
}
