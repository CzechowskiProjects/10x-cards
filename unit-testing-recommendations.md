# Rekomendacje testów jednostkowych - Analiza projektu

## Priorytet 1: Funkcje utility (Pure Functions) ⭐⭐⭐

### 1.1 `formatPlanDate()` - `src/lib/utils/plans.ts`

**Dlaczego warto testować:**
- Czysta funkcja bez side effects
- Złożona logika formatowania dat z wieloma przypadkami brzegowymi
- Używa logiki warunkowej (dzisiaj, wczoraj, X dni temu, pełna data)
- Wpływa na UX - błędy są natychmiast widoczne dla użytkownika
- Łatwa do testowania - tylko input/output

**Przykładowe test cases:**
```typescript
describe('formatPlanDate', () => {
  it('should return "dzisiaj" for today', () => {
    const today = new Date().toISOString();
    expect(formatPlanDate(today)).toBe('dzisiaj');
  });

  it('should return "wczoraj" for yesterday', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(formatPlanDate(yesterday.toISOString())).toBe('wczoraj');
  });

  it('should return "X dni temu" for dates within last week', () => {
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    expect(formatPlanDate(threeDaysAgo.toISOString())).toBe('3 dni temu');
  });

  it('should return full date format for older dates', () => {
    const oldDate = '2025-12-01T10:00:00Z';
    expect(formatPlanDate(oldDate)).toBe('1 grudnia 2025');
  });

  it('should handle all months correctly', () => {
    // Test all 12 months
  });
});
```

---

### 1.2 `formatPlansCount()` - `src/lib/utils/dashboard.ts`

**Dlaczego warto testować:**
- Czysta funkcja z logiką pluralizacji polskiej
- Złożone reguły językowe (1 plan, 2-4 plany, 5+ planów, specjalne przypadki 12-14)
- Wiele przypadków brzegowych
- Błędy są widoczne dla użytkownika
- Łatwa do testowania

**Przykładowe test cases:**
```typescript
describe('formatPlansCount', () => {
  it('should return "0 planów" for 0', () => {
    expect(formatPlansCount(0)).toBe('0 planów');
  });

  it('should return "1 plan" for 1', () => {
    expect(formatPlansCount(1)).toBe('1 plan');
  });

  it('should return "plany" for 2-4', () => {
    expect(formatPlansCount(2)).toBe('2 plany');
    expect(formatPlansCount(3)).toBe('3 plany');
    expect(formatPlansCount(4)).toBe('4 plany');
  });

  it('should return "planów" for 5-9', () => {
    expect(formatPlansCount(5)).toBe('5 planów');
    expect(formatPlansCount(9)).toBe('9 planów');
  });

  it('should return "planów" for 12-14 (special case)', () => {
    expect(formatPlansCount(12)).toBe('12 planów');
    expect(formatPlansCount(13)).toBe('13 planów');
    expect(formatPlansCount(14)).toBe('14 planów');
  });

  it('should return "plany" for 22-24', () => {
    expect(formatPlansCount(22)).toBe('22 plany');
    expect(formatPlansCount(24)).toBe('24 plany');
  });

  it('should return "planów" for 25+', () => {
    expect(formatPlansCount(25)).toBe('25 planów');
    expect(formatPlansCount(100)).toBe('100 planów');
  });
});
```

---

### 1.3 `calculateProfileCompletion()` - `src/lib/utils/dashboard.ts`

**Dlaczego warto testować:**
- Czysta funkcja obliczająca procent
- Używana w wielu miejscach (dashboard, profile status)
- Prosta logika, ale ważna dla UX
- Łatwa do testowania

