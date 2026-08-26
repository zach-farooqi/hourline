-- Hourline app schema (Pryd company layer + personal tracker)

create table if not exists companies (
  id text primary key,
  name text not null,
  owner_email text not null,
  created_at timestamptz not null default now()
);

create table if not exists members (
  user_id text primary key,
  company_id text not null references companies(id) on delete cascade,
  email text not null,
  name text not null,
  role text not null check (role in ('owner', 'admin', 'employee')),
  department text not null default 'Operations',
  initials text not null,
  tone text not null default '#4e8d88',
  photo_url text,
  admin_requested boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists members_email_idx on members (lower(email));
create index if not exists members_company_idx on members (company_id);

create table if not exists invites (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  email text not null,
  name text not null,
  department text not null,
  invited_by text not null,
  created_at timestamptz not null default now()
);
create index if not exists invites_email_idx on invites (lower(email));

create table if not exists categories (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  name text not null,
  kind text not null,
  builtin boolean not null default false
);
create index if not exists categories_company_idx on categories (company_id);

create table if not exists statuses (
  id text primary key,
  company_id text not null references companies(id) on delete cascade,
  name text not null,
  builtin boolean not null default false
);

create table if not exists day_bounds (
  person_id text not null,
  date text not null,
  wake text,
  sleep text,
  primary key (person_id, date)
);

create table if not exists tasks (
  id text primary key,
  person_id text not null,
  date text not null,
  name text not null,
  category_id text not null,
  status_id text not null,
  start_hm text,
  end_hm text,
  notes text not null default '',
  assignment_id text
);
create index if not exists tasks_person_date_idx on tasks (person_id, date);

create table if not exists assignments (
  id text primary key,
  company_id text not null,
  person_id text not null,
  title text not null,
  department text not null default '',
  notes text not null default '',
  due text,
  state text not null default 'open',
  group_id text,
  target_label text
);
create index if not exists assignments_person_idx on assignments (person_id);

create table if not exists conversations (
  id text primary key,
  company_id text not null,
  kind text not null,
  title text not null
);

create table if not exists conversation_members (
  conversation_id text not null,
  user_id text not null,
  primary key (conversation_id, user_id)
);

create table if not exists messages (
  id text primary key,
  conversation_id text not null,
  sender_id text not null,
  body text not null,
  at timestamptz not null default now()
);
create index if not exists messages_convo_idx on messages (conversation_id, at);

create table if not exists notices (
  id text primary key,
  person_id text not null,
  title text not null,
  body text not null,
  at timestamptz not null default now(),
  read boolean not null default false,
  kind text not null default 'info',
  related_person_id text
);
create index if not exists notices_person_idx on notices (person_id);
