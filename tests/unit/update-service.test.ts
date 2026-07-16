import type { PlannerService } from "../../packages/domain/src/services/planner-service";
import { UpdateService, type CommandRunner } from "../../apps/server/src/update-service";

type GitFixture = {
  branch?: string;
  status?: string;
  counts?: string;
  fastForward?: boolean;
};

function createRunner(fixture: GitFixture = {}) {
  const calls: string[] = [];
  const runner: CommandRunner = async (command, args) => {
    const key = `${command} ${args.join(" ")}`;
    calls.push(key);

    if (key === "git remote get-url origin") return "git@github.com:Han-chh/Agentic-Schedule-Manager.git";
    if (key === "git branch --show-current") return fixture.branch ?? "main";
    if (key === "git rev-parse HEAD") return "1111111111111111111111111111111111111111";
    if (key === "git rev-parse origin/main") return "2222222222222222222222222222222222222222";
    if (key === "git status --porcelain") return fixture.status ?? "";
    if (key === "git rev-list --left-right --count HEAD...origin/main") return fixture.counts ?? "0 2";
    if (key === "git show HEAD:package.json") return JSON.stringify({ version: "0.1.0" });
    if (key === "git show origin/main:package.json") return JSON.stringify({ version: "0.2.0" });
    if (key === "git merge-base --is-ancestor HEAD origin/main") {
      if (fixture.fastForward === false) throw new Error("not an ancestor");
      return "";
    }
    if (key.startsWith("git log ")) {
      return "2222222222222222222222222222222222222222\u001f2222222\u001fAdd updater\u001f2026-07-16T00:00:00Z\u001e";
    }
    return "";
  };
  return { runner, calls };
}

function createPlannerServiceMock() {
  return {
    backupDatabase: vi.fn(() => ({ path: "/tmp/update.db" })),
    exportDataToFile: vi.fn(() => ({ path: "/tmp/update.json", data: {} }))
  } as unknown as PlannerService;
}

describe("UpdateService", () => {
  it("reports commits available from origin/main", async () => {
    const { runner } = createRunner();
    const service = new UpdateService(createPlannerServiceMock(), runner, "/repo");

    const result = await service.checkForUpdates();

    expect(result.updateAvailable).toBe(true);
    expect(result.canUpdate).toBe(true);
    expect(result.behindCount).toBe(2);
    expect(result.currentVersion).toBe("0.1.0");
    expect(result.latestVersion).toBe("0.2.0");
    expect(result.commits[0]?.message).toBe("Add updater");
  });

  it("blocks automatic updates outside main or with local changes", async () => {
    const { runner } = createRunner({ branch: "dev", status: " M README.md" });
    const service = new UpdateService(createPlannerServiceMock(), runner, "/repo");

    const result = await service.checkForUpdates();

    expect(result.canUpdate).toBe(false);
    expect(result.blockers).toHaveLength(2);
  });

  it("backs up, fast-forwards, builds, and migrates in order", async () => {
    const planner = createPlannerServiceMock();
    const { runner, calls } = createRunner();
    const service = new UpdateService(planner, runner, "/repo");

    const initial = await service.startUpdate();
    expect(initial.status).toBe("UPDATING");

    await vi.waitFor(() => expect(service.getState().status).toBe("SUCCEEDED"));
    expect(planner.backupDatabase).toHaveBeenCalledWith("data/backups/updates");
    expect(planner.exportDataToFile).toHaveBeenCalledOnce();

    const mergeIndex = calls.indexOf("git merge --ff-only origin/main");
    const installIndex = calls.findIndex((call) => call.endsWith(" ci"));
    const buildIndex = calls.findIndex((call) => call.endsWith(" run build"));
    const migrateIndex = calls.findIndex((call) => call.endsWith(" run cli -- health --json"));
    expect(mergeIndex).toBeGreaterThan(-1);
    expect(installIndex).toBeGreaterThan(mergeIndex);
    expect(buildIndex).toBeGreaterThan(installIndex);
    expect(migrateIndex).toBeGreaterThan(buildIndex);
    expect(service.getState().restartRequired).toBe(true);
  });
});
