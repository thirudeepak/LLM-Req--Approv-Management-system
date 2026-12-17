"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";

interface ConfirmationDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  isLoading?: boolean;
  onConfirm: (reason?: string) => Promise<void> | void;
  onClose: () => void;
}

export function ConfirmationDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  requireReason = false,
  reasonLabel = "Reason",
  reasonPlaceholder = "Provide a clear explanation (minimum 3 characters)...",
  isLoading = false,
  onConfirm,
  onClose,
}: ConfirmationDialogProps) {
  const [reason, setReason] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setReason("");
      setValidationError(null);
    }
  }, [open]);

  if (!open) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requireReason && reason.trim().length < 3) {
      setValidationError("Please enter at least 3 characters.");
      return;
    }
    setValidationError(null);
    await onConfirm(requireReason ? reason.trim() : undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface-container-lowest shadow-lg">
        <div className="flex items-start justify-between border-b border-light-outline-variant/60 px-5 py-4">
          <h2
            id="confirm-dialog-title"
            className="font-headline text-base font-bold text-light-on-surface"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close dialog"
            className="rounded-full p-1 text-light-on-surface-variant hover:bg-primary-95 hover:text-light-primary disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm}>
          <div className="space-y-4 px-5 py-4">
            <p className="text-sm leading-relaxed text-light-on-surface-variant">
              {description}
            </p>

            {requireReason && (
              <div>
                <label
                  htmlFor="confirmation-reason"
                  className="mb-1.5 block text-xs font-semibold text-light-on-surface"
                >
                  {reasonLabel} <span className="text-light-primary">*</span>
                </label>
                <textarea
                  id="confirmation-reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={reasonPlaceholder}
                  disabled={isLoading}
                  className="w-full rounded-lg border border-light-outline-variant bg-light-surface px-3.5 py-2.5 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary disabled:opacity-60"
                />
                {validationError && (
                  <p className="mt-1.5 text-xs font-medium text-light-primary">
                    {validationError}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-light-outline-variant/60 bg-light-surface-container-low px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="inline-flex h-9 items-center justify-center rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-9 items-center justify-center rounded-full bg-light-primary-container px-4 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95 disabled:opacity-50"
            >
              {isLoading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
