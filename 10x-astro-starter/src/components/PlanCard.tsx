import { Pencil, Trash2 } from "lucide-react";
import type { PlanListItemDTO } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatPlanDate } from "@/lib/utils/plans";

/**
 * Props for PlanCard component
 */
interface PlanCardProps {
  /** Plan data to display */
  plan: PlanListItemDTO;
  /** Callback function when plan is clicked */
  onNavigate: (planId: string) => void;
  /** Callback function when edit is clicked */
  onEdit: (planId: string) => void;
  /** Callback function when delete is clicked */
  onDelete: (planId: string) => void;
}

/**
 * PlanCard Component
 *
 * Individual plan card component that displays plan information
 * and handles navigation to plan details.
 *
 * Features:
 * - Displays plan title (truncated if too long)
 * - Shows formatted creation and update dates
 * - Click handler for navigation
 * - Edit and delete buttons
 * - Hover effects and transitions
 * - Keyboard navigation support
 * - ARIA labels for accessibility
 *
 * @component
 * @example
 * ```tsx
 * <PlanCard
 *   plan={plan}
 *   onNavigate={(id) => navigate(`/plans/${id}`)}
 *   onEdit={(id) => navigate(`/plans/${id}?edit=true`)}
 *   onDelete={(id) => deletePlan(id)}
 * />
 * ```
 */
export default function PlanCard({ plan, onNavigate, onEdit, onDelete }: PlanCardProps) {
  /**
   * Handles click on plan card
   */
  const handleClick = () => {
    onNavigate(plan.id);
  };

  /**
   * Handles keyboard navigation (Enter/Space)
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick();
    }
  };

  /**
   * Handles edit button click
   */
  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    onEdit(plan.id);
  };

  /**
   * Handles delete button click
   */
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(plan.id);
  };

  // Format dates
  const createdDate = formatPlanDate(plan.created_at);
  const updatedDate = formatPlanDate(plan.updated_at);
  const isRecentlyUpdated = plan.updated_at !== plan.created_at;

  return (
    <Card
      className="transition-all hover:shadow-md cursor-pointer hover:border-primary dark:hover:border-primary"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="listitem"
      tabIndex={0}
      aria-label={`Plan: ${plan.title}. Utworzony ${createdDate}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-lg line-clamp-2 flex-1" title={plan.title}>
            {plan.title}
          </CardTitle>
          <div className="flex gap-1 flex-shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-gray-500 hover:text-blue-600 dark:hover:text-blue-400"
              onClick={handleEdit}
              aria-label={`Edytuj plan: ${plan.title}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-gray-500 hover:text-red-600 dark:hover:text-red-400"
              onClick={handleDelete}
              aria-label={`Usuń plan: ${plan.title}`}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
          <div>
            <span className="font-medium">Utworzony:</span> {createdDate}
          </div>
          {isRecentlyUpdated && (
            <div>
              <span className="font-medium">Zaktualizowany:</span> {updatedDate}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
