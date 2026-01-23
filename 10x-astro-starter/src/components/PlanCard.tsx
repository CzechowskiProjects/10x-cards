import type { PlanListItemDTO } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPlanDate } from "@/lib/utils/plans";

/**
 * Props for PlanCard component
 */
interface PlanCardProps {
  /** Plan data to display */
  plan: PlanListItemDTO;
  /** Callback function when plan is clicked */
  onNavigate: (planId: string) => void;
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
 * - Hover effects and transitions
 * - Keyboard navigation support
 * - ARIA labels for accessibility
 *
 * @component
 * @example
 * ```tsx
 * <PlanCard plan={plan} onNavigate={(id) => navigate(`/plans/${id}`)} />
 * ```
 */
export default function PlanCard({ plan, onNavigate }: PlanCardProps) {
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
      <CardHeader>
        <CardTitle className="text-lg line-clamp-2" title={plan.title}>
          {plan.title}
        </CardTitle>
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
