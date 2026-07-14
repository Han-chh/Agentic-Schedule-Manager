import type { ApiEnvelope } from "../../shared/src/api/envelope";

type HealthPayload = {
  server: {
    status: string;
    host: string;
    port: number;
  };
  storage: {
    status: string;
    path: string;
  };
};

export async function fetchHealth(): Promise<ApiEnvelope<HealthPayload>> {
  const response = await fetch("/api/health");
  if (!response.ok) {
    throw new Error("Health request failed.");
  }

  return (await response.json()) as ApiEnvelope<HealthPayload>;
}
