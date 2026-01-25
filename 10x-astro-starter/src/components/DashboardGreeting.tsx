import { useState, useEffect } from "react";

/**
 * Props for DashboardGreeting component
 */
interface DashboardGreetingProps {
  /** Initial display name from server (profiles.display_name) */
  initialDisplayName: string | null;
  /** User email (fallback when no display name) */
  email: string;
}

/** Event name used to notify about display name changes (emit from ProfileStatusCard) */
export const PROFILE_UPDATED_EVENT = "profile-updated";

/**
 * DashboardGreeting Component
 *
 * Shows "Witaj, [displayName]" or "Witaj, [email]" when no display name.
 * Listens for 'profile-updated' custom event from ProfileStatusCard
 * to update the displayed name without page reload.
 */
export default function DashboardGreeting({
  initialDisplayName,
  email,
}: DashboardGreetingProps) {
  const [displayName, setDisplayName] = useState<string | null>(initialDisplayName);

  // Sync from server props when they change (e.g. after navigation)
  useEffect(() => {
    setDisplayName(initialDisplayName);
  }, [initialDisplayName]);

  // Listen for profile-updated from ProfileStatusCard when user changes display name
  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent<{ displayName: string | null }>).detail;
      setDisplayName(d?.displayName ?? null);
    };
    window.addEventListener(PROFILE_UPDATED_EVENT, handler);
    return () => window.removeEventListener(PROFILE_UPDATED_EVENT, handler);
  }, []);

  const value = displayName || email || "";
  return (
    <p className="text-gray-600 dark:text-gray-400">
      Witaj, {value}
    </p>
  );
}
