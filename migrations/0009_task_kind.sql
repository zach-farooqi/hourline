-- Per-task hour type (work/personal/break) so Type does not rewrite the whole category.
alter table tasks add column if not exists kind text;
