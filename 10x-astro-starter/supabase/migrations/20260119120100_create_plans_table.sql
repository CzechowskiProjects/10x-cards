-- ============================================================================
-- Migration: Create plans table
-- Description: Creates the plans table for storing AI-generated garden plans
-- Tables affected: public.plans
-- Dependencies: public.profiles
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Create plans table
-- ----------------------------------------------------------------------------
-- This table stores AI-generated garden planting plans in an N:1 relationship
-- with profiles. Each user can have multiple plans, and each plan belongs to
-- exactly one user.
-- ----------------------------------------------------------------------------

create table public.plans (
  -- Primary key: auto-generated UUID
  id uuid default gen_random_uuid() primary key,
  
  -- Foreign key: references profiles.id with cascade delete
  -- When a user is deleted, all their plans are automatically deleted
  user_id uuid references public.profiles(id) on delete cascade not null,
  
  -- Plan content fields
  -- title: AI-generated short description (3-100 characters enforced by CHECK)
  title text not null check (length(title) >= 3 and length(title) <= 100),
  
  -- user_input: User's garden description and expectations
  -- CHECK constraint ensures non-empty string; length validation (20-5000) handled by application
  user_input text not null check (trim(user_input) != ''),
  
  -- ai_response: Full AI-generated plan in markdown format
  -- Length validation (max 50000) handled by application layer
  ai_response text not null,
  
  -- Timestamp fields (UTC timezone)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- ----------------------------------------------------------------------------
-- 2. Add table and column comments
-- ----------------------------------------------------------------------------
-- Comments provide documentation for database schema and help with maintenance
-- ----------------------------------------------------------------------------

comment on table public.plans is 'Zapisane plany nasadzeń wygenerowane przez AI. Relacja N:1 z profiles.';
comment on column public.plans.id is 'Unikalny identyfikator planu (UUID)';
comment on column public.plans.user_id is 'Identyfikator użytkownika - właściciela planu';
comment on column public.plans.title is 'Tytuł planu generowany przez AI (3-100 znaków)';
comment on column public.plans.user_input is 'Opis ogrodu i oczekiwania użytkownika (20-5000 znaków, walidacja aplikacyjna)';
comment on column public.plans.ai_response is 'Pełna odpowiedź AI z planem nasadzeń w formacie markdown (max 50000 znaków, walidacja aplikacyjna)';
comment on column public.plans.created_at is 'Data utworzenia planu (UTC)';
comment on column public.plans.updated_at is 'Data ostatniej aktualizacji planu (UTC)';

-- ----------------------------------------------------------------------------
-- 3. Create composite index for optimized queries
-- ----------------------------------------------------------------------------
-- This index optimizes the main query: listing user's plans sorted by creation date
-- The composite index covers both filtering (user_id) and sorting (created_at DESC)
-- This eliminates the need for separate indexes on user_id and created_at
-- ----------------------------------------------------------------------------

create index plans_user_created_idx on public.plans(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Enable Row Level Security
-- ----------------------------------------------------------------------------
-- RLS ensures users can only access their own plans
-- ----------------------------------------------------------------------------

alter table public.plans enable row level security;

-- ----------------------------------------------------------------------------
-- 5. Create RLS policies for plans - SELECT
-- ----------------------------------------------------------------------------
-- Users can only view their own plans
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to view their own plans
-- Rationale: Users need to read their saved plans to display in UI
create policy "authenticated users can view own plans"
  on public.plans for select
  to authenticated
  using (auth.uid() = user_id);

-- Policy: Deny anonymous users from viewing plans
-- Rationale: Plans are private and require authentication
create policy "anonymous users cannot view plans"
  on public.plans for select
  to anon
  using (false);

-- ----------------------------------------------------------------------------
-- 6. Create RLS policies for plans - INSERT
-- ----------------------------------------------------------------------------
-- Users can only create plans for themselves
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to insert their own plans
-- Rationale: Users need to save AI-generated plans
-- with check ensures user_id matches the authenticated user
create policy "authenticated users can insert own plans"
  on public.plans for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Policy: Deny anonymous users from inserting plans
-- Rationale: Plan creation requires authentication
create policy "anonymous users cannot insert plans"
  on public.plans for insert
  to anon
  with check (false);

-- ----------------------------------------------------------------------------
-- 7. Create RLS policies for plans - UPDATE
-- ----------------------------------------------------------------------------
-- Users can only update their own plans (e.g., edit title)
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to update their own plans
-- Rationale: Users may want to edit plan titles or other metadata
create policy "authenticated users can update own plans"
  on public.plans for update
  to authenticated
  using (auth.uid() = user_id);

-- Policy: Deny anonymous users from updating plans
-- Rationale: Plan updates require authentication
create policy "anonymous users cannot update plans"
  on public.plans for update
  to anon
  using (false);

-- ----------------------------------------------------------------------------
-- 8. Create RLS policies for plans - DELETE
-- ----------------------------------------------------------------------------
-- Users can only delete their own plans
-- ----------------------------------------------------------------------------

-- Policy: Allow authenticated users to delete their own plans
-- Rationale: Users should be able to remove unwanted plans
create policy "authenticated users can delete own plans"
  on public.plans for delete
  to authenticated
  using (auth.uid() = user_id);

-- Policy: Deny anonymous users from deleting plans
-- Rationale: Plan deletion requires authentication
create policy "anonymous users cannot delete plans"
  on public.plans for delete
  to anon
  using (false);

-- ----------------------------------------------------------------------------
-- 9. Create trigger for plans.updated_at
-- ----------------------------------------------------------------------------
-- Automatically updates updated_at before each update operation
-- Uses the handle_updated_at() function created in the profiles migration
-- ----------------------------------------------------------------------------

create trigger plans_updated_at
  before update on public.plans
  for each row execute procedure public.handle_updated_at();
