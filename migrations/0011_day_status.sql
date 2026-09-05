alter table day_bounds add column if not exists day_status text not null default 'working';
