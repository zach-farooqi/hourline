-- Employees request a department change; owner/admin approve.
alter table members add column if not exists dept_requested text;
