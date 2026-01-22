-- ============================================================================
-- Migration: Create profiles table
-- Description: Creates the profiles table for storing user gardening preferences
-- Tables affected: public.profiles
-- Dependencies: auth.users (Supabase Auth)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create profiles table
-- ----------------------------------------------------------------------------
-- This table stores gardening preferences for each user in a 1:1 relationship
-- with auth.users. All preference fields are nullable to allow profile creation
-- at registration without forcing users to fill in preferences immediately.
-- ----------------------------------------------------------------------------

create table public.profiles (
  -- Primary key: references auth.users.id with cascade delete
  id uuid references auth.users on delete cascade primary key,
  
  -- Gardening preference fields (all nullable for flexible onboarding)
  climate_zone text check (climate_zone in ('5a', '5b', '6a', '6b', '7a', '7b')),
  sunlight text check (sunlight in ('full_sun', 'partial_shade', 'full_shade')),
  soil_type text check (soil_type in ('clay', 'sandy', 'loam', 'universal')),
  garden_size text check (garden_size in ('small', 'medium', 'large')),
  
  -- Timestamp fields (UTC timezone)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ----------------------------------------------------------------------------
-- 2. Add table and column comments
-- ----------------------------------------------------------------------------
-- Comments provide documentation for database schema and help with maintenance
-- ----------------------------------------------------------------------------

comment on table public.profiles is 'Profil preferencji ogrodniczych użytkownika. Relacja 1:1 z auth.users.';
comment on column public.profiles.id is 'Identyfikator użytkownika (UUID z auth.users)';
comment on column public.profiles.climate_zone is 'Strefa klimatyczna Polski: 5a, 5b, 6a, 6b, 7a, 7b';
comment on column public.profiles.sunlight is 'Poziom nasłonecznienia działki';
comment on column public.profiles.soil_type is 'Typ gleby w ogrodzie';
comment on column public.profiles.garden_size is 'Wielkość ogrodu: small (<50m²), medium (50-200m²), large (>200m²)';
comment on column public.profiles.created_at is 'Data utworzenia profilu (UTC)';
comment on column public.profiles.updated_at is 'Data ostatniej aktualizacji profilu (UTC)';

-- ----------------------------------------------------------------------------
-- 3. Enable Row Level Security
-- ----------------------------------------------------------------------------
-- RLS ensures users can only access their own profile data
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- ----------------------------------------------------------------------------
-- 4. Create RLS policies for profiles
-- ----------------------------------------------------------------------------
-- Policies are granular (one per operation) and cover both anon and authenticated roles
-- Even though anon users won't have profiles, we define policies for completeness
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to view their own profile
-- Rationale: Users need to read their preferences to display in UI
create policy "authenticated users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Policy: Allow authenticated users to insert their own profile
-- Rationale: Profile creation happens automatically via trigger, but policy allows manual creation
create policy "authenticated users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Policy: Allow authenticated users to update their own profile
-- Rationale: Users need to update their gardening preferences
create policy "authenticated users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Policy: Deny anonymous users from viewing profiles
-- Rationale: Profiles are private and require authentication
create policy "anonymous users cannot view profiles"
  on public.profiles for select
  to anon
  using (false);

-- Policy: Deny anonymous users from inserting profiles
-- Rationale: Profile creation requires authentication
create policy "anonymous users cannot insert profiles"
  on public.profiles for insert
  to anon
  with check (false);

-- Policy: Deny anonymous users from updating profiles
-- Rationale: Profile updates require authentication
create policy "anonymous users cannot update profiles"
  on public.profiles for update
  to anon
  using (false);

-- ----------------------------------------------------------------------------
-- 5. Create trigger function for automatic updated_at
-- ----------------------------------------------------------------------------
-- This function updates the updated_at timestamp on every row update
-- ----------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- ----------------------------------------------------------------------------
-- 6. Create trigger for profiles.updated_at
-- ----------------------------------------------------------------------------
-- Automatically updates updated_at before each update operation
-- ----------------------------------------------------------------------------

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Create trigger function for automatic profile creation
-- ----------------------------------------------------------------------------
-- This function automatically creates a profile when a new user registers
-- All preference fields are left as NULL, allowing users to complete their profile later
-- ----------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

-- ----------------------------------------------------------------------------
-- 8. Create trigger for automatic profile creation on user registration
-- ----------------------------------------------------------------------------
-- Fires after a new user is inserted into auth.users
-- security definer allows the function to bypass RLS policies
-- ----------------------------------------------------------------------------

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
