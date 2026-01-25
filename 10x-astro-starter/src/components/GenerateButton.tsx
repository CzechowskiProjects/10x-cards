import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Props for GenerateButton component
 */
interface GenerateButtonProps {
  /** Click handler for generate action */
  onClick: () => void;
  /** Whether button should be disabled */
  disabled: boolean;
  /** Whether generation is in progress */
  isLoading: boolean;
}

/**
 * GenerateButton Component
 *
 * Button for triggering plan generation with loading and disabled states.
 *
 * Features:
 * - Loading state with spinner
 * - Disabled state when conditions not met
 * - Dynamic text based on state
 * - Accessible button with proper ARIA attributes
 *
 * @component
 * @example
 * ```tsx
 * <GenerateButton
 *   onClick={handleGenerate}
 *   disabled={!isValid || !isProfileComplete}
 *   isLoading={isGenerating}
 * />
 * ```
 */
export default function GenerateButton({ onClick, disabled, isLoading }: GenerateButtonProps) {
  return (
    <Button
      onClick={onClick}
      disabled={disabled || isLoading}
      className="w-full"
      size="lg"
      aria-busy={isLoading}
      aria-disabled={disabled || isLoading}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Generowanie...</span>
        </>
      ) : (
        <span>Przygotuj aranżację</span>
      )}
    </Button>
  );
}
