-- Run this in Supabase SQL Editor if the original schema was already applied.
alter table public.medicines add column if not exists frequency text not null default 'daily';
alter table public.medicines add column if not exists interval_value integer;
alter table public.medicines add column if not exists interval_unit text;
alter table public.medicines add column if not exists days_of_week integer[] not null default '{}';
alter table public.medicines add column if not exists start_date date not null default current_date;
alter table public.medicines add column if not exists end_date date;
alter table public.medicines add column if not exists notes text;
alter table public.medicines add column if not exists schedule_config jsonb not null default '{}'::jsonb;

-- If the table does not exist at all, run supabase/schema.sql instead.