**Przykładowe test cases:**
```typescript
describe('calculateProfileCompletion', () => {
  it('should return 0 for null profile', () => {
    expect(calculateProfileCompletion(null)).toBe(0);
  });

  it('should return 0 for empty profile', () => {
    expect(calculateProfileCompletion({} as ProfileDTO)).toBe(0);
  });

  it('should return 25 for 1 field filled', () => {
    const profile = { climate_zone: '6a' } as ProfileDTO;
    expect(calculateProfileCompletion(profile)).toBe(25);
  });

  it('should return 50 for 2 fields filled', () => {
    const profile = { climate_zone: '6a', sunlight: 'full_sun' } as ProfileDTO;
    expect(calculateProfileCompletion(profile)).toBe(50);
  });

  it('should return 100 for all fields filled', () => {
    const profile = {
      climate_zone: '6a',
      sunlight: 'full_sun',
      soil_type: 'loam',
      garden_size: 'medium'
    } as ProfileDTO;
    expect(calculateProfileCompletion(profile)).toBe(100);
  });
});
```

---

### 1.4 `getMissingFields()` - `src/lib/services/profile.service.ts`

**Dlaczego warto testować:**
- Czysta funkcja sprawdzająca kompletność profilu
- Używana w wielu miejscach (walidacja, alerty)
- Prosta logika, ale krytyczna dla funkcjonalności
- Łatwa do testowania

**Przykładowe test cases:**
```typescript
describe('getMissingFields', () => {
  it('should return all fields for empty profile', () => {
    const profile = {} as Profile;
    expect(getMissingFields(profile)).toEqual([
      'climate_zone',
      'sunlight',
      'soil_type',
      'garden_size'
    ]);
  });

  it('should return empty array for complete profile', () => {
    const profile = {
      climate_zone: '6a',
      sunlight: 'full_sun',
      soil_type: 'loam',
      garden_size: 'medium'
    } as Profile;
    expect(getMissingFields(profile)).toEqual([]);
  });

  it('should return only missing fields', () => {
    const profile = {
      climate_zone: '6a',
      sunlight: null,
      soil_type: 'loam',
      garden_size: null
    } as Profile;
    expect(getMissingFields(profile)).toEqual(['sunlight', 'garden_size']);
  });
});
```

---

### 1.5 Funkcje label mapping - `src/lib/utils/profile.ts`

**Dlaczego warto testować:**
- Czyste funkcje mapujące enumy na polskie etykiety
- Używane w całej aplikacji do wyświetlania danych
- Błędy są natychmiast widoczne
- Łatwe do testowania

**Funkcje do testowania:**
- `getSunlightLabel()`
- `getSoilTypeLabel()`
- `getGardenSizeLabel()`
- `getFieldLabel()`

**Przykładowe test cases:**
```typescript
describe('getSunlightLabel', () => {
  it('should return correct Polish label for full_sun', () => {
    expect(getSunlightLabel('full_sun')).toBe('Pełne słońce');
  });

  it('should return correct Polish label for partial_shade', () => {
    expect(getSunlightLabel('partial_shade')).toBe('Półcień');
  });

  it('should return correct Polish label for full_shade', () => {
    expect(getSunlightLabel('full_shade')).toBe('Cień');
  });
});
```

---

## Priorytet 2: Funkcje walidacji ⭐⭐⭐

### 2.1 Walidacja w `TextareaWithCounter` - logika licznika znaków

**Dlaczego warto testować:**
- Złożona logika walidacji z wieloma stanami
- Logika kolorów (green/yellow/red) na podstawie procentu
- Wpływa na UX - feedback dla użytkownika
- Wiele przypadków brzegowych

**Elementy do testowania:**
- Funkcja `updateCounter()` - obliczanie stanu licznika
- Logika kolorów (green < 80%, yellow 80-95%, red >= 95%)
- Walidacja min/max length

**Przykładowe test cases:**
```typescript
describe('TextareaWithCounter - updateCounter', () => {
  it('should return green color for < 80% of limit', () => {
    const result = updateCounter('x'.repeat(100), 500);
    expect(result.color).toBe('green');
  });

  it('should return yellow color for 80-95% of limit', () => {
    const result = updateCounter('x'.repeat(400), 500);
    expect(result.color).toBe('yellow');
  });

  it('should return red color for >= 95% of limit', () => {
    const result = updateCounter('x'.repeat(475), 500);
    expect(result.color).toBe('red');
  });

  it('should validate min length correctly', () => {
    const result = updateCounter('x'.repeat(10), 500, 20);
    expect(result.isValid).toBe(false);
  });

  it('should validate max length correctly', () => {
    const result = updateCounter('x'.repeat(600), 500);
    expect(result.isValid).toBe(false);
  });
});
```

