# GardenPlanner AI - Schemat bazy danych PostgreSQL

## Przegląd

Schemat bazy danych dla MVP GardenPlanner AI składa się z dwóch głównych tabel:
- `profiles` - Profil preferencji ogrodniczych użytkownika (relacja 1:1 z `auth.users`)
- `plans` - Zapisane plany nasadzeń wygenerowane przez AI (relacja N:1 z `profiles`)

Baza danych wykorzystuje PostgreSQL 15.x przez Supabase z pełnym wsparciem Row Level Security (RLS) dla bezpieczeństwa danych użytkowników.

---

## 1. Tabele

### 1.1 Tabela `profiles`

Profil preferencji ogrodniczych użytkownika. Relacja 1:1 z `auth.users` przez klucz podstawowy `id`.

```sql
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  climate_zone text check (climate_zone in ('5a', '5b', '6a', '6b', '7a', '7b')),
  sunlight text check (sunlight in ('full_sun', 'partial_shade', 'full_shade')),
  soil_type text check (soil_type in ('clay', 'sandy', 'loam', 'universal')),
  garden_size text check (garden_size in ('small', 'medium', 'large')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

**Kolumny:**

| Nazwa | Typ | Nullable | Opis |
|-------|-----|----------|------|
| `id` | `uuid` | NOT NULL | Klucz podstawowy, referencja do `auth.users.id` |
| `climate_zone` | `text` | NULL | Strefa klimatyczna: '5a', '5b', '6a', '6b', '7a', '7b' |
| `sunlight` | `text` | NULL | Nasłonecznienie: 'full_sun', 'partial_shade', 'full_shade' |
| `soil_type` | `text` | NULL | Typ gleby: 'clay', 'sandy', 'loam', 'universal' |
| `garden_size` | `text` | NULL | Wielkość ogrodu: 'small', 'medium', 'large' |
| `created_at` | `timestamptz` | NOT NULL | Data utworzenia profilu (UTC) |
| `updated_at` | `timestamptz` | NOT NULL | Data ostatniej aktualizacji (UTC) |

**Ograniczenia:**
- `PRIMARY KEY` na `id`
- `FOREIGN KEY` na `id` → `auth.users(id)` z `ON DELETE CASCADE`
- `CHECK` constraints dla wartości enum-like w polach preferencji
- Wszystkie pola preferencji są opcjonalne (NULL) - umożliwia utworzenie profilu przy pierwszym logowaniu bez wymuszania wypełnienia

**Komentarze:**
```sql
comment on table public.profiles is 'Profil preferencji ogrodniczych użytkownika. Relacja 1:1 z auth.users.';
comment on column public.profiles.id is 'Identyfikator użytkownika (UUID z auth.users)';
comment on column public.profiles.climate_zone is 'Strefa klimatyczna Polski: 5a, 5b, 6a, 6b, 7a, 7b';
comment on column public.profiles.sunlight is 'Poziom nasłonecznienia działki';
comment on column public.profiles.soil_type is 'Typ gleby w ogrodzie';
comment on column public.profiles.garden_size is 'Wielkość ogrodu: small (<50m²), medium (50-200m²), large (>200m²)';
comment on column public.profiles.created_at is 'Data utworzenia profilu (UTC)';
comment on column public.profiles.updated_at is 'Data ostatniej aktualizacji profilu (UTC)';
```

---

### 1.2 Tabela `plans`

Zapisane plany nasadzeń wygenerowane przez AI. Relacja N:1 z `profiles` przez `user_id`.

```sql
create table public.plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null check (length(title) >= 3 and length(title) <= 100),
  user_input text not null check (trim(user_input) != ''),
  ai_response text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

**Kolumny:**

| Nazwa | Typ | Nullable | Opis |
|-------|-----|----------|------|
| `id` | `uuid` | NOT NULL | Klucz podstawowy, generowany automatycznie |
| `user_id` | `uuid` | NOT NULL | Identyfikator użytkownika (właściciela planu) |
| `title` | `text` | NOT NULL | Tytuł planu (3-100 znaków, generowany przez AI) |
| `user_input` | `text` | NOT NULL | Opis ogrodu i oczekiwania użytkownika (min. 20 znaków, max 5000 znaków - walidacja aplikacyjna) |
| `ai_response` | `text` | NOT NULL | Pełna odpowiedź AI z planem nasadzeń (max 50000 znaków - walidacja aplikacyjna) |
| `created_at` | `timestamptz` | NOT NULL | Data utworzenia planu (UTC) |
| `updated_at` | `timestamptz` | NOT NULL | Data ostatniej aktualizacji (UTC) |

