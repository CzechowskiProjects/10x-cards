import { useState, useEffect, useCallback } from "react";

import { Textarea } from "@/components/ui/textarea";
import { USER_INPUT_CONSTRAINTS } from "@/types";

/**
 * Props for TextareaWithCounter component
 */
interface TextareaWithCounterProps {
  /** Current value of textarea */
  value: string;
  /** Callback when value changes */
  onChange: (value: string) => void;
  /** Optional callback when validation state changes */
  onValidationChange?: (isValid: boolean) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Whether textarea is disabled */
  disabled?: boolean;
  /** Minimum length (default from USER_INPUT_CONSTRAINTS) */
  minLength?: number;
  /** Maximum length (default from USER_INPUT_CONSTRAINTS) */
  maxLength?: number;
}

/**
 * Character counter state with color coding
 */
interface CharacterCounterState {
  current: number;
  max: number;
  percentage: number;
  color: "green" | "yellow" | "red";
}

/**
 * TextareaWithCounter Component
 *
 * Textarea component with real-time character counter and visual feedback.
 * Color changes based on character count percentage:
 * - Green: < 80% of limit
 * - Yellow: 80-95% of limit
 * - Red: > 95% of limit
 *
 * Features:
 * - Real-time character counting
 * - Color-coded feedback
 * - Validation state callback
 * - Min/max length validation
 *
 * @component
 * @example
 * ```tsx
 * <TextareaWithCounter
 *   value={input}
 *   onChange={setInput}
 *   onValidationChange={setIsValid}
 * />
 * ```
 */
export default function TextareaWithCounter({
  value,
  onChange,
  onValidationChange,
  placeholder = "Opisz swoje oczekiwania dotyczące ogrodu...",
  disabled = false,
  minLength = USER_INPUT_CONSTRAINTS.MIN_LENGTH,
  maxLength = USER_INPUT_CONSTRAINTS.MAX_LENGTH,
}: TextareaWithCounterProps) {
  const [counterState, setCounterState] = useState<CharacterCounterState>({
    current: 0,
    max: maxLength,
    percentage: 0,
    color: "green",
  });

  /**
   * Validates input and updates counter state
   */
  const updateCounter = useCallback(
    (inputValue: string) => {
      const trimmed = inputValue.trim();
      const current = trimmed.length;
      const percentage = (current / maxLength) * 100;

      // Determine color based on percentage
      let color: "green" | "yellow" | "red" = "green";
      if (percentage >= 95) {
        color = "red";
      } else if (percentage >= 80) {
        color = "yellow";
      }

      setCounterState({
        current,
        max: maxLength,
        percentage,
        color,
      });

      // Validate and notify parent
      const isValid = current >= minLength && current <= maxLength;
      onValidationChange?.(isValid);
    },
    [maxLength, minLength, onValidationChange]
  );

  // Update counter when value changes
  useEffect(() => {
    updateCounter(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
  };

  const handleBlur = () => {
    // Additional validation on blur if needed
    updateCounter(value);
  };

  // Color classes for counter text
  const colorClasses = {
    green: "text-green-600 dark:text-green-400",
    yellow: "text-yellow-600 dark:text-yellow-400",
    red: "text-red-600 dark:text-red-400",
  };

  const isInvalid = counterState.current > 0 && counterState.current < minLength;
  const isOverLimit = counterState.current > maxLength;

  return (
    <div className="space-y-2">
      <Textarea
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={placeholder}
        disabled={disabled}
        className="min-h-[200px] resize-y"
        aria-invalid={isInvalid || isOverLimit}
        aria-describedby="character-counter"
      />
      <div
        id="character-counter"
        className="flex items-center justify-between text-sm"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <span className={colorClasses[counterState.color]}>
            {counterState.current} / {counterState.max} znaków
          </span>
          {isInvalid && (
            <span className="text-red-500 text-xs">
              (min. {minLength} znaków)
            </span>
          )}
          {isOverLimit && (
            <span className="text-red-500 text-xs font-medium">
              Przekroczono limit!
            </span>
          )}
        </div>
        {counterState.percentage >= 80 && (
          <span className={`text-xs ${colorClasses[counterState.color]}`}>
            {Math.round(counterState.percentage)}% limitu
          </span>
        )}
      </div>
    </div>
  );
}
