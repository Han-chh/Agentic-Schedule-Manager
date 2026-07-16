import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileUp,
  GitCommit,
  RefreshCw,
  SlidersHorizontal
} from "lucide-react";
import { type ChangeEvent, useEffect, useRef, useState } from "react";
import type { UpdateCheckResult, UpdateState } from "@schedule/shared/types";
import { Button, Card, Dialog, Drawer, Input, useToast } from "../components/ui";
import { useI18n } from "../i18n";
import { api } from "../lib/api";

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([`${JSON.stringify(data, null, 2)}\n`], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateCheck, setUpdateCheck] = useState<UpdateCheckResult | null>(null);
  const [updateState, setUpdateState] = useState<UpdateState | null>(null);
  const [lastImportSummary, setLastImportSummary] = useState("");
  const [lastBackupPath, setLastBackupPath] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { showToast } = useToast();
  const { t } = useI18n();

  useEffect(() => {
    if (updateState?.status !== "UPDATING") {
      return;
    }

    const timer = window.setInterval(() => {
      void api
        .getUpdateStatus()
        .then((state) => {
          setUpdateState(state);
          if (state.status === "SUCCEEDED") {
            showToast({ type: "success", title: t("settings.updateFinished") });
          } else if (state.status === "FAILED") {
            showToast({
              type: "error",
              title: t("settings.updateFailed"),
              message: state.error ?? undefined
            });
          }
        })
        .catch(() => undefined);
    }, 1500);

    return () => window.clearInterval(timer);
  }, [showToast, t, updateState?.status]);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const data = await api.exportData();
      const date = new Date().toISOString().slice(0, 10);
      downloadJson(`schedule-manager-${date}.json`, data);
      showToast({ type: "success", title: t("settings.exportPrepared") });
    } catch (error) {
      showToast({
        type: "error",
        title: t("settings.exportFailed"),
        message: error instanceof Error ? error.message : undefined
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setIsImporting(true);
    try {
      const data = JSON.parse(await file.text());
      const result = await api.importData(data, {
        atomic: true,
        source: "web-settings"
      });
      const summary = t("settings.importSummary", {
        created: String(result.summary.created),
        skipped: String(result.summary.skipped),
        failed: String(result.summary.failed)
      });
      setLastImportSummary(summary);
      showToast({ type: "success", title: t("settings.importFinished") });
    } catch (error) {
      showToast({
        type: "error",
        title: t("settings.importFailed"),
        message: error instanceof Error ? error.message : undefined
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleBackup = async () => {
    setIsBackingUp(true);
    try {
      const result = await api.backupData();
      setLastBackupPath(result.path);
      showToast({ type: "success", title: t("settings.backupFinished") });
    } catch (error) {
      showToast({
        type: "error",
        title: t("settings.backupFailed"),
        message: error instanceof Error ? error.message : undefined
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleCheckUpdate = async () => {
    setIsCheckingUpdate(true);
    try {
      const result = await api.checkForUpdates();
      setUpdateCheck(result);
      setUpdateState(null);
      setUpdateDialogOpen(true);
    } catch (error) {
      showToast({
        type: "error",
        title: t("settings.updateCheckFailed"),
        message: error instanceof Error ? error.message : undefined
      });
    } finally {
      setIsCheckingUpdate(false);
    }
  };

  const handleApplyUpdate = async () => {
    try {
      const state = await api.applyUpdate();
      setUpdateState(state);
    } catch (error) {
      showToast({
        type: "error",
        title: t("settings.updateFailed"),
        message: error instanceof Error ? error.message : undefined
      });
    }
  };

  const localizeUpdateBlocker = (blocker: string) => {
    if (blocker.includes("main branch")) return t("settings.updateBlockerBranch");
    if (blocker.includes("uncommitted changes")) return t("settings.updateBlockerChanges");
    if (blocker.includes("diverged")) return t("settings.updateBlockerDiverged");
    return blocker;
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("settings.kicker")}</p>
          <h1 className="page-title">{t("settings.title")}</h1>
          <p className="page-description">{t("settings.description")}</p>
          <p className="version-line">
            {t("settings.systemVersion", { version: __APP_VERSION__ })}
          </p>
        </div>
        <Button
          icon={<SlidersHorizontal size={16} />}
          onClick={() => setDrawerOpen(true)}
        >
          {t("common.runtime")}
        </Button>
      </header>

      <div className="two-column-grid">
        <Card
          title={t("settings.timeDisplay")}
          description={t("settings.timeDisplayDescription")}
        >
          <Input label={t("settings.timezone")} defaultValue="Asia/Shanghai" />
          <Input
            label={t("common.weekStartsOn")}
            defaultValue={t("settings.weekStartsMonday")}
          />
        </Card>
        <Card title={t("settings.data")} description={t("settings.dataDescription")}>
          <div className="settings-data-actions">
            <Button
              variant="secondary"
              icon={<Download size={16} />}
              onClick={handleExport}
              disabled={isExporting}
            >
              {t("settings.exportJson")}
            </Button>
            <Button
              variant="secondary"
              icon={<FileUp size={16} />}
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
            >
              {t("settings.importJson")}
            </Button>
            <Button
              icon={<DatabaseBackup size={16} />}
              onClick={handleBackup}
              disabled={isBackingUp}
            >
              {t("common.backup")}
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={handleImport}
          />
          <p className="muted">{t("settings.crossDeviceHint")}</p>
          {lastImportSummary ? (
            <p className="muted">{lastImportSummary}</p>
          ) : null}
          {lastBackupPath ? (
            <p className="muted">
              {t("settings.backupPath", { path: lastBackupPath })}
            </p>
          ) : null}
        </Card>
      </div>

      <Card
        title={t("settings.softwareUpdate")}
        description={t("settings.softwareUpdateDescription")}
        action={
          <Button
            icon={<RefreshCw size={16} />}
            onClick={handleCheckUpdate}
            disabled={isCheckingUpdate}
          >
            {isCheckingUpdate ? t("settings.checkingUpdate") : t("settings.checkUpdate")}
          </Button>
        }
      >
        <div className="update-summary-row">
          <div>
            <span className="muted">{t("settings.updateSource")}</span>
            <strong>Han-chh/Agentic-Schedule-Manager · main</strong>
          </div>
          {updateCheck ? (
            <span className={updateCheck.updateAvailable ? "update-badge update-badge--available" : "update-badge"}>
              {updateCheck.updateAvailable ? t("settings.updateAvailable") : t("settings.upToDate")}
            </span>
          ) : null}
        </div>
      </Card>

      <Dialog
        open={updateDialogOpen}
        title={t("settings.updateDialogTitle")}
        description={t("settings.updateDialogDescription")}
        closeLabel={t("common.close")}
        onClose={() => {
          if (updateState?.status !== "UPDATING") {
            setUpdateDialogOpen(false);
          }
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setUpdateDialogOpen(false)}
              disabled={updateState?.status === "UPDATING"}
            >
              {t("common.close")}
            </Button>
            {updateCheck?.updateAvailable ? (
              <Button
                icon={<Download size={16} />}
                onClick={handleApplyUpdate}
                disabled={!updateCheck.canUpdate || updateState?.status === "UPDATING"}
              >
                {updateState?.status === "UPDATING"
                  ? t("settings.updating")
                  : t("settings.installUpdate")}
              </Button>
            ) : null}
          </>
        }
      >
        {updateCheck ? (
          <div className="page-stack update-details">
            <div className="update-version-grid">
              <div>
                <span className="muted">{t("settings.currentVersion")}</span>
                <strong>{updateCheck.currentVersion} · {updateCheck.currentCommit.slice(0, 7)}</strong>
              </div>
              <div>
                <span className="muted">{t("settings.latestVersion")}</span>
                <strong>{updateCheck.latestVersion} · {updateCheck.latestCommit.slice(0, 7)}</strong>
              </div>
            </div>

            {!updateCheck.updateAvailable ? (
              <div className="update-notice update-notice--success">
                <CheckCircle2 size={18} />
                <span>{t("settings.upToDateDescription")}</span>
              </div>
            ) : null}

            {updateCheck.updateAvailable && updateCheck.blockers.length > 0 ? (
              <div className="update-notice update-notice--warning">
                <AlertTriangle size={18} />
                <div>
                  <strong>{t("settings.updateBlocked")}</strong>
                  {updateCheck.blockers.map((blocker) => (
                    <p key={blocker}>{localizeUpdateBlocker(blocker)}</p>
                  ))}
                </div>
              </div>
            ) : null}

            {updateCheck.commits.length > 0 ? (
              <div>
                <h3 className="card-title">{t("settings.whatsNew")}</h3>
                <div className="update-commit-list">
                  {updateCheck.commits.map((commit) => (
                    <a key={commit.sha} href={commit.url} target="_blank" rel="noreferrer">
                      <GitCommit size={16} />
                      <span>{commit.message}</span>
                      <code>{commit.shortSha}</code>
                    </a>
                  ))}
                </div>
              </div>
            ) : null}

            {updateState ? (
              <div className="update-progress" aria-live="polite">
                <div>
                  <strong>{t("settings.updateProgress")}</strong>
                  <span>{updateState.progress}%</span>
                </div>
                <progress max="100" value={updateState.progress} />
                <p className="muted">{updateState.step}</p>
                {updateState.backupPath ? (
                  <p className="muted">{t("settings.updateBackupPath", { path: updateState.backupPath })}</p>
                ) : null}
                {updateState.status === "SUCCEEDED" ? (
                  <div className="update-notice update-notice--success">
                    <CheckCircle2 size={18} />
                    <span>{t("settings.restartRequired")}</span>
                  </div>
                ) : null}
                {updateState.error ? (
                  <div className="update-notice update-notice--warning">
                    <AlertTriangle size={18} />
                    <span>{updateState.error}</span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {updateCheck.canUpdate && !updateState ? (
              <p className="muted">{t("settings.updateSafetyNote")}</p>
            ) : null}
          </div>
        ) : null}
      </Dialog>

      <Drawer
        open={drawerOpen}
        title={t("settings.runtimeTitle")}
        description={t("settings.runtimeDescription")}
        closeLabel={t("common.close")}
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => setDrawerOpen(false)}>{t("common.save")}</Button>
          </>
        }
      >
        <div className="page-stack">
          <Input label={t("settings.apiHost")} defaultValue="127.0.0.1" />
          <Input label={t("settings.apiPort")} defaultValue="3001" />
        </div>
      </Drawer>
    </div>
  );
}
