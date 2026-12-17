"use client";

import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { ApiClientError } from "@/frontend/services/api-client";
import { requestsApi } from "@/frontend/services/request.api";
import { useToast } from "@/frontend/contexts/ToastContext";
import { cn } from "@/lib/utils/cn";
import type { RequestItem, RequestPriority } from "@/types";

export interface RequestFormValues {
  title: string;
  description: string;
  category: string;
  budget: string;
  currency: string;
  priority: RequestPriority | "";
}

interface RequestFormProps {
  mode: "create" | "edit";
  initialData?: RequestItem;
  onSuccess: (saved: RequestItem) => void;
  onCancel?: () => void;
}

export function RequestForm({
  mode,
  initialData,
  onSuccess,
  onCancel,
}: RequestFormProps) {
  const { showToast } = useToast();
  const [entryMethod, setEntryMethod] = useState<"manual" | "ai">("manual");
  const [aiPrompt, setAiPrompt] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiExtractedData, setAiExtractedData] = useState<Record<string, unknown> | null>(
    initialData?.aiExtractedData ?? null
  );
  const [hasExtractedFields, setHasExtractedFields] = useState(false);

  const [values, setValues] = useState<RequestFormValues>({
    title: initialData?.title ?? "",
    description: initialData?.description ?? "",
    category: initialData?.category ?? "",
    budget:
      initialData?.budget !== null && initialData?.budget !== undefined
        ? String(initialData.budget)
        : "",
    currency: initialData?.currency ?? "",
    priority: initialData?.priority ?? "",
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleExtract = async () => {
    setSubmitError(null);
    if (aiPrompt.trim().length < 10) {
      setSubmitError(
        "Please enter at least 10 characters describing what you need."
      );
      return;
    }

    setIsExtracting(true);
    try {
      const { data } = await requestsApi.extractFromPrompt(aiPrompt.trim());
      setValues({
        title: data.title ?? "",
        description: data.description ?? "",
        category: data.category ?? "",
        budget:
          data.budget !== null && data.budget !== undefined
            ? String(data.budget)
            : "",
        currency: data.currency ?? "",
        priority: data.priority ?? "",
      });
      setAiExtractedData({
        sourcePrompt: aiPrompt.trim(),
        extracted: data,
      });
      setHasExtractedFields(true);
      setFieldErrors({});
      showToast({
        variant: "info",
        title: "Structured fields extracted",
        description: "Review and edit the fields below before saving as Draft.",
      });
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Unable to extract fields from input.";
      setSubmitError(message);
      showToast({
        variant: "error",
        title: "Extraction failed",
        description: message,
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const validateClient = (): boolean => {
    const errors: Record<string, string> = {};
    if (values.title.trim().length < 3) {
      errors.title = "Title must be at least 3 characters.";
    }
    if (values.description.trim().length < 10) {
      errors.description = "Description must be at least 10 characters.";
    }
    if (values.budget.trim() !== "") {
      const parsed = Number(values.budget);
      if (!Number.isFinite(parsed) || parsed < 0) {
        errors.budget = "Budget must be a valid non-negative number.";
      }
    }
    if (
      values.currency.trim() !== "" &&
      (values.currency.trim().length < 3 || values.currency.trim().length > 10)
    ) {
      errors.currency = "Currency code should be 3–10 characters (e.g. INR, USD).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateClient()) return;

    setIsSaving(true);
    try {
      const payload = {
        title: values.title.trim(),
        description: values.description.trim(),
        category: values.category.trim() || null,
        budget: values.budget.trim() === "" ? null : Number(values.budget),
        currency: values.currency.trim()
          ? values.currency.trim().toUpperCase()
          : null,
        priority: values.priority === "" ? null : values.priority,
      };

      if (mode === "create") {
        const { data, message } = await requestsApi.createDraft({
          ...payload,
          aiExtractedData,
        });
        showToast({ variant: "success", title: message });
        onSuccess(data);
      } else if (initialData) {
        const { data, message } = await requestsApi.updateDraft(initialData.id, {
          ...payload,
          expectedVersion: initialData.version,
        });
        showToast({ variant: "success", title: message });
        onSuccess(data);
      }
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : "Failed to save request.";
      setSubmitError(message);
      showToast({
        variant: "error",
        title: "Save failed",
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const showFieldsForm =
    mode === "edit" || entryMethod === "manual" || hasExtractedFields;

  return (
    <div className="space-y-6">
      {mode === "create" && (
        <div className="inline-flex rounded-md border border-[#E5E5E5] bg-[#FAFAFA] p-1">
          <button
            type="button"
            onClick={() => setEntryMethod("manual")}
            className={cn(
              "rounded px-3.5 py-1.5 text-xs font-medium transition-colors",
              entryMethod === "manual"
                ? "bg-[#171717] text-white"
                : "text-[#737373] hover:text-[#171717]"
            )}
          >
            Manual Creation
          </button>
          <button
            type="button"
            onClick={() => setEntryMethod("ai")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium transition-colors",
              entryMethod === "ai"
                ? "bg-[#171717] text-white"
                : "text-[#737373] hover:text-[#171717]"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI-Assisted Extraction</span>
          </button>
        </div>
      )}

      {mode === "create" && entryMethod === "ai" && (
        <div className="rounded-md border border-[#E5E5E5] bg-[#FAFAFA] p-4 sm:p-5">
          <label
            htmlFor="ai-natural-prompt"
            className="block text-xs font-semibold uppercase tracking-wider text-[#171717]"
          >
            Describe your request in plain language
          </label>
          <p className="mt-1 text-xs text-[#737373]">
            Example: &ldquo;I need a laptop for our development team with a budget
            of 80000 rupees. It is required for development and application
            testing.&rdquo;
          </p>
          <textarea
            id="ai-natural-prompt"
            rows={4}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            maxLength={2000}
            placeholder="Describe item, purpose, budget, currency, or urgency..."
            disabled={isExtracting}
            className="mt-3 w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2.5 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none disabled:bg-[#F7F7F7]"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-[#737373] tabular-nums">
              {aiPrompt.length} / 2000 characters
            </span>
            <button
              type="button"
              onClick={handleExtract}
              disabled={isExtracting}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-[#171717] px-4 text-xs font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                {isExtracting ? "Extracting..." : "Extract Information"}
              </span>
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-[#262626] bg-[#FAFAFA] px-4 py-3 text-xs text-[#171717]"
        >
          {submitError}
        </div>
      )}

      {showFieldsForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-md border border-[#E5E5E5] bg-white p-5 sm:p-6"
        >
          {hasExtractedFields && entryMethod === "ai" && (
            <div className="rounded border border-[#E5E5E5] bg-[#FAFAFA] px-3.5 py-2.5 text-xs text-[#525252]">
              Review and adjust the extracted fields below before saving as Draft.
              Requests are never submitted automatically.
            </div>
          )}

          <div>
            <label
              htmlFor="req-title"
              className="mb-1.5 block text-xs font-medium text-[#171717]"
            >
              Request Title <span className="text-[#737373]">*</span>
            </label>
            <input
              id="req-title"
              type="text"
              value={values.title}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, title: e.target.value }));
                if (fieldErrors.title) {
                  setFieldErrors((prev) => ({ ...prev, title: "" }));
                }
              }}
              placeholder="e.g., Development Laptop"
              maxLength={200}
              className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-[#171717]">{fieldErrors.title}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-description"
              className="mb-1.5 block text-xs font-medium text-[#171717]"
            >
              Description <span className="text-[#737373]">*</span>
            </label>
            <textarea
              id="req-description"
              rows={4}
              value={values.description}
              onChange={(e) => {
                setValues((prev) => ({ ...prev, description: e.target.value }));
                if (fieldErrors.description) {
                  setFieldErrors((prev) => ({ ...prev, description: "" }));
                }
              }}
              placeholder="Explain the business purpose, scope, and requirements..."
              maxLength={5000}
              className="w-full rounded-md border border-[#E5E5E5] bg-white px-3 py-2 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-[#171717]">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="req-category"
                className="mb-1.5 block text-xs font-medium text-[#171717]"
              >
                Category
              </label>
              <input
                id="req-category"
                type="text"
                value={values.category}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder="e.g., IT Equipment"
                maxLength={100}
                className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="req-budget"
                className="mb-1.5 block text-xs font-medium text-[#171717]"
              >
                Budget
              </label>
              <input
                id="req-budget"
                type="number"
                step="0.01"
                min="0"
                value={values.budget}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, budget: e.target.value }))
                }
                placeholder="80000"
                className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
              />
              {fieldErrors.budget && (
                <p className="mt-1 text-xs text-[#171717]">
                  {fieldErrors.budget}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-currency"
                className="mb-1.5 block text-xs font-medium text-[#171717]"
              >
                Currency
              </label>
              <input
                id="req-currency"
                type="text"
                value={values.currency}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, currency: e.target.value }))
                }
                placeholder="INR / USD"
                maxLength={10}
                className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm uppercase text-[#171717] placeholder:text-[#A3A3A3] focus:border-[#171717] focus:outline-none"
              />
              {fieldErrors.currency && (
                <p className="mt-1 text-xs text-[#171717]">
                  {fieldErrors.currency}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-priority"
                className="mb-1.5 block text-xs font-medium text-[#171717]"
              >
                Priority
              </label>
              <select
                id="req-priority"
                value={values.priority}
                onChange={(e) =>
                  setValues((prev) => ({
                    ...prev,
                    priority: e.target.value as RequestPriority | "",
                  }))
                }
                className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-3 text-sm text-[#171717] focus:border-[#171717] focus:outline-none"
              >
                <option value="">Unspecified</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#E5E5E5] pt-4">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving}
                className="inline-flex h-9 items-center justify-center rounded-md border border-[#E5E5E5] bg-white px-4 text-sm font-medium text-[#171717] transition-colors hover:bg-[#EEEEEE] disabled:opacity-50"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-9 items-center justify-center rounded-md bg-[#171717] px-4 text-sm font-medium text-white transition-colors hover:bg-[#262626] disabled:opacity-50"
            >
              {isSaving
                ? "Saving..."
                : mode === "create"
                  ? "Confirm and Save Draft"
                  : "Save Draft Changes"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
