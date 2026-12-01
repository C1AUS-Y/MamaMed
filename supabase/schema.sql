create extension if not exists pgcrypto;

create table if not exists public.medicines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  dose text not null,
  time text not null,
  instructions text default 'As prescribed',
  frequency text not null default 'daily' check (frequency in ('daily','weekly','interval','custom')),
  interval_value integer check (interval_value is null or interval_value > 0),
  interval_unit text check (interval_unit is null or interval_unit in ('hours','days','weeks')),
  days_of_week integer[] not null default '{}',
  start_date date not null default current_date,
  end_date date,
  schedule_config jsonb not null default '{}'::jsonb,
  taken_today boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  type text not null default 'Other',
  notes text,
  record_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.symptoms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  note text,
  logged_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  amount numeric(12,2) not null check (amount >= 0),
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.medicines enable row level security;
alter table public.medical_records enable row level security;
alter table public.symptoms enable row level security;
alter table public.expenses enable row level security;

do $$ declare t text; begin
  foreach t in array array['medicines','medical_records','symptoms','expenses'] loop
    execute format('drop policy if exists "Users manage own %s" on public.%s', t, t);
    execute format('create policy "Users manage own %s" on public.%s for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t, t);
  end loop;
end $$;

