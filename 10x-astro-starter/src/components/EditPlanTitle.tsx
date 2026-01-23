import { useState, useEffect, useRef } from "react";
import { Loader2, X, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TITLE_CONSTRAINTS } from "@/types";
import type { UpdatePlanTitleCommand } from "@/types";

/**
 * Props for EditPlanTitle component
 */
interface EditPlanTitleProps {
  /** Current plan title */
  currentTitle: string;
  /** Callback when title is saved */
  onSave: (newTitle: string) => Promise<void>;
  /** Callback when edit is cancelled */
  onCancel: () => void;
}

/**
 * EditPlanTitle Component
 *
 * Inline title editing component with validation.
 *
 * Features:
 * - Input field with current title
 * - Validation (3-100 characters)
 * - Save and cancel buttons
 * - Loading state during save
 * - Error handling
 *
 * @component
 * @example
 * ```tsx
 * <EditPlanTitle
 *   currentTitle="My Plan"
 *   onSave={async (title) => await updateTitle(title)}
 *   onCancel={() => setIsEditing(false)}
 * />
 * ```
 */
export default function EditPlanTitle({ currentTitle, onSave, onCancel }: EditPlanTitleProps) {
  const [title, setTitle] = useState<string>(currentTitle);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  /**
   * Validates title
   */
  const validateTitle = (value: string): string | null => {
    if (value.trim().length < TITLE_CONSTRAINTS.MIN_LENGTH) {
      return `Tytuł musi mieć co najmniej ${TITLE_CONSTRAINTS.MIN_LENGTH} znaki`;
    }
    if (value.trim().length > TITLE_CONSTRAINTS.MAX_LENGTH) {
      return `Tytuł może mieć maksymalnie ${TITLE_CONSTRAINTS.MAX_LENGTH} znaków`;
    }
    return null;
  };

  /**
   * Handles save
   */
  const handleSave = async () => {
    const trimmedTitle = title.trim();
    const validationError = validateTitle(trimmedTitle);

    if (validationError) {
      setError(validationError);
      return;
    }

    // If title hasn't changed, just cancel
    if (trimmedTitle === currentTitle) {
      onCancel();
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      await onSave(trimmedTitle);
    } catch (err) {
      // Error is already handled by parent component (toast)
      setError("Nie udało się zaktualizować tytułu");
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handles cancel
   */
  const handleCancel = () => {
    setTitle(currentTitle);
    setError(null);
    onCancel();
  };

  /**
   * Handles key down events
   */
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            setError(null);
          }}
          onKeyDown={handleKeyDown}
          disabled={isSaving}
          aria-label="Edytuj tytuł planu"
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? "title-error" : undefined}
          maxLength={TITLE_CONSTRAINTS.MAX_LENGTH}
          className="flex-1"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={handleSave}
          disabled={isSaving || title.trim() === currentTitle}
          aria-label="Zapisz tytuł"
        >
          {isSaving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Check className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          disabled={isSaving}
          aria-label="Anuluj edycję"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      {error && (
        <p id="title-error" className="text-sm text-red-600 dark:text-red-400" role="alert">
          {error}
        </p>
      )}
      <p className="text-xs text-gray-500 dark:text-gray-400">
        {title.trim().length} / {TITLE_CONSTRAINTS.MAX_LENGTH} znaków
      </p>
    </div>
  );
}
