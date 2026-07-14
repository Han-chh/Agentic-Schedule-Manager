import { DatabaseBackup, Download, SlidersHorizontal } from "lucide-react";
import { Button, Card, Drawer, Input, useToast } from "../components/ui";
import { useState } from "react";
import { useI18n } from "../i18n";

export function SettingsPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { showToast } = useToast();
  const { t } = useI18n();

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">{t("settings.kicker")}</p>
          <h1 className="page-title">{t("settings.title")}</h1>
          <p className="page-description">{t("settings.description")}</p>
        </div>
        <Button icon={<SlidersHorizontal size={16} />} onClick={() => setDrawerOpen(true)}>
          {t("common.runtime")}
        </Button>
      </header>

      <div className="two-column-grid">
        <Card title={t("settings.timeDisplay")} description={t("settings.timeDisplayDescription")}>
          <Input label={t("settings.timezone")} defaultValue="Asia/Shanghai" />
          <Input label={t("common.weekStartsOn")} defaultValue={t("settings.weekStartsMonday")} />
        </Card>
        <Card title={t("settings.data")} description={t("settings.dataDescription")}>
          <div className="topbar-actions">
            <Button
              variant="secondary"
              icon={<Download size={16} />}
              onClick={() => showToast({ type: "info", title: t("settings.exportPrepared") })}
            >
              {t("common.export")}
            </Button>
            <Button
              icon={<DatabaseBackup size={16} />}
              onClick={() => showToast({ type: "success", title: t("settings.backupQueued") })}
            >
              {t("common.backup")}
            </Button>
          </div>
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
