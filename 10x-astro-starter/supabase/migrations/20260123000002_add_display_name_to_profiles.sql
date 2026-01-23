-- ============================================================================
-- Migration: Add display_name column to profiles table
-- Description: Adds optional display_name field for user-friendly name display
-- Tables affected: public.profiles
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Add display_name column to profiles table
-- ----------------------------------------------------------------------------
-- This column stores an optional user-chosen display name.
-- It is nullable to maintain backwards compatibility.
-- ----------------------------------------------------------------------------

alter table public.profiles
  add column if not exists display_name text;

-- ----------------------------------------------------------------------------
-- 2. Add column comment
-- ----------------------------------------------------------------------------

comment on column public.profiles.display_name is 'Opcjonalna nazwa wyświetlana użytkownika';
