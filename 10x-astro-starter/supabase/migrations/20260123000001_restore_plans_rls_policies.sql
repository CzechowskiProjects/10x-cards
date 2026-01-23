-- ============================================================================
-- Migration: Restore RLS policies for plans table
-- Description: Restores RLS policies for plans table to allow authenticated users to access their own plans
-- Tables affected: public.plans
-- Dependencies: 20260119120100_create_plans_table.sql, 20260119120200_disable_all_rls_policies.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Restore RLS policies for plans table
-- ----------------------------------------------------------------------------
-- These policies allow authenticated users to view, insert, update, and delete their own plans
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to view their own plans
create policy "authenticated users can view own plans"
  on public.plans for select
  to authenticated
  using (auth.uid() = user_id);

-- Policy: Deny anonymous users from viewing plans
create policy "anonymous users cannot view plans"
  on public.plans for select
  to anon
  using (false);

-- Policy: Allow authenticated users to insert their own plans
create policy "authenticated users can insert own plans"
  on public.plans for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Policy: Deny anonymous users from inserting plans
create policy "anonymous users cannot insert plans"
  on public.plans for insert
  to anon
  with check (false);

-- Policy: Allow authenticated users to update their own plans
create policy "authenticated users can update own plans"
  on public.plans for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Policy: Deny anonymous users from updating plans
create policy "anonymous users cannot update plans"
  on public.plans for update
  to anon
  using (false);

-- Policy: Allow authenticated users to delete their own plans
create policy "authenticated users can delete own plans"
  on public.plans for delete
  to authenticated
  using (auth.uid() = user_id);

-- Policy: Deny anonymous users from deleting plans
create policy "anonymous users cannot delete plans"
  on public.plans for delete
  to anon
  using (false);
