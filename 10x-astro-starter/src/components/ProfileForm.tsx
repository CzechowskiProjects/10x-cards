import { useState, useEffect, useMemo, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";

import { Leaf } from "lucide-react";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { UpdateProfileCommand, ErrorResponseDTO } from "@/types";
import {
  CLIMATE_ZONES,
  SUNLIGHT_OPTIONS,
  SOIL_TYPES,
  GARDEN_SIZES,
  type ClimateZone,
  type SunlightOption,
  type SoilType,
  type GardenSize,
} from "@/types";
import {
  CLIMATE_ZONE_OPTIONS,
  SUNLIGHT_OPTIONS_WITH_LABELS,
  SOIL_TYPE_OPTIONS,
  GARDEN_SIZE_OPTIONS,
  getFieldLabel,
} from "@/lib/utils/profile";

/**
 * Props for ProfileForm component
 */
interface ProfileFormProps {
  /** User session from Supabase Auth */
  session: Session | null;
  /** Optional return URL for redirect after save */
  returnUrl?: string;
}

/**
 * ProfileForm Component
 *
 * Main React component managing the profile form logic.
 * Handles validation, API calls, loading states, and form submission.
 *
 * Features:
 * - Profile loading from Supabase
 * - Client-side validation (all fields required)
 * - Optimistic update with rollback on error
 * - Toast notifications for success and errors
 * - Form state management (dirty, valid, loading, saving)
 *
 * @component
 * @example
 * ```tsx
 * <ProfileForm session={session} returnUrl="/dashboard" />
 * ```
 */
export default function ProfileForm({ session, returnUrl }: ProfileFormProps) {
  const [formValues, setFormValues] = useState<UpdateProfileCommand>({
    climate_zone: undefined,
    sunlight: undefined,
    soil_type: undefined,
    garden_size: undefined,
  });
  const [initialValues, setInitialValues] = useState<UpdateProfileCommand>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);

  const supabase = useSupabaseClient();

  /**
   * Validates a single profile field
   */
  const validateProfileField = (field: keyof UpdateProfileCommand, value: string | undefined): string | null => {
    if (!value) {
      return "To pole jest wymagane";
    }

    // Validate enum values
    switch (field) {
      case "climate_zone":
        if (!CLIMATE_ZONES.includes(value as ClimateZone)) {
          return "Nieprawidłowa strefa klimatyczna";
        }
        break;
      case "sunlight":
        if (!SUNLIGHT_OPTIONS.includes(value as SunlightOption)) {
          return "Nieprawidłowe nasłonecznienie";
        }
        break;
      case "soil_type":
        if (!SOIL_TYPES.includes(value as SoilType)) {
          return "Nieprawidłowy typ gleby";
        }
        break;
      case "garden_size":
        if (!GARDEN_SIZES.includes(value as GardenSize)) {
          return "Nieprawidłowa wielkość ogrodu";
        }
        break;
    }

    return null;
  };

  /**
   * Validates the entire form
   */
  const validateForm = (): boolean => {
    const allErrors: Record<string, string> = {};
    let isValid = true;

    (Object.keys(formValues) as (keyof UpdateProfileCommand)[]).forEach((field) => {
      const error = validateProfileField(field, formValues[field]);
      if (error) {
        allErrors[field] = error;
        isValid = false;
      }
    });

    setErrors(allErrors);
    return isValid;
  };

  /**
   * Checks if form has changes
   */
  const hasChanges = useMemo(() => {
    return JSON.stringify(formValues) !== JSON.stringify(initialValues);
  }, [formValues, initialValues]);

  /**
   * Checks if form is valid
   */
  const isValid = useMemo(() => {
    return (
      formValues.climate_zone !== undefined &&
      formValues.sunlight !== undefined &&
      formValues.soil_type !== undefined &&
      formValues.garden_size !== undefined &&
      Object.keys(errors).length === 0
    );
  }, [formValues, errors]);

  /**
   * Loads user profile from Supabase
   */
  const loadProfile = useCallback(async () => {
    if (!supabase || !session) {
      setError({
        error: "Brak sesji użytkownika",
        code: "NO_SESSION",
      });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        // User is not authenticated - redirect to login
        window.location.href = "/login?returnUrl=/profile";
        return;
      }

      const { data, error: profileError } = await supabase.from("profiles").select("*").eq("id", user.id).single();

      if (profileError) {
        // Handle specific error codes
        if (profileError.code === "PGRST116") {
          // Profile not found - should not happen due to trigger, but handle gracefully
          setError({
            error: "Profil nie został znaleziony",
            code: "NOT_FOUND",
          });
          toast.error("Profil nie został znaleziony. Utwórz profil.");
          setIsLoading(false);
          return;
        }
        if (profileError.message?.includes("JWT") || profileError.code === "PGRST301") {
          // Authentication error
          window.location.href = "/login?returnUrl=/profile";
          return;
        }
        throw profileError;
      }

      // Set form values from profile
      const profileData: UpdateProfileCommand = {
        climate_zone: data.climate_zone || undefined,
        sunlight: data.sunlight || undefined,
        soil_type: data.soil_type || undefined,
        garden_size: data.garden_size || undefined,
      };

      setFormValues(profileData);
      setInitialValues(profileData);
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error(String(err));

      // Handle network errors
      if (
        errorObj.message.includes("network") ||
        errorObj.message.includes("timeout") ||
        errorObj.message.includes("fetch")
      ) {
        setError({
          error: "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.",
          code: "NETWORK_ERROR",
        });
        toast.error("Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.");
      } else {
        const errorMessage = errorObj.message || "Nie udało się załadować profilu";
        setError({
          error: errorMessage,
          code: "LOAD_ERROR",
          details: { originalError: err },
        });
        toast.error("Nie udało się załadować profilu");
      }
    } finally {
      setIsLoading(false);
    }
  }, [session, supabase]);

  /**
   * Handles field change with validation
   */
  const handleFieldChange = (field: keyof UpdateProfileCommand, value: string) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    setIsDirty(true);

    // Validate onChange
    const error = validateProfileField(field, value);
    if (error) {
      setErrors((prev) => ({ ...prev, [field]: error }));
    } else {
      setErrors((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== field)));
    }
  };

  /**
   * Focuses the first field with error
   */
  const focusFirstError = () => {
    const firstErrorField = Object.keys(errors)[0];
    if (firstErrorField) {
      const element = document.getElementById(firstErrorField);
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  /**
   * Submits the form with optimistic update
   */
  const submitForm = async () => {
    // Validate before save
    if (!validateForm()) {
      toast.error("Wypełnij wszystkie pola poprawnie");
      // Focus and scroll to first error field
      setTimeout(() => {
        focusFirstError();
      }, 100);
      return;
    }

    // Check if there are changes
    if (!hasChanges) {
      toast.info("Brak zmian do zapisania");
      return;
    }

    if (!supabase) {
      toast.error("Błąd konfiguracji. Skontaktuj się z administratorem.");
      return;
    }

    setIsSaving(true);
    setError(null);

    // Save previous values for rollback
    const previousValues = { ...initialValues };

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        throw new Error("User not authenticated");
      }

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({
          climate_zone: formValues.climate_zone,
          sunlight: formValues.sunlight,
          soil_type: formValues.soil_type,
          garden_size: formValues.garden_size,
        })
        .eq("id", user.id)
        .select()
        .single();

      if (updateError) {
        // Handle specific error codes
        if (updateError.code === "23514") {
          // CHECK constraint violation - invalid enum value
          // Try to extract field name from error message if possible
          const errorMessage = updateError.message || "";
          let fieldName: keyof UpdateProfileCommand | undefined;

          // Try to identify which field has the error from the message
          if (errorMessage.includes("climate_zone")) {
            fieldName = "climate_zone";
          } else if (errorMessage.includes("sunlight")) {
            fieldName = "sunlight";
          } else if (errorMessage.includes("soil_type")) {
            fieldName = "soil_type";
          } else if (errorMessage.includes("garden_size")) {
            fieldName = "garden_size";
          }

          if (fieldName) {
            setErrors((prev) => ({
              ...prev,
              [fieldName]: "Nieprawidłowa wartość",
            }));
            toast.error(`Nieprawidłowa wartość w polu ${getFieldLabel(fieldName)}`);
          } else {
            toast.error("Nieprawidłowa wartość w jednym z pól");
          }

          // Re-validate form to show errors
          validateForm();
          // Rollback optimistic update
          setFormValues(previousValues);
          throw updateError;
        }
        if (updateError.code === "42501" || updateError.message?.includes("permission")) {
          // Permission error
          toast.error("Brak uprawnień do wykonania tej operacji");
          throw updateError;
        }
        if (updateError.message?.includes("JWT") || updateError.code === "PGRST301") {
          // Authentication error
          window.location.href = "/login?returnUrl=/profile";
          return;
        }
        throw updateError;
      }

      // Update initial values
      const updatedValues: UpdateProfileCommand = {
        climate_zone: data.climate_zone || undefined,
        sunlight: data.sunlight || undefined,
        soil_type: data.soil_type || undefined,
        garden_size: data.garden_size || undefined,
      };

      setInitialValues(updatedValues);
      setIsDirty(false);
      toast.success("Profil zapisany pomyślnie");

      // Optional: redirect after save
      if (returnUrl) {
        setTimeout(() => {
          window.location.href = returnUrl;
        }, 1000);
      }
    } catch (err) {
      // Rollback optimistic update
      setFormValues(previousValues);

      // Check if error was already handled
      if (error && error.code === "VALIDATION_ERROR") {
        // Error already handled above
        return;
      }

      // Handle network errors
      const errorObj = err instanceof Error ? err : new Error(String(err));
      if (
        errorObj.message.includes("network") ||
        errorObj.message.includes("timeout") ||
        errorObj.message.includes("fetch")
      ) {
        setError({
          error: "Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.",
          code: "NETWORK_ERROR",
        });
        toast.error("Brak połączenia z internetem. Sprawdź połączenie i spróbuj ponownie.");
      } else {
        const errorMessage = errorObj.message || "Nie udało się zapisać profilu";
        setError({
          error: errorMessage,
          code: "SAVE_ERROR",
          details: { originalError: err },
        });
        toast.error("Nie udało się zapisać profilu");
      }
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handles form submission
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitForm();
  };

  /**
   * Resets form to initial values
   */
  const handleReset = () => {
    setFormValues(initialValues);
    setErrors({});
    setIsDirty(false);
    // Focus first field after reset
    setTimeout(() => {
      document.getElementById("climate_zone")?.focus();
    }, 100);
  };

  /**
   * Handles keyboard shortcuts
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && isDirty) {
      e.preventDefault();
      handleReset();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  // Load profile on mount
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Handle beforeunload if form is dirty
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
          <Skeleton className="h-10 w-24" />
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error && !isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Błąd</CardTitle>
          <CardDescription role="alert">{error.error}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={loadProfile} variant="outline" aria-label="Spróbuj ponownie załadować profil">
            Spróbuj ponownie
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle id="profile-form-title" className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-primary" aria-hidden="true" />
          Konfiguracja specyfiki ogrodu
        </CardTitle>
        <CardDescription id="profile-form-description">
          Uzupełnij specyfikę ogrodu. Dane są używane do generowania spersonalizowanych aranżacji.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- ESC/Ctrl+Enter shortcuts for form */}
        <form
          onSubmit={handleSubmit}
          onKeyDown={handleKeyDown}
          className="space-y-6"
          aria-labelledby="profile-form-title"
          aria-describedby="profile-form-description"
          noValidate
        >
          {/* Climate Zone Field */}
          <div className="space-y-2">
            <Label
              htmlFor="climate_zone"
              className={errors.climate_zone ? "text-destructive" : ""}
              aria-required="true"
            >
              {getFieldLabel("climate_zone")}
              <span className="text-destructive ml-1" aria-label="wymagane">
                *
              </span>
            </Label>
            <Select
              value={formValues.climate_zone || ""}
              onValueChange={(value) => handleFieldChange("climate_zone", value)}
              disabled={isSaving}
            >
              <SelectTrigger
                id="climate_zone"
                aria-invalid={!!errors.climate_zone}
                aria-describedby={
                  errors.climate_zone ? "climate_zone-error climate_zone-description" : "climate_zone-description"
                }
                aria-required="true"
                className={errors.climate_zone ? "border-destructive focus-visible:ring-destructive/20" : ""}
              >
                <SelectValue placeholder="Wybierz strefę klimatyczną" />
              </SelectTrigger>
              <SelectContent>
                {CLIMATE_ZONE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id="climate_zone-description" className="sr-only">
              Wybierz strefę klimatyczną zgodną z Twoją lokalizacją w Polsce
            </p>
            {errors.climate_zone && (
              <p id="climate_zone-error" className="text-sm text-destructive" role="alert" aria-live="polite">
                {errors.climate_zone}
              </p>
            )}
          </div>

          {/* Sunlight Field */}
          <div className="space-y-2">
            <Label htmlFor="sunlight" className={errors.sunlight ? "text-destructive" : ""} aria-required="true">
              {getFieldLabel("sunlight")}
              <span className="text-destructive ml-1" aria-label="wymagane">
                *
              </span>
            </Label>
            <Select
              value={formValues.sunlight || ""}
              onValueChange={(value) => handleFieldChange("sunlight", value)}
              disabled={isSaving}
            >
              <SelectTrigger
                id="sunlight"
                aria-invalid={!!errors.sunlight}
                aria-describedby={errors.sunlight ? "sunlight-error sunlight-description" : "sunlight-description"}
                aria-required="true"
                className={errors.sunlight ? "border-destructive focus-visible:ring-destructive/20" : ""}
              >
                <SelectValue placeholder="Wybierz nasłonecznienie" />
              </SelectTrigger>
              <SelectContent>
                {SUNLIGHT_OPTIONS_WITH_LABELS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id="sunlight-description" className="sr-only">
              Wybierz poziom nasłonecznienia w Twoim ogrodzie
            </p>
            {errors.sunlight && (
              <p id="sunlight-error" className="text-sm text-destructive" role="alert" aria-live="polite">
                {errors.sunlight}
              </p>
            )}
          </div>

          {/* Soil Type Field */}
          <div className="space-y-2">
            <Label htmlFor="soil_type" className={errors.soil_type ? "text-destructive" : ""} aria-required="true">
              {getFieldLabel("soil_type")}
              <span className="text-destructive ml-1" aria-label="wymagane">
                *
              </span>
            </Label>
            <Select
              value={formValues.soil_type || ""}
              onValueChange={(value) => handleFieldChange("soil_type", value)}
              disabled={isSaving}
            >
              <SelectTrigger
                id="soil_type"
                aria-invalid={!!errors.soil_type}
                aria-describedby={errors.soil_type ? "soil_type-error soil_type-description" : "soil_type-description"}
                aria-required="true"
                className={errors.soil_type ? "border-destructive focus-visible:ring-destructive/20" : ""}
              >
                <SelectValue placeholder="Wybierz typ gleby" />
              </SelectTrigger>
              <SelectContent>
                {SOIL_TYPE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id="soil_type-description" className="sr-only">
              Wybierz typ gleby dominujący w Twoim ogrodzie
            </p>
            {errors.soil_type && (
              <p id="soil_type-error" className="text-sm text-destructive" role="alert" aria-live="polite">
                {errors.soil_type}
              </p>
            )}
          </div>

          {/* Garden Size Field */}
          <div className="space-y-2">
            <Label htmlFor="garden_size" className={errors.garden_size ? "text-destructive" : ""} aria-required="true">
              {getFieldLabel("garden_size")}
              <span className="text-destructive ml-1" aria-label="wymagane">
                *
              </span>
            </Label>
            <Select
              value={formValues.garden_size || ""}
              onValueChange={(value) => handleFieldChange("garden_size", value)}
              disabled={isSaving}
            >
              <SelectTrigger
                id="garden_size"
                aria-invalid={!!errors.garden_size}
                aria-describedby={
                  errors.garden_size ? "garden_size-error garden_size-description" : "garden_size-description"
                }
                aria-required="true"
                className={errors.garden_size ? "border-destructive focus-visible:ring-destructive/20" : ""}
              >
                <SelectValue placeholder="Wybierz wielkość ogrodu" />
              </SelectTrigger>
              <SelectContent>
                {GARDEN_SIZE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p id="garden_size-description" className="sr-only">
              Wybierz przybliżoną wielkość Twojego ogrodu w metrach kwadratowych
            </p>
            {errors.garden_size && (
              <p id="garden_size-error" className="text-sm text-destructive" role="alert" aria-live="polite">
                {errors.garden_size}
              </p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t">
            <Button
              type="submit"
              disabled={isSaving || !isValid || !hasChanges}
              aria-label="Zapisz specyfikę ogrodu"
              aria-busy={isSaving}
            >
              {isSaving ? (
                <>
                  <span className="sr-only">Zapisywanie zmian</span>
                  Zapisywanie...
                </>
              ) : (
                "Zapisz"
              )}
            </Button>
            {isDirty && (
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={isSaving}
                aria-label="Anuluj zmiany i przywróć poprzednie wartości"
              >
                Anuluj
              </Button>
            )}
            {!hasChanges && isValid && (
              <p className="text-sm text-muted-foreground flex items-center" role="status" aria-live="polite">
                Wszystkie pola są wypełnione poprawnie
              </p>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
