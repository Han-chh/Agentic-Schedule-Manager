import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "@schedule/api-client/health";

export function HomePage() {
  const healthQuery = useQuery({
    queryKey: ["health"],
    queryFn: fetchHealth
  });
  const healthData = healthQuery.data?.data;

  return (
    <section className="hero-grid">
      <article className="hero-card hero-card--primary">
        <p className="eyebrow">Phase 1</p>
        <h1>Weekly planning system scaffolded for local use.</h1>
        <p className="lede">
          The production calendar workflow will land on this route. The current build proves the
          app shell, loopback networking, shared API contract, and server health integration.
        </p>
      </article>
      <article className="hero-card">
        <p className="eyebrow">API Health</p>
        <h2>{healthData?.server.status ?? "Loading..."}</h2>
        <p className="muted">
          {healthData ? `${healthData.server.host}:${healthData.server.port}` : "Connecting..."}
        </p>
        {healthQuery.error ? <p className="error-text">Failed to load API health.</p> : null}
      </article>
    </section>
  );
}
