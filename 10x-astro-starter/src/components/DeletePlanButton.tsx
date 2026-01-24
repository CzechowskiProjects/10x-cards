import { useState } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useSupabaseClient } from "@/lib/hooks/useSupabaseClient";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

/**
 * Props for DeletePlanButton component
 */
interface DeletePlanButtonProps {
  /** Plan ID to delete */
  planId: string;
  /** Plan title for confirmation message */
  planTitle: string;
  /** Callback when plan is deleted */
  onDelete: () => void;
}

/**
 * DeletePlanButton Component
 *
 * Button with confirmation dialog for deleting a plan.
 *
 * Features:
 * - Confirmation dialog before deletion
 * - Loading state during deletion
 * - Error handling with toast notifications
 * - Calls onDelete callback after successful deletion
 *
 * @component
 * @example
 * ```tsx
 * <DeletePlanButton
 *   planId="123e4567-e89b-12d3-a456-426614174000"
 *   planTitle="My Garden Plan"
 *   onDelete={() => navigate("/plans")}
 * />
 * ```
 */
export default function DeletePlanButton({ planId, planTitle, onDelete }: DeletePlanButtonProps) {
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const supabase = useSupabaseClient();

  /**
   * Handles plan deletion
   */
  const handleDelete = async () => {
    if (!supabase) {
      toast.error("Brak połączenia z bazą danych");
      return;
    }

    setIsDeleting(true);

    try {
      const { error } = await supabase.from("plans").delete().eq("id", planId);

      if (error) {
        throw error;
      }

      toast.success("Plan został usunięty");
      setIsOpen(false);
      onDelete();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Nie udało się usunąć planu";
      toast.error(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Usuń plan">
          <Trash2 className="h-4 w-4 mr-2" aria-hidden="true" />
          Usuń
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Usunąć plan?</AlertDialogTitle>
          <AlertDialogDescription>
            Czy na pewno chcesz usunąć plan <strong>&quot;{planTitle}&quot;</strong>? Ta operacja jest nieodwracalna.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Anuluj</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
          >
            {isDeleting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden="true" />
                Usuwanie...
              </>
            ) : (
              "Usuń"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
