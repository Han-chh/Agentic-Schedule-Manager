import { DatabaseBackup, Download, SlidersHorizontal } from "lucide-react";
import { Button, Card, Drawer, Input, useToast } from "../components/ui";
import { useState } from "react";

export function SettingsPage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { showToast } = useToast();

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="page-kicker">Settings</p>
          <h1 className="page-title">Local runtime</h1>
          <p className="page-description">
            Time display, data export, backup actions, and local access controls.
          </p>
        </div>
        <Button icon={<SlidersHorizontal size={16} />} onClick={() => setDrawerOpen(true)}>
          Runtime
        </Button>
      </header>

      <div className="two-column-grid">
        <Card title="Time display" description="Defaults align with the local single-user model.">
          <Input label="Timezone" defaultValue="Asia/Shanghai" />
          <Input label="Week starts on" defaultValue="Monday" />
        </Card>
        <Card title="Data" description="Export and backup controls use the shared service layer.">
          <div className="topbar-actions">
            <Button
              variant="secondary"
              icon={<Download size={16} />}
              onClick={() => showToast({ type: "info", title: "Export prepared" })}
            >
              Export
            </Button>
            <Button
              icon={<DatabaseBackup size={16} />}
              onClick={() => showToast({ type: "success", title: "Backup queued" })}
            >
              Backup
            </Button>
          </div>
        </Card>
      </div>

      <Drawer
        open={drawerOpen}
        title="Runtime settings"
        description="Drawer layout for future settings forms."
        onClose={() => setDrawerOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setDrawerOpen(false)}>Save</Button>
          </>
        }
      >
        <div className="page-stack">
          <Input label="API host" defaultValue="127.0.0.1" />
          <Input label="API port" defaultValue="3001" />
        </div>
      </Drawer>
    </div>
  );
}
