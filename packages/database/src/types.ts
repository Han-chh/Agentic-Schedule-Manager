export type StatementResult = {
  changes: number | bigint;
  lastInsertRowid: number | bigint;
};

export type AppStatement = {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): StatementResult;
};

export type AppDatabase = {
  close(): void;
  exec(sql: string): void;
  prepare(sql: string): AppStatement;
};
