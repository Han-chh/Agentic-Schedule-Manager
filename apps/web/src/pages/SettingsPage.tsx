import { DatabaseBackup, Download, FileUp, SlidersHorizontal } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { Button, Card, Drawer, Input, useToast } from "../components/ui";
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
  const [lastImportSummary, setLastImportSummary] = useState("");
  const [lastBackupPath, setLastBackupPath] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { showToast } = useToast();
  const { t } = useI18n();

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

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("settings.kicker")}</p>
          <h1 className="page-title">{t("settings.title")}</h1>
          <p className="page-description">{t("settings.description")}</p>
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
