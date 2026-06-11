-- =========================================================
-- ScanFix — Database Schema
-- Run this in the Supabase SQL editor.
-- =========================================================

-- 1. Enums --------------------------------------------------
create type public.app_role as enum ('admin', 'staff');
create type public.asset_status as enum ('Active', 'Fault Reported', 'Under Maintenance', 'Resolved', 'Retired');
create type public.issue_status as enum ('open', 'resolved');
create type public.maintenance_status as enum ('pending', 'in_progress', 'completed');

-- 2. Profiles -----------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.app_role not null default 'staff',
  photo_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Security definer role check (avoids recursive RLS)
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = _user_id and role = _role
  );
$$;

create or replace function public.current_role()
returns public.app_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Auto-create profile on signup (role from metadata, default staff)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce((new.raw_user_meta_data->>'role')::public.app_role, 'staff')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create policy "Profiles viewable by authenticated"
  on public.profiles for select to authenticated using (true);

create policy "Users update own profile"
  on public.profiles for update to authenticated using (auth.uid() = id);

-- 3. Assets -------------------------------------------------
create table public.assets (
  id uuid primary key default gen_random_uuid(),
  asset_code text not null unique,
  name text not null,
  category text not null,
  location text not null,
  department text,
  status public.asset_status not null default 'Active',
  notes text,
  assigned_to text,
  image text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.assets enable row level security;

create policy "Assets readable by authenticated"
  on public.assets for select to authenticated using (true);

create policy "Admins insert assets"
  on public.assets for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

create policy "Admins update assets"
  on public.assets for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins delete assets"
  on public.assets for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- 4. Issues -------------------------------------------------
create table public.issues (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  type text not null,
  note text,
  reported_by uuid references auth.users(id) on delete set null,
  status public.issue_status not null default 'open',
  resolution_note text,
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.issues enable row level security;

create policy "Issues readable by authenticated"
  on public.issues for select to authenticated using (true);

create policy "Authenticated can report issues"
  on public.issues for insert to authenticated
  with check (auth.uid() = reported_by);

create policy "Admins update issues"
  on public.issues for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins delete issues"
  on public.issues for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- 5. Scan logs ----------------------------------------------
create table public.scan_logs (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  scanned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.scan_logs enable row level security;

create policy "Scan logs readable by authenticated"
  on public.scan_logs for select to authenticated using (true);

create policy "Authenticated can insert scans"
  on public.scan_logs for insert to authenticated
  with check (auth.uid() = scanned_by);

-- 6. Maintenance --------------------------------------------
create table public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.assets(id) on delete cascade,
  description text not null,
  status public.maintenance_status not null default 'pending',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.maintenance_logs enable row level security;

create policy "Maintenance readable by authenticated"
  on public.maintenance_logs for select to authenticated using (true);

create policy "Authenticated can request maintenance"
  on public.maintenance_logs for insert to authenticated
  with check (auth.uid() = created_by);

create policy "Admins update maintenance"
  on public.maintenance_logs for update to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "Admins delete maintenance"
  on public.maintenance_logs for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

-- 7. Indexes ------------------------------------------------
create index on public.assets (status);
create index on public.assets (created_at desc);
create index on public.issues (asset_id);
create index on public.issues (status);
create index on public.scan_logs (asset_id);
create index on public.scan_logs (created_at desc);
create index on public.maintenance_logs (asset_id);

-- 8. Updated_at triggers -----------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

create trigger assets_touch before update on public.assets
  for each row execute function public.touch_updated_at();
create trigger maintenance_touch before update on public.maintenance_logs
  for each row execute function public.touch_updated_at();
