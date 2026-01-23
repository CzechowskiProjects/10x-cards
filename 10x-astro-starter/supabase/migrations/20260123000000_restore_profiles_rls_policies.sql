-- ============================================================================
-- Migration: Restore RLS policies for profiles table
-- Description: Restores basic RLS policies for profiles table to allow authenticated users to access their own profiles
-- Tables affected: public.profiles
-- Dependencies: 20260119120000_create_profiles_table.sql, 20260119120200_disable_all_rls_policies.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Restore RLS policies for profiles table
-- ----------------------------------------------------------------------------
-- These policies allow authenticated users to view, insert, and update their own profiles
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to view their own profile
create policy "authenticated users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Policy: Allow authenticated users to insert their own profile
create policy "authenticated users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Policy: Allow authenticated users to update their own profile
create policy "authenticated users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id);

-- Policy: Deny anonymous users from viewing profiles
create policy "anonymous users cannot view profiles"
  on public.profiles for select
  to anon
  using (false);

-- Policy: Deny anonymous users from inserting profiles
create policy "anonymous users cannot insert profiles"
  on public.profiles for insert
  to anon
  with check (false);

-- Policy: Deny anonymous users from updating profiles
create policy "anonymous users cannot update profiles"
  on public.profiles for update
  to anon
  using (false);
