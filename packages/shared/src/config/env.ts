type ServerConfig = {
  host: string;
  port: number;
  webHost: string;
  webPort: number;
  databaseUrl: string;
  timezone: string;
};

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function getServerConfig(): ServerConfig {
  return {
    host: process.env.APP_HOST || "127.0.0.1",
    port: readNumber(process.env.APP_PORT, 3001),
    webHost: process.env.WEB_HOST || "127.0.0.1",
    webPort: readNumber(process.env.WEB_PORT, 5173),
    databaseUrl: process.env.DATABASE_URL || "./data/schedule-manager.db",
    timezone: process.env.TIMEZONE || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  };
}
