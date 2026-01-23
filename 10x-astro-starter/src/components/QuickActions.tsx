import { useState, useEffect } from "react";
import type { Session } from "@supabase/supabase-js";
import { Sparkles, List, User } from "lucide-react";
import { toast } from "sonner";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  const loadProfile = async () => {
    if (!supabase || !session) {
      setIsLoadingProfile(false);
      return;
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setIsLoadingProfile(false);
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (!error && data) {
        setProfile(data);
      }
    } catch (err) {
      // Silently fail - we'll just disable generator if profile can't be loaded
      if (import.meta.env.DEV) {
        console.warn("Failed to load profile for QuickActions:", err);
      }
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Load profile on mount
  useEffect(() => {
    loadProfile();
  }, [session, supabase]);

  const isProfileCompleteValue = profile ? isProfileComplete(profile) : false;

  /**
   * Handles navigation to a path with profile validation
   */
  const handleNavigate = (path: string, action: QuickAction) => {
    // If trying to access generator with incomplete profile, redirect to profile
    if (path === "/generate" && !isProfileCompleteValue) {
      toast.warning("Uzupełnij profil, aby wygenerować plan");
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
      title: "Generator planów",
      description: "Wygeneruj spersonalizowany plan ogrodu z pomocą AI",
      disabled: !isProfileCompleteValue && !isLoadingProfile,
    },
    {
      id: "plans",
      path: "/plans",
      icon: List,
      title: "Moje plany",
      description: "Przeglądaj i zarządzaj swoimi zapisanymi planami",
    },
    {
      id: "profile",
      path: "/profile",
      icon: User,
      title: "Profil",
      description: "Zarządzaj swoimi preferencjami ogrodniczymi",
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
                action.disabled
                  ? "opacity-60 cursor-not-allowed"
                  : "hover:border-primary dark:hover:border-primary"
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
                      action.disabled
                        ? "bg-gray-100 dark:bg-gray-800"
                        : "bg-primary/10 text-primary"
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 ${
                        action.disabled ? "text-gray-400" : "text-primary"
                      }`}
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
                    Wymaga uzupełnienia profilu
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