---

### 2.2 Walidacja w `EditPlanTitle` - `validateTitle()`

**Dlaczego warto testować:**
- Walidacja długości tytułu (3-100 znaków)
- Używana przed zapisem planu
- Błędy mogą prowadzić do problemów w bazie danych
- Prosta logika, ale krytyczna

**Przykładowe test cases:**
```typescript
describe('EditPlanTitle - validateTitle', () => {
  it('should reject titles shorter than 3 characters', () => {
    expect(validateTitle('ab')).toBe('Tytuł musi mieć co najmniej 3 znaki');
  });

  it('should accept titles with 3 characters', () => {
    expect(validateTitle('abc')).toBe(null);
  });

  it('should accept titles with 100 characters', () => {
    expect(validateTitle('x'.repeat(100))).toBe(null);
  });

  it('should reject titles longer than 100 characters', () => {
    expect(validateTitle('x'.repeat(101))).toBe('Tytuł może mieć maksymalnie 100 znaków');
  });

  it('should trim whitespace before validation', () => {
    expect(validateTitle('  abc  ')).toBe(null);
    expect(validateTitle('  ab  ')).toBe('Tytuł musi mieć co najmniej 3 znaki');
  });
});
```

---

### 2.3 Walidacja w `GeneratorForm` - `validateInput()` i `validateTitle()`

**Dlaczego warto testować:**
- Walidacja przed generowaniem planu
- Zapobiega niepotrzebnym wywołaniom API
- Prosta logika, ale krytyczna

**Przykładowe test cases:**
```typescript
describe('GeneratorForm - validateInput', () => {
  it('should reject input shorter than 20 characters', () => {
    expect(validateInput('short')).toBe(false);
  });

  it('should accept input with 20 characters', () => {
    expect(validateInput('x'.repeat(20))).toBe(true);
  });

  it('should accept input with 5000 characters', () => {
    expect(validateInput('x'.repeat(5000))).toBe(true);
  });

  it('should reject input longer than 5000 characters', () => {
    expect(validateInput('x'.repeat(5001))).toBe(false);
  });

  it('should trim whitespace before validation', () => {
    expect(validateInput('  ' + 'x'.repeat(20) + '  ')).toBe(true);
    expect(validateInput('  ' + 'x'.repeat(19) + '  ')).toBe(false);
  });
});
```

---

### 2.4 Walidacja w `RegisterForm` - `validateEmail()` i `validateForm()`

**Dlaczego warto testować:**
- Walidacja email i hasła
- Zapobiega nieprawidłowym rejestracjom
- Wiele przypadków brzegowych

**Przykładowe test cases:**
```typescript
describe('RegisterForm - validateEmail', () => {
  it('should accept valid email addresses', () => {
    expect(validateEmail('test@example.com')).toBe(true);
    expect(validateEmail('user.name@domain.co.uk')).toBe(true);
  });

  it('should reject invalid email addresses', () => {
    expect(validateEmail('invalid')).toBe(false);
    expect(validateEmail('@example.com')).toBe(false);
    expect(validateEmail('test@')).toBe(false);
    expect(validateEmail('test@example')).toBe(false);
  });
});

describe('RegisterForm - validateForm', () => {
  it('should validate password length', () => {
    const errors = validateForm({
      email: 'test@example.com',
      password: 'short',
      confirmPassword: 'short'
    });
    expect(errors.password).toBe('Hasło musi mieć minimum 8 znaków');
  });

  it('should validate password match', () => {
    const errors = validateForm({
      email: 'test@example.com',
      password: 'password123',
      confirmPassword: 'password456'
    });
    expect(errors.confirmPassword).toBe('Hasła nie są identyczne');
  });
});
```

