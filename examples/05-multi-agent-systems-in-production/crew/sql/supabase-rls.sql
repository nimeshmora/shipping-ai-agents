-- Chapter 6. Run this on Supabase only, after schema.sql.
--
-- Supabase lets browsers read tables directly through its Data API, using the project's
-- public "anon" key. Without Row Level Security, anyone with that key can read every row.
--
-- Only the crew's server reads these tables, and it connects as the database owner,
-- which isn't limited by Row Level Security. So: turn it on, and add no policies.
-- The Data API then returns no rows from these tables to anybody.

alter table conversations enable row level security;
alter table messages      enable row level security;
alter table approvals     enable row level security;

-- If one day a browser should read its own user's conversations directly, you'd add a policy like this.
-- auth.uid() is the id of the user who logged in with Supabase Auth.
--
--   create policy "people read their own conversations" on conversations
--     for select to authenticated
--     using ((select auth.uid())::text = user_id);
