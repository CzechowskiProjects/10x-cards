import { useState, useEffect, useCallback } from "react";
import type { Session } from "@supabase/supabase-js";
import { Sparkles, List, Leaf } from "lucide-react";
import { toast } from "sonner";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ProfileDTO } from "@/types";
import { isProfileComplete } from "@/types";

/**
 * Configuration for a quick action
 */
interface QuickAction {
  id: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  disabled?: boolean;
}

/**
 * Props for QuickActions component
 */
interface QuickActionsProps {
  /** User session from Supabase Auth */
  session: Session | null;
}

/**
 * QuickActions Component
 *
 * React island component that displays quick action links to main app features:
 * plan generator, plans list, and profile.
 *
 * Features:
 * - Quick action cards with icons
 * - Navigation with profile validation
 * - Disables generator if profile incomplete
 * - Responsive grid layout
 *
 * @component
 * @example
 * ```tsx
 * <QuickActions session={session} />
 * ```
 */
export default function QuickActions({ session }: QuickActionsProps) {
  const [profile, setProfile] = useState<ProfileDTO | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(true);

  const supabase = useSupabaseClient();

  /**
   * Loads user profile to check completeness
   */
  const loadProfile = useCallback(async () => {
    if (!supabase || !session?.user?.id) {
      setIsLoadingProfile(false);
      return;
    }

    try {
      if (session.access_token && session.refresh_token) {
        await supabase.auth.setSession({
          access_token: session.access_token,
          refresh_token: session.refresh_token,
        });
      }
      const { data, error } = await supabase.from("profiles").select("*").eq("id", session.user.id).single();

      if (!error && data) {
        setProfile(data);
      }
    } catch {
      // Silently fail - we'll just disable generator if profile can't be loaded
    } finally {
      setIsLoadingProfile(false);
    }
  }, [session, supabase]);

  // Load profile on mount
  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const isProfileCompleteValue = profile ? isProfileComplete(profile) : false;

  /**
   * Handles navigation to a path with profile validation
   */
  const handleNavigate = (path: string, action: QuickAction) => {
    // If trying to access generator with incomplete profile, redirect to profile
    if (path === "/generate" && !isProfileCompleteValue) {
      toast.warning("Uzupełnij specyfikę ogrodu, aby wygenerować aranżację");
      window.location.href = "/profile";
      return;
    }

    // If action is disabled, don't navigate
    if (action.disabled) {
      return;
    }

    window.location.href = path;
  };

  // Define quick actions
  const actions: QuickAction[] = [
    {
      id: "generate",
      path: "/generate",
      icon: Sparkles,
      title: "Generator aranżacji",
      description: "Wygeneruj spersonalizowaną aranżację ogrodu z pomocą AI",
      disabled: !isProfileCompleteValue && !isLoadingProfile,
    },
    {
      id: "plans",
      path: "/plans",
      icon: List,
      title: "Style / aranżacje ogrodu",
      description: "Przeglądaj i zarządzaj swoimi zapisanymi planami oraz aranżacjami",
    },
    {
      id: "profile",
      path: "/profile",
      icon: Leaf,
      title: "Specyfika ogrodu",
      description: "Zarządzaj specyfiką ogrodu (strefa klimatyczna, gleba, nasłonecznienie)",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Szybkie akcje</h2>
        <p className="text-gray-600 dark:text-gray-400">Wybierz akcję, którą chcesz wykonać</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Card
              key={action.id}
              className={`transition-all hover:shadow-md cursor-pointer ${
                action.disabled ? "opacity-60 cursor-not-allowed" : "hover:border-primary dark:hover:border-primary"
              }`}
              onClick={() => handleNavigate(action.path, action)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleNavigate(action.path, action);
                }
              }}
              role="button"
              tabIndex={action.disabled ? -1 : 0}
              aria-label={`Przejdź do ${action.title}`}
              aria-disabled={action.disabled}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-lg ${
                      action.disabled ? "bg-gray-100 dark:bg-gray-800" : "bg-primary/10 text-primary"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${action.disabled ? "text-gray-400" : "text-primary"}`}
                      aria-hidden="true"
                    />
                  </div>
                  <CardTitle className="text-lg">{action.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm">{action.description}</CardDescription>
                {action.disabled && (
                  <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-2">
                    Wymaga uzupełnienia specyfiki ogrodu
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