---

## Priorytet 3: Serwisy (z mockowaniem) ⭐⭐

### 3.1 `getMissingFieldsLabels()` - `src/lib/utils/dashboard.ts`

**Dlaczego warto testować:**
- Używa `getMissingFields()` (można zmockować)
- Mapuje pola na polskie etykiety
- Używana w UI do wyświetlania błędów
- Łatwa do testowania z mockowaniem

**Przykładowe test cases:**
```typescript
describe('getMissingFieldsLabels', () => {
  it('should return all labels for null profile', () => {
    const labels = getMissingFieldsLabels(null);
    expect(labels).toEqual([
      'Strefa klimatyczna',
      'Nasłonecznienie',
      'Typ gleby',
      'Wielkość ogrodu'
    ]);
  });

  it('should return correct labels for missing fields', () => {
    const profile = {
      climate_zone: null,
      sunlight: 'full_sun',
      soil_type: null,
      garden_size: 'medium'
    } as ProfileDTO;
    
    const labels = getMissingFieldsLabels(profile);
    expect(labels).toEqual(['Strefa klimatyczna', 'Typ gleby']);
  });
});
```

---

## Priorytet 4: Hooks (z react-testing-library) ⭐⭐

### 4.1 `useProfileCheck` - `src/lib/hooks/useProfileCheck.ts`

**Dlaczego warto testować:**
- Złożona logika zarządzania stanem
- Obsługa loading states
- Obsługa błędów
- Używany w wielu komponentach

**Przykładowe test cases:**
```typescript
describe('useProfileCheck', () => {
  it('should return null profile when supabase is null', () => {
    const { result } = renderHook(() => useProfileCheck(null, 'user-id'));
    expect(result.current.profile).toBe(null);
    expect(result.current.isComplete).toBe(false);
  });

  it('should use initialProfile when provided', () => {
    const initialProfile = {
      id: 'user-id',
      climate_zone: '6a',
      sunlight: 'full_sun',
      soil_type: 'loam',
      garden_size: 'medium'
    } as ProfileDTO;

    const { result } = renderHook(() =>
      useProfileCheck(mockSupabase, 'user-id', initialProfile)
    );
    
    expect(result.current.profile).toEqual(initialProfile);
    expect(result.current.isComplete).toBe(true);
  });

  it('should fetch profile from Supabase when not provided', async () => {
    const mockProfile = { id: 'user-id', climate_zone: '6a' } as ProfileDTO;
    mockSupabase.from('profiles').select('*').eq('id', 'user-id').single.mockResolvedValue({
      data: mockProfile,
      error: null
    });

    const { result, waitForNextUpdate } = renderHook(() =>
      useProfileCheck(mockSupabase, 'user-id')
    );

    await waitForNextUpdate();
    expect(result.current.profile).toEqual(mockProfile);
  });
});
```

---

## Priorytet 5: Komponenty z logiką biznesową ⭐

### 5.1 `TextareaWithCounter` - logika licznika

**Dlaczego warto testować:**
- Złożona logika stanu
- Callbacki walidacji
- Wiele przypadków brzegowych

**Przykładowe test cases:**
```typescript
describe('TextareaWithCounter', () => {
  it('should call onValidationChange with false for invalid input', () => {
    const onValidationChange = jest.fn();
    render(
      <TextareaWithCounter
        value="short"
        onChange={() => {}}
        onValidationChange={onValidationChange}
        minLength={20}
      />
    );
    
    expect(onValidationChange).toHaveBeenCalledWith(false);
  });

  it('should update counter color based on percentage', () => {
    const { rerender } = render(
      <TextareaWithCounter value="x".repeat(100) onChange={() => {}} />
    );
    
    // Check green color
    expect(screen.getByText(/100 \/ 5000 znaków/)).toHaveClass('text-green-600');
    
    // Update to 80%
    rerender(<TextareaWithCounter value="x".repeat(4000) onChange={() => {}} />);
    expect(screen.getByText(/4000 \/ 5000 znaków/)).toHaveClass('text-yellow-600');
    
    // Update to 95%
    rerender(<TextareaWithCounter value="x".repeat(4750) onChange={() => {}} />);
    expect(screen.getByText(/4750 \/ 5000 znaków/)).toHaveClass('text-red-600');
  });
});
```

