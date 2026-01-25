import { useState } from "react";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * LogoutButton – wylogowanie przez GET /api/auth/logout (Supabase signOut, ciasteczka).
 */
export default function LogoutButton() {
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = () => {
    setIsLoading(true);
    // GET /api/auth/logout: signOut na serwerze + redirect na /login
    window.location.href = "/api/auth/logout";
    // toast przy błędzie – użytkownik i tak opuści stronę; ewent. można dodać z opóźnieniem
  };

  return (
    <Button
      onClick={handleLogout}
      disabled={isLoading}
      variant="outline"
      size="sm"
      className="gap-2"
      aria-label="Wyloguj się"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      {isLoading ? "Wylogowywanie..." : "Wyloguj się"}
    </Button>
  );
}
