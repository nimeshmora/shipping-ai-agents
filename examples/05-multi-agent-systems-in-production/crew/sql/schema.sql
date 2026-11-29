-- Chapter 6. The crew's tables. Run this once, in the Supabase SQL editor or with:
--   psql "$DATABASE_URL" -f sql/schema.sql

create table if not exists conversations (
  id         uuid primary key default gen_random_uuid(),
  user_id    text not null,                 -- who owns it: the name that goes with the API key
  created_at timestamptz not null default now()
);

create table if not exists messages (
  id              bigint generated always as identity primary key,
  conversation_id uuid not null references conversations (id) on delete cascade,
  role            text not null check (role in ('user', 'assistant')),
  content         text not null,
  created_at      timestamptz not null default now()
);

-- Chapter 13. Actions that wait for a person to say yes.
create table if not exists approvals (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations (id) on delete cascade,
  user_id         text not null,
  tool            text not null,
  input           jsonb not null,
  status          text not null default 'waiting' check (status in ('waiting', 'approved', 'rejected')),
  result          jsonb,
  created_at      timestamptz not null default now()
);

create index if not exists messages_by_conversation on messages (conversation_id, id);
