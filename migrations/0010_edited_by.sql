-- Who last edited a task or wake/sleep when it was not the owner. Same save, no extra traffic.
alter table tasks add column if not exists edited_by text;
alter table day_bounds add column if not exists edited_by text;
