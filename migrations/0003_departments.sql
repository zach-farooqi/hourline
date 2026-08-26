create table if not exists departments (
  id text primary key,
  company_id text not null,
  name text not null
);
create unique index if not exists departments_company_name_idx on departments (company_id, lower(name));
create index if not exists departments_company_idx on departments (company_id);
