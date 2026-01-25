import { useState, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { CheckCircle2, AlertCircle, Mail, User, Lock, Pencil } from "lucide-react";
import { toast } from "sonner";

import { PROFILE_UPDATED_EVENT } from "@/components/DashboardGreeting";
import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { ProfileDTO, ErrorResponseDTO } from "@/types";
import { isProfileComplete } from "@/types";
import { getMissingFields } from "@/lib/services/profile.service";
import { calculateProfileCompletion, getProfileStatusColor } from "@/lib/utils/dashboard";

/**
 * Props for ProfileStatusCard component
 */
interface ProfileStatusCardProps {
  /** User session from Supabase Auth */
  session: Session | null;
}

/**
 * ProfileStatusCard Component
 *
 * React island component that displays user profile status (complete/incomplete)
 * with visual indicators and an alert if profile requires completion.
 *
 * Features:
 * - Fetches user profile from Supabase
 * - Checks profile completeness
 * - Displays status with icons and colors
 * - Shows alert with link to profile if incomplete
 * - Displays email and display name
 * - Allows editing email, password, and display name
 * - Loading and error states
 *
 * @component
 * @example
 * ```tsx
 * <ProfileStatusCard session={session} />
 * ```
 */
export default function ProfileStatusCard({ session }: ProfileStatusCardProps) {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<ErrorResponseDTO | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState<string>(session?.user?.email || "");

  // Edit dialogs state
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);
  const [isEditEmailOpen, setIsEditEmailOpen] = useState(false);
  const [isEditPasswordOpen, setIsEditPasswordOpen] = useState(false);

  // Form values for editing
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Saving states
  const [isSavingName, setIsSavingName] = useState(false);
  const [isSavingEmail, setIsSavingEmail] = useState(false);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const supabase = useSupabaseClient();

  /**
   * Loads user profile from Supabase
   */
  const loadProfile = useCallback(async () => {
    if (!supabase || !session?.user?.id) {
      setError({ error: "Brak sesji użytkownika", code: "NO_SESSION" });
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Sesja jest w httpOnly cookies (serwer). Żeby zapytania z RLS działały w kliencie,
      // ustawiamy tokeny w kliencie Supabase (PlansList/PlanDetails robią to samo).
      if (session.access_token && session.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
      }
      if (session.user?.email) setCurrentUserEmail(session.user.email);

      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();

      if (profileError) {
        // Handle 404 (profile not found) - create profile automatically
        if (profileError.code === "PGRST116") {
          // Profile doesn't exist - create it automatically
          const { data: newProfile, error: createError } = await supabase
            .from("profiles")
            .insert({ id: user.id })
            .select()
            .single();

          if (createError) {
            setError({
              error: "Nie udało się utworzyć profilu",
              code: "CREATE_ERROR",
              details: { originalError: createError },
            });
            toast.error("Nie udało się utworzyć profilu. Spróbuj ponownie.");
            return;
          }

          setProfile(newProfile);
          toast.success("Profil został utworzony automatycznie");
          return;
        }
        throw profileError;
      }

      setProfile(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się załadować profilu";
      setError({
        error: errorMessage,
        code: "LOAD_ERROR",
        details: { originalError: err },
      });
      toast.error("Nie udało się załadować profilu");
    } finally {
      setIsLoading(false);
    }
  }, [session, supabase]);

  /**
   * Handles redirect to profile page
   */
  const handleCompleteProfile = () => {
    window.location.href = "/profile";
  };

  /**
   * Handles saving display name
   */
  const handleSaveDisplayName = async () => {
    if (!supabase || !session) return;

    const savedName = newDisplayName.trim() || null;
    setIsSavingName(true);
    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ display_name: savedName })
        .eq("id", session.user.id);

      if (updateError) throw updateError;

      setProfile((prev) => (prev ? { ...prev, display_name: savedName } : null));
      setIsEditNameOpen(false);
      setNewDisplayName("");
      toast.success("Nazwa użytkownika została zaktualizowana");
      // Powiadom DashboardGreeting, żeby odświeżył powitanie bez przeładowania strony
      window.dispatchEvent(new CustomEvent(PROFILE_UPDATED_EVENT, { detail: { displayName: savedName } }));
    } catch {
      toast.error("Nie udało się zaktualizować nazwy użytkownika");
    } finally {
      setIsSavingName(false);
    }
  };

  /**
   * Handles saving email
   */
  const handleSaveEmail = async () => {
    if (!supabase || !newEmail.trim()) return;

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail.trim())) {
      toast.error("Podaj poprawny adres e-mail");
      return;
    }

    setIsSavingEmail(true);
    try {
      const baseUrl = import.meta.env.PUBLIC_SITE_URL || window.location.origin;
      const redirectUrl = `${baseUrl}/dashboard`;

      const { error: updateError } = await supabase.auth.updateUser(
        { email: newEmail.trim() },
        { emailRedirectTo: redirectUrl }
      );

      if (updateError) throw updateError;

      setIsEditEmailOpen(false);
      setNewEmail("");
      toast.success("Link do potwierdzenia zmiany e-maila został wysłany na nowy adres");
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się zaktualizować e-maila";
      if (errorMessage.includes("already registered") || errorMessage.includes("already been registered")) {
        toast.error("Ten adres e-mail jest już zajęty");
      } else if (errorMessage.includes("rate limit")) {
        toast.error("Zbyt wiele prób. Spróbuj ponownie później.");
      } else {
        toast.error(`Nie udało się zaktualizować e-maila: ${errorMessage}`);
      }
    } finally {
      setIsSavingEmail(false);
    }
  };

  /**
   * Handles saving password
   */
  const handleSavePassword = async () => {
    if (!supabase) return;

    // Validate password
    if (newPassword.length < 6) {
      toast.error("Hasło musi mieć co najmniej 6 znaków");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Hasła nie są identyczne");
      return;
    }

    setIsSavingPassword(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateError) throw updateError;

      setIsEditPasswordOpen(false);
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Hasło zostało zmienione");
    } catch {
      toast.error("Nie udało się zmienić hasła");
    } finally {
      setIsSavingPassword(false);
    }
  };

  useEffect(() => {
    if (!session?.user?.id) {
      setError({ error: "Brak sesji użytkownika", code: "NO_SESSION" });
      setIsLoading(false);
      return;
    }
    loadProfile();
  }, [session, loadProfile]);

  // Initialize form values when opening dialogs
  useEffect(() => {
    if (isEditNameOpen && profile?.display_name) {
      setNewDisplayName(profile.display_name);
    }
  }, [isEditNameOpen, profile?.display_name]);

  useEffect(() => {
    if (isEditEmailOpen && currentUserEmail) {
      setNewEmail(currentUserEmail);
    }
  }, [isEditEmailOpen, currentUserEmail]);

  // Calculate profile status
  const isComplete = profile ? isProfileComplete(profile) : false;
  const completionPercentage = calculateProfileCompletion(profile);
  const missingFields = profile ? getMissingFields(profile) : [];

  // Determine status icon and color
  const StatusIcon = isComplete ? CheckCircle2 : AlertCircle;
  const statusColor = getProfileStatusColor(isComplete);
  const statusMessage = isComplete
    ? "Specyfika ogrodu kompletna"
    : `Specyfika ogrodu uzupełniona w ${completionPercentage}%`;

  // Get user data
  const userEmail = currentUserEmail;
  const displayName = profile?.display_name || "";

  // Loading state
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  // Error state
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Status profilu</CardTitle>
          <CardDescription>Wystąpił błąd podczas ładowania profilu</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Błąd</AlertTitle>
            <AlertDescription>{error.error}</AlertDescription>
          </Alert>
          <Button onClick={loadProfile} variant="outline" className="mt-4">
            Spróbuj ponownie
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Success state
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status profilu</CardTitle>
        <CardDescription>Informacje o Twoim koncie i profilu</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Account info section */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">Dane konta</h3>

          {/* Display name */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <User className="h-4 w-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Nazwa użytkownika</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">
                  {displayName || <span className="text-gray-400 italic">Nie ustawiono</span>}
                </p>
              </div>
            </div>
            <Dialog open={isEditNameOpen} onOpenChange={setIsEditNameOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="Edytuj nazwę użytkownika">
                  <Pencil className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Zmień nazwę użytkownika</DialogTitle>
                  <DialogDescription>
                    Podaj nową nazwę użytkownika, która będzie wyświetlana w aplikacji.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="display_name">Nazwa użytkownika</Label>
                    <Input
                      id="display_name"
                      value={newDisplayName}
                      onChange={(e) => setNewDisplayName(e.target.value)}
                      placeholder="Np. Jan Kowalski"
                      maxLength={100}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditNameOpen(false)}>
                    Anuluj
                  </Button>
                  <Button onClick={handleSaveDisplayName} disabled={isSavingName}>
                    {isSavingName ? "Zapisywanie..." : "Zapisz"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Email */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Adres e-mail</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">{userEmail}</p>
              </div>
            </div>
            <Dialog open={isEditEmailOpen} onOpenChange={setIsEditEmailOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="Edytuj adres e-mail">
                  <Pencil className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Zmień adres e-mail</DialogTitle>
                  <DialogDescription>
                    Podaj nowy adres e-mail. Na nowy adres zostanie wysłany link do potwierdzenia zmiany.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new_email">Nowy adres e-mail</Label>
                    <Input
                      id="new_email"
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="nowy@email.pl"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditEmailOpen(false)}>
                    Anuluj
                  </Button>
                  <Button onClick={handleSaveEmail} disabled={isSavingEmail || !newEmail.trim()}>
                    {isSavingEmail ? "Zapisywanie..." : "Zapisz"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {/* Password */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-3">
              <Lock className="h-4 w-4 text-gray-500 dark:text-gray-400" aria-hidden="true" />
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Hasło</p>
                <p className="font-medium text-gray-900 dark:text-gray-100">••••••••</p>
              </div>
            </div>
            <Dialog open={isEditPasswordOpen} onOpenChange={setIsEditPasswordOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" aria-label="Zmień hasło">
                  <Pencil className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Zmień hasło</DialogTitle>
                  <DialogDescription>Podaj nowe hasło. Hasło musi mieć co najmniej 6 znaków.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="new_password">Nowe hasło</Label>
                    <Input
                      id="new_password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 znaków"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm_password">Potwierdź hasło</Label>
                    <Input
                      id="confirm_password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Powtórz hasło"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsEditPasswordOpen(false)}>
                    Anuluj
                  </Button>
                  <Button onClick={handleSavePassword} disabled={isSavingPassword || !newPassword || !confirmPassword}>
                    {isSavingPassword ? "Zapisywanie..." : "Zmień hasło"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Profile completeness section */}
        <div className="space-y-4 pt-2">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
            Specyfika ogrodu
          </h3>

          {/* Status indicator */}
          <div className="flex items-center gap-3">
            <StatusIcon className={`h-6 w-6 ${statusColor}`} aria-hidden="true" />
            <div className="flex-1">
              <p className="font-medium text-gray-900 dark:text-gray-100">{statusMessage}</p>
              {!isComplete && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Brakujące pola: {missingFields.length} z 4
                </p>
              )}
            </div>
          </div>

          {/* Progress bar (optional visual indicator) */}
          {!isComplete && (
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  completionPercentage >= 75 ? "bg-yellow-500" : "bg-yellow-400"
                }`}
                style={{ width: `${completionPercentage}%` }}
                role="progressbar"
                aria-valuenow={completionPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Specyfika ogrodu uzupełniona w ${completionPercentage}%`}
              />
            </div>
          )}

          {/* Alert for incomplete profile */}
          {!isComplete && (
            <Alert variant="default" className="border-yellow-500 bg-yellow-50 dark:bg-yellow-900/20">
              <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
              <AlertTitle className="text-yellow-800 dark:text-yellow-200">Uzupełnij specyfikę ogrodu</AlertTitle>
              <AlertDescription className="text-yellow-700 dark:text-yellow-300">
                Aby móc korzystać z generatora aranżacji, musisz uzupełnić wszystkie wymagane pola specyfiki ogrodu.{" "}
                <Button
                  onClick={handleCompleteProfile}
                  variant="link"
                  className="p-0 h-auto ml-1 text-yellow-800 dark:text-yellow-200 underline"
                  aria-label="Uzupełnij specyfikę ogrodu"
                >
                  Uzupełnij specyfikę ogrodu
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Link to profile settings for complete profiles */}
          {isComplete && (
            <Button onClick={handleCompleteProfile} variant="outline" size="sm">
              Edytuj specyfikę ogrodu
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