**Ograniczenia:**
- `PRIMARY KEY` na `id`
- `FOREIGN KEY` na `user_id` → `profiles(id)` z `ON DELETE CASCADE`
- `CHECK` constraint dla `title`: długość 3-100 znaków
- `CHECK` constraint dla `user_input`: nie może być pustym stringiem (po trim)
- `NOT NULL` dla wszystkich pól wymaganych
- Walidacja długości `user_input` (20-5000) i `ai_response` (max 50000) odbywa się na poziomie aplikacji

**Komentarze:**
```sql
comment on table public.plans is 'Zapisane plany nasadzeń wygenerowane przez AI. Relacja N:1 z profiles.';
comment on column public.plans.id is 'Unikalny identyfikator planu (UUID)';
comment on column public.plans.user_id is 'Identyfikator użytkownika - właściciela planu';
comment on column public.plans.title is 'Tytuł planu generowany przez AI (3-100 znaków)';
comment on column public.plans.user_input is 'Opis ogrodu i oczekiwania użytkownika (20-5000 znaków, walidacja aplikacyjna)';
comment on column public.plans.ai_response is 'Pełna odpowiedź AI z planem nasadzeń w formacie markdown (max 50000 znaków, walidacja aplikacyjna)';
comment on column public.plans.created_at is 'Data utworzenia planu (UTC)';
comment on column public.plans.updated_at is 'Data ostatniej aktualizacji planu (UTC)';
```

---

## 2. Relacje między tabelami

### 2.1 Relacja `profiles` ↔ `auth.users`
- **Typ:** 1:1 (jeden-do-jednego)
- **Implementacja:** `profiles.id` → `auth.users.id`
- **Kardynalność:** Każdy użytkownik ma dokładnie jeden profil
- **Cascade:** `ON DELETE CASCADE` - usunięcie użytkownika usuwa profil

### 2.2 Relacja `plans` ↔ `profiles`
- **Typ:** N:1 (wiele-do-jednego)
- **Implementacja:** `plans.user_id` → `profiles.id`
- **Kardynalność:** Jeden użytkownik może mieć wiele planów
- **Cascade:** `ON DELETE CASCADE` - usunięcie użytkownika usuwa wszystkie jego plany

**Diagram relacji:**
```
auth.users (1) ──< (1) profiles (1) ──< (N) plans
```

---

## 3. Indeksy

### 3.1 Indeks złożony dla optymalizacji zapytań listujących plany

```sql
create index plans_user_created_idx on public.plans(user_id, created_at desc);
```

**Uzasadnienie:**
- Optymalizuje główne zapytanie: `SELECT * FROM plans WHERE user_id = ? ORDER BY created_at DESC`
- Indeks złożony pokrywa zarówno filtrowanie (`user_id`) jak i sortowanie (`created_at DESC`)
- Eliminuje potrzebę osobnych indeksów na `user_id` i `created_at`

**Uwaga:** Indeks na `PRIMARY KEY` (`id`) jest tworzony automatycznie przez PostgreSQL.

---

## 4. Row Level Security (RLS)

### 4.1 Włączenie RLS

```sql
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
```

### 4.2 Polityki bezpieczeństwa dla `profiles`

```sql
-- Użytkownik może przeglądać tylko swój profil
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Użytkownik może aktualizować tylko swój profil
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Użytkownik może tworzyć tylko swój profil
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);
```

**Zasada:** Użytkownik widzi i edytuje tylko swój własny profil. Brak dostępu do danych innych użytkowników.

### 4.3 Polityki bezpieczeństwa dla `plans`

```sql
-- Użytkownik może przeglądać tylko swoje plany
create policy "Users can view own plans"
  on public.plans for select
  using (auth.uid() = user_id);

-- Użytkownik może tworzyć tylko swoje plany
create policy "Users can insert own plans"
  on public.plans for insert
  with check (auth.uid() = user_id);

-- Użytkownik może aktualizować tylko swoje plany
create policy "Users can update own plans"
  on public.plans for update
  using (auth.uid() = user_id);

-- Użytkownik może usuwać tylko swoje plany
create policy "Users can delete own plans"
  on public.plans for delete
  using (auth.uid() = user_id);
```

**Zasada:** Użytkownik ma pełny CRUD tylko dla swoich planów. Brak dostępu do planów innych użytkowników.

---

## 5. Triggers

### 5.1 Automatyczne tworzenie profilu przy rejestracji

```sql
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

**Funkcjonalność:**
- Automatycznie tworzy rekord w `profiles` z wartościami NULL dla pól preferencji
- Umożliwia rozróżnienie nowego użytkownika od użytkownika z uzupełnionym profilem
- Uruchamiany po wstawieniu nowego użytkownika w `auth.users`

### 5.2 Automatyczna aktualizacja `updated_at`

```sql
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Trigger dla tabeli profiles
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- Trigger dla tabeli plans
create trigger plans_updated_at
  before update on public.plans
  for each row execute procedure public.handle_updated_at();
