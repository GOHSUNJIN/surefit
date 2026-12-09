-- SureFit cleanup: delete the backup for good (it holds old users' emails).
-- After this, cleanup_2_rollback.sql can no longer restore anything.
drop schema if exists backup_20261209 cascade;
