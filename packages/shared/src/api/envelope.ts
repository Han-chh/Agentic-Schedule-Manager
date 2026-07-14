export type ApiEnvelope<T> = {
  success: boolean;
  data: T | null;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  } | null;
};

export function createSuccessEnvelope<T>(data: T): ApiEnvelope<T> {
  return {
    success: true,
    data,
    error: null
  };
}
