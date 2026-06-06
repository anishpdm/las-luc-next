-- =============================================================================
-- Auth + roles + Row Level Security
--
-- The 4 legacy user types (admin / admin_staff / college_staff / student) are
-- modeled on top of Supabase Auth via a `profiles` table that links an
-- auth.users row to its role and the legacy domain-row id.
--
-- Business logic runs in Next.js Route Handlers using the SERVICE ROLE key
-- (which bypasses RLS). RLS below is defense-in-depth for any direct/anon
-- access via the public Supabase client.
-- =============================================================================

set search_path = lms, public;

do $$ begin
  create type lms.app_role as enum ('admin', 'admin_staff', 'college_staff', 'student', 'trainer');
exception when duplicate_object then null; end $$;

create table if not exists lms.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        lms.app_role not null,
  ref_id      integer,                 -- id of the row in admin/admin_staff/college_staff/student
  email       text,
  full_name   text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper: current user's role (security definer so it can read profiles)
-- ---------------------------------------------------------------------------
create or replace function lms.current_role()
returns lms.app_role
language sql stable security definer
set search_path = lms, public
as $$
  select role from lms.profiles where id = auth.uid();
$$;

create or replace function lms.is_admin()
returns boolean
language sql stable security definer
set search_path = lms, public
as $$
  select exists (select 1 from lms.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------------------------------------------------------------------------
-- Auto-create a profile when a new auth user is created.
-- Role + ref_id are passed via the signup `raw_user_meta_data`.
-- ---------------------------------------------------------------------------
create or replace function lms.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = lms, public
as $$
begin
  insert into lms.profiles (id, role, ref_id, email, full_name)
  values (
    new.id,
    coalesce((new.raw_user_meta_data ->> 'role')::lms.app_role, 'student'),
    nullif(new.raw_user_meta_data ->> 'ref_id', '')::integer,
    new.email,
    new.raw_user_meta_data ->> 'full_name'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function lms.handle_new_user();

-- ---------------------------------------------------------------------------
-- Enable RLS on all domain tables. Service role bypasses these automatically.
-- ---------------------------------------------------------------------------
do $$
declare t text;
begin
  for t in
    select tablename from pg_tables where schemaname = 'lms' and tablename <> 'profiles'
  loop
    execute format('alter table lms.%I enable row level security;', t);
  end loop;
end $$;

alter table lms.profiles enable row level security;

-- Profiles: a user can read their own profile; admins can read all.
create policy "own profile read" on lms.profiles
  for select using (id = auth.uid() or lms.is_admin());

-- Admin has full read/write on every domain table (broad policy for the
-- admin portal; finer-grained role policies are added per-table over time).
do $$
declare t text;
begin
  for t in
    select tablename from pg_tables where schemaname = 'lms' and tablename <> 'profiles'
  loop
    execute format($f$
      create policy "admin full access" on lms.%I
        for all using (lms.is_admin()) with check (lms.is_admin());
    $f$, t);
  end loop;
end $$;

-- Students can read their own record + their batch's sessions/tasks/materials.
create policy "student reads self" on lms.student
  for select using (
    id = (select ref_id from lms.profiles where id = auth.uid() and role = 'student')
  );