```

**Funkcjonalność:**
- Automatycznie aktualizuje `updated_at` przy każdym UPDATE
- Uruchamiany przed aktualizacją wiersza
- Ustawia czas w UTC

---

## 6. Kompletny skrypt SQL

```sql
-- ============================================================================
-- GardenPlanner AI - Database Schema
-- PostgreSQL 15.x (Supabase)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tabela profiles
-- ----------------------------------------------------------------------------

create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  climate_zone text check (climate_zone in ('5a', '5b', '6a', '6b', '7a', '7b')),
  sunlight text check (sunlight in ('full_sun', 'partial_shade', 'full_shade')),
  soil_type text check (soil_type in ('clay', 'sandy', 'loam', 'universal')),
  garden_size text check (garden_size in ('small', 'medium', 'large')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table public.profiles is 'Profil preferencji ogrodniczych użytkownika. Relacja 1:1 z auth.users.';
comment on column public.profiles.id is 'Identyfikator użytkownika (UUID z auth.users)';
comment on column public.profiles.climate_zone is 'Strefa klimatyczna Polski: 5a, 5b, 6a, 6b, 7a, 7b';
comment on column public.profiles.sunlight is 'Poziom nasłonecznienia działki';
comment on column public.profiles.soil_type is 'Typ gleby w ogrodzie';
comment on column public.profiles.garden_size is 'Wielkość ogrodu: small (<50m²), medium (50-200m²), large (>200m²)';
comment on column public.profiles.created_at is 'Data utworzenia profilu (UTC)';
comment on column public.profiles.updated_at is 'Data ostatniej aktualizacji profilu (UTC)';

-- ----------------------------------------------------------------------------
-- 2. Tabela plans
-- ----------------------------------------------------------------------------

create table public.plans (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null check (length(title) >= 3 and length(title) <= 100),
  user_input text not null check (trim(user_input) != ''),
  ai_response text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

comment on table public.plans is 'Zapisane plany nasadzeń wygenerowane przez AI. Relacja N:1 z profiles.';
comment on column public.plans.id is 'Unikalny identyfikator planu (UUID)';
comment on column public.plans.user_id is 'Identyfikator użytkownika - właściciela planu';
comment on column public.plans.title is 'Tytuł planu generowany przez AI (3-100 znaków)';
comment on column public.plans.user_input is 'Opis ogrodu i oczekiwania użytkownika (20-5000 znaków, walidacja aplikacyjna)';
comment on column public.plans.ai_response is 'Pełna odpowiedź AI z planem nasadzeń w formacie markdown (max 50000 znaków, walidacja aplikacyjna)';
comment on column public.plans.created_at is 'Data utworzenia planu (UTC)';
comment on column public.plans.updated_at is 'Data ostatniej aktualizacji planu (UTC)';

-- ----------------------------------------------------------------------------
-- 3. Indeksy
-- ----------------------------------------------------------------------------

create index plans_user_created_idx on public.plans(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.plans enable row level security;

-- Polityki dla profiles
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Polityki dla plans
create policy "Users can view own plans"
  on public.plans for select
  using (auth.uid() = user_id);

create policy "Users can insert own plans"
  on public.plans for insert
  with check (auth.uid() = user_id);

create policy "Users can update own plans"
  on public.plans for update
  using (auth.uid() = user_id);

create policy "Users can delete own plans"
  on public.plans for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. Triggers
-- ----------------------------------------------------------------------------

-- Automatyczne tworzenie profilu przy rejestracji
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Automatyczna aktualizacja updated_at
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

create trigger plans_updated_at
  before update on public.plans
  for each row execute procedure public.handle_updated_at();
```

---

## 7. Uwagi i wyjaśnienia

### 7.1 Decyzje projektowe

1. **Opcjonalne pola profilu (NULL):**
   - Pola preferencji (`climate_zone`, `sunlight`, `soil_type`, `garden_size`) są opcjonalne
   - Umożliwia utworzenie profilu przy pierwszym logowaniu bez wymuszania wypełnienia
   - Walidacja kompletności profilu odbywa się na poziomie aplikacji przed generowaniem planu

2. **Walidacja długości pól tekstowych:**
   - `title`: CHECK constraint w bazie (3-100 znaków)
   - `user_input`: CHECK constraint dla pustego stringa w bazie, walidacja długości (20-5000) w aplikacji
   - `ai_response`: Walidacja długości (max 50000) tylko w aplikacji

3. **Użycie `gen_random_uuid()` zamiast `uuid_generate_v4()`:**
   - PostgreSQL 13+ (Supabase używa 15.x) ma wbudowaną funkcję `gen_random_uuid()`
   - Nie wymaga rozszerzenia `uuid-ossp`

4. **TIMESTAMPTZ dla wszystkich dat:**
   - Wszystkie kolumny czasowe używają `timestamp with time zone`
   - Zapewnia poprawną obsługę stref czasowych
   - Wartości przechowywane w UTC

5. **Złożony indeks zamiast osobnych:**
   - Jeden indeks `(user_id, created_at desc)` zamiast dwóch osobnych
   - Optymalizuje główne zapytanie listujące plany użytkownika
   - Eliminuje przedwczesną optymalizację

6. **Fizyczne usuwanie (ON DELETE CASCADE):**
   - Brak soft delete w MVP
   - Usunięcie użytkownika automatycznie usuwa profil i wszystkie plany
   - Prostsze w implementacji dla MVP

7. **Brak denormalizacji danych z Google OAuth:**
   - Email, display_name, avatar_url dostępne przez `auth.users`
   - Nie duplikujemy danych w tabeli `profiles`

### 7.2 Normalizacja

Schemat jest znormalizowany do **3NF (Third Normal Form)**:
- Każda tabela reprezentuje jedną encję
- Brak redundancji danych
- Wszystkie zależności są przez klucze obce
- Brak zależności przechodnich

### 7.3 Skalowalność

Schemat jest przygotowany na skalowanie:
- Indeksy zoptymalizowane pod główne zapytania
- RLS zapewnia bezpieczeństwo bez wpływu na wydajność
- Struktura pozwala na łatwe dodanie nowych funkcji (np. wersjonowanie planów, wyszukiwanie pełnotekstowe)

### 7.4 Potencjalne rozszerzenia (poza MVP)

1. **Soft delete:** Dodanie kolumny `deleted_at` do tabeli `plans`
2. **Wyszukiwanie pełnotekstowe:** Indeks GIN dla `user_input` i `ai_response`
3. **Wersjonowanie planów:** Tabela `plan_versions` dla historii zmian
4. **Rate limiting:** Tabela `api_requests` do śledzenia limitów
5. **Partycjonowanie:** Partycjonowanie tabeli `plans` przy >100k rekordów
6. **Denormalizacja OAuth:** Kopiowanie email/display_name do `profiles` dla szybszych zapytań
7. **Indeksy dla wyszukiwania podobnych profili:** Złożone indeksy na pola preferencji

---

## 8. Przykładowe zapytania

### 8.1 Sprawdzenie kompletności profilu

```sql
select 
  id,
  climate_zone is not null as has_climate_zone,
  sunlight is not null as has_sunlight,
  soil_type is not null as has_soil_type,
  garden_size is not null as has_garden_size,
  (climate_zone is not null and 
   sunlight is not null and 
   soil_type is not null and 
   garden_size is not null) as is_complete
from public.profiles
where id = auth.uid();
```

### 8.2 Lista planów użytkownika (optymalizowane przez indeks)

```sql
select 
  id,
  title,
  created_at,
  updated_at
from public.plans
where user_id = auth.uid()
order by created_at desc;
```

### 8.3 Szczegóły planu

```sql
select 
  id,
  title,
  user_input,
  ai_response,
  created_at,
  updated_at
from public.plans
where id = $1 and user_id = auth.uid();
```

### 8.4 Aktualizacja tytułu planu

```sql
update public.plans
set title = $1
where id = $2 and user_id = auth.uid();
-- updated_at automatycznie aktualizowane przez trigger
```

---

## 9. Migracje

Schemat powinien być wdrażany przez migracje Supabase w kolejności:

1. Utworzenie tabel (`profiles`, `plans`)
2. Dodanie komentarzy
3. Utworzenie indeksów
4. Włączenie RLS
5. Utworzenie polityk RLS
6. Utworzenie funkcji triggerowych
7. Utworzenie triggerów

---

## 10. Weryfikacja schematu

Po wdrożeniu schematu, zweryfikuj:

```sql
-- Sprawdzenie tabel
select table_name 
from information_schema.tables 
where table_schema = 'public' 
  and table_name in ('profiles', 'plans');

-- Sprawdzenie indeksów
select indexname, indexdef 
from pg_indexes 
where schemaname = 'public' 
  and tablename in ('profiles', 'plans');

-- Sprawdzenie polityk RLS
select tablename, policyname, permissive, roles, cmd, qual 
from pg_policies 
where schemaname = 'public';

-- Sprawdzenie triggerów
select trigger_name, event_manipulation, event_object_table, action_statement
from information_schema.triggers
where trigger_schema = 'public';
```

---

**Wersja:** 1.0  
**Data:** 2024  
**Status:** Gotowy do implementacji MVP
