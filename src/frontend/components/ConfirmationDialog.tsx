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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-md border border-[#E5E5E5] bg-white shadow-sm">
        <div className="flex items-start justify-between border-b border-[#E5E5E5] px-5 py-4">
          <h2
            id="confirm-dialog-title"
            className="text-sm font-semibold text-[#171717]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Close dialog"
            className="rounded p-1 text-[#737373] hover:bg-[#EEEEEE] hover:text-[#171717] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm}>
          <div className="space-y-4 px-5 py-4">
            <p className="text-sm leading-relaxed text-[#525252]">
              {description}
            </p>

            {requireReason && (
              <div>
                <label
                  htmlFor="confirmation-reason"
                  className="mb-1.5 block text-xs font-medium text-[#171717]"
                >
                  {reasonLabel} <span className="text-[#737373]">*</span>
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
                  className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none disabled:bg-[#F7F7F7]"
                />
                {validationError && (
                  <p className="mt-1.5 text-xs text-[#171717]">
                    {validationError}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[#E5E5E5] bg-[#FAFAFA] px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="inline-flex h-9 items-center justify-center rounded-md border border-[#E5E5E5] bg-white px-3.5 text-sm font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE] disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[#171717] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
            >
              {isLoading ? "Processing..." : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
