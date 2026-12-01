-- Why a CLI command failed: a fixed code such as CONFIG_NOT_FOUND or ENOENT,
-- never an error message (messages can contain paths). Null on success and
-- for CLI versions before the field existed.
alter table public.remotionui_cli_events
  add column if not exists error_code text
  check (error_code is null or error_code ~ '^[A-Z][A-Z0-9_]{0,39}$');