---

### 5.2 `EditPlanTitle` - walidacja i zapis

**Dlaczego warto testować:**
- Walidacja przed zapisem
- Obsługa błędów
- Callbacki

**Przykładowe test cases:**
```typescript
describe('EditPlanTitle', () => {
  it('should validate title length on save', async () => {
    const onSave = jest.fn();
    render(
      <EditPlanTitle
        currentTitle="Old Title"
        onSave={onSave}
        onCancel={() => {}}
      />
    );

    const input = screen.getByLabelText('Edytuj tytuł planu');
    fireEvent.change(input, { target: { value: 'ab' } });
    
    const saveButton = screen.getByLabelText('Zapisz tytuł');
    fireEvent.click(saveButton);

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText(/Tytuł musi mieć co najmniej 3 znaki/)).toBeInTheDocument();
  });

  it('should call onSave with trimmed title', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    render(
      <EditPlanTitle
        currentTitle="Old Title"
        onSave={onSave}
        onCancel={() => {}}
      />
    );

    const input = screen.getByLabelText('Edytuj tytuł planu');
    fireEvent.change(input, { target: { value: '  New Title  ' } });
    
    const saveButton = screen.getByLabelText('Zapisz tytuł');
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('New Title');
    });
  });
});
```

---

## Elementy NIE warto testować jednostkowo (lub niski priorytet)

### ❌ Komponenty UI (shadcn/ui)
- **Dlaczego:** Są to opakowania nad Radix UI, które są już przetestowane
- **Alternatywa:** Testy integracyjne E2E

### ❌ Komponenty prezentacyjne bez logiki
- **Dlaczego:** Tylko renderowanie, brak logiki biznesowej
- **Przykłady:** `PlanCard` (tylko wyświetlanie), `GenerateButton` (tylko UI)

### ❌ Komponenty z dużą zależnością od Supabase
- **Dlaczego:** Wymagają mockowania całego Supabase client
- **Alternatywa:** Testy integracyjne z testową bazą danych

### ❌ Funkcja `cn()` utility
- **Dlaczego:** To tylko wrapper nad `clsx` i `tailwind-merge`, które są już przetestowane

---

## Podsumowanie - Priorytety testowania

### ⭐⭐⭐ Wysoki priorytet (zacznij od tego)
1. **Funkcje utility** - `formatPlanDate()`, `formatPlansCount()`, `calculateProfileCompletion()`
2. **Funkcje walidacji** - wszystkie funkcje walidujące dane wejściowe
3. **Service functions** - `getMissingFields()`, `getMissingFieldsLabels()`

### ⭐⭐ Średni priorytet
4. **Hooks** - `useProfileCheck` (z mockowaniem Supabase)
5. **Komponenty z logiką** - `TextareaWithCounter`, `EditPlanTitle`

### ⭐ Niski priorytet
6. **Komponenty prezentacyjne** - tylko jeśli mają złożoną logikę renderowania

---

## Rekomendowane narzędzia

- **Vitest** - szybki test runner, kompatybilny z Vite
- **@testing-library/react** - testowanie komponentów React
- **@testing-library/react-hooks** - testowanie custom hooks
- **MSW (Mock Service Worker)** - mockowanie API calls
- **@supabase/supabase-js** - mockowanie Supabase client

---

## Metryki sukcesu

- **Coverage cel:** 80%+ dla funkcji utility i walidacji
- **Coverage cel:** 60%+ dla komponentów z logiką biznesową
- **Coverage cel:** 40%+ dla całego projektu
