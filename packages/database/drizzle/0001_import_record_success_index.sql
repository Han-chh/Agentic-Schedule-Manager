DROP INDEX IF EXISTS idx_import_records_unique_entity_external;

CREATE UNIQUE INDEX IF NOT EXISTS idx_import_records_unique_success_entity_external
  ON import_records(entity_type, external_id)
  WHERE status = 'SUCCEEDED';
