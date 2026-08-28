-- Include/exclude a member from Team dashboard hour totals.
alter table members add column if not exists count_in_team boolean not null default true;
