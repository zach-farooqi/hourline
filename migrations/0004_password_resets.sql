create table if not exists password_resets (
  id text primary key,
  user_id text not null,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used boolean not null default false
);
create index if not exists password_resets_hash_idx on password_resets (token_hash);
