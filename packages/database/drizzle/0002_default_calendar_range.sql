UPDATE app_settings
SET
  time_grid_start_minute = 360,
  time_grid_end_minute = 1320,
  updated_at = datetime('now')
WHERE id = 'default'
  AND time_grid_start_minute = 0
  AND time_grid_end_minute = 1440;
