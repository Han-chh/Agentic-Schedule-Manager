import path from "node:path";
import rootPackage from "../../package.json" with { type: "json" };
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, "../.."), "");
  const webHost = env.WEB_HOST || "127.0.0.1";
  const webPort = Number(env.WEB_PORT || 5173);
  const apiPort = Number(env.APP_PORT || 3001);

  return {
    root: __dirname,
    plugins: [react()],
    define: {
      __APP_VERSION__: JSON.stringify(rootPackage.version)
    },
    server: {
      host: webHost,
      port: webPort,
      strictPort: true,
      proxy: {
        "/api": `http://127.0.0.1:${apiPort}`
      }
    },
    preview: {
      host: webHost,
      port: webPort,
      strictPort: true
    },
    resolve: {
      alias: {
        "@schedule/shared": path.resolve(__dirname, "../../packages/shared/src"),
        "@schedule/api-client": path.resolve(__dirname, "../../packages/api-client/src")
      }
    }
  };
});
