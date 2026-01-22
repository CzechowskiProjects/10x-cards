-- ============================================================================
-- Migration: Disable all RLS policies for profiles and plans tables
-- Description: Drops all existing RLS policies while keeping RLS enabled
-- Tables affected: public.profiles, public.plans
-- Dependencies: 20260119120000_create_profiles_table.sql, 20260119120100_create_plans_table.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Drop all RLS policies for profiles table
-- ----------------------------------------------------------------------------
-- DESTRUCTIVE OPERATION: This removes all access control policies for profiles
-- After this migration, authenticated users will have no access to profiles
-- until new policies are created
-- ----------------------------------------------------------------------------

drop policy if exists "authenticated users can view own profile" on public.profiles;
drop policy if exists "authenticated users can insert own profile" on public.profiles;
drop policy if exists "authenticated users can update own profile" on public.profiles;
drop policy if exists "anonymous users cannot view profiles" on public.profiles;
drop policy if exists "anonymous users cannot insert profiles" on public.profiles;
drop policy if exists "anonymous users cannot update profiles" on public.profiles;

-- ----------------------------------------------------------------------------
-- 2. Drop all RLS policies for plans table
-- ----------------------------------------------------------------------------
-- DESTRUCTIVE OPERATION: This removes all access control policies for plans
-- After this migration, authenticated users will have no access to plans
-- until new policies are created
-- ----------------------------------------------------------------------------

-- Drop SELECT policies
drop policy if exists "authenticated users can view own plans" on public.plans;
drop policy if exists "anonymous users cannot view plans" on public.plans;

-- Drop INSERT policies
drop policy if exists "authenticated users can insert own plans" on public.plans;
drop policy if exists "anonymous users cannot insert plans" on public.plans;

-- Drop UPDATE policies
drop policy if exists "authenticated users can update own plans" on public.plans;
drop policy if exists "anonymous users cannot update plans" on public.plans;

-- Drop DELETE policies
drop policy if exists "authenticated users can delete own plans" on public.plans;
drop policy if exists "anonymous users cannot delete plans" on public.plans;

-- ----------------------------------------------------------------------------
-- Note: Row Level Security (RLS) remains ENABLED on both tables
-- ----------------------------------------------------------------------------
-- RLS is still active, but with no policies defined, all access is denied
-- by default. You will need to create new policies to grant access.
-- ----------------------------------------------------------------------------
