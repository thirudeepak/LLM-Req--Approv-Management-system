"use client";

import React, { useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { ApiClientError } from "@/frontend/services/api-client";
import { requestsApi } from "@/frontend/services/request.api";
import { useToast } from "@/frontend/contexts/ToastContext";
import { cn } from "@/lib/utils/cn";
import type {
  AiExtractedRequest,
  RequestItem,
  RequestPriority,
} from "@/types";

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
  initialPrefill?: {
    sourcePrompt: string;
    extracted: AiExtractedRequest;
  };
  onSuccess: (saved: RequestItem) => void;
  onCancel?: () => void;
}

export function RequestForm({
  mode,
  initialData,
  initialPrefill,
  onSuccess,
  onCancel,
}: RequestFormProps) {
  const { showToast } = useToast();
  const [entryMethod, setEntryMethod] = useState<"manual" | "ai">(
    initialPrefill ? "ai" : "manual"
  );
  const [aiPrompt, setAiPrompt] = useState(initialPrefill?.sourcePrompt ?? "");
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiExtractedData, setAiExtractedData] = useState<Record<string, unknown> | null>(
    initialData?.aiExtractedData ??
      (initialPrefill
        ? {
            sourcePrompt: initialPrefill.sourcePrompt,
            extracted: initialPrefill.extracted,
          }
        : null)
  );
  const [hasExtractedFields, setHasExtractedFields] = useState(
    Boolean(initialPrefill)
  );

  const [values, setValues] = useState<RequestFormValues>({
    title: initialData?.title ?? initialPrefill?.extracted.title ?? "",
    description:
      initialData?.description ?? initialPrefill?.extracted.description ?? "",
    category: initialData?.category ?? initialPrefill?.extracted.category ?? "",
    budget:
      initialData?.budget !== null && initialData?.budget !== undefined
        ? String(initialData.budget)
        : initialPrefill?.extracted.budget !== null &&
            initialPrefill?.extracted.budget !== undefined
          ? String(initialPrefill.extracted.budget)
          : "",
    currency: initialData?.currency ?? initialPrefill?.extracted.currency ?? "",
    priority: initialData?.priority ?? initialPrefill?.extracted.priority ?? "",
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
    <div className="space-y-5">
      {mode === "create" && !initialPrefill && (
        <div className="inline-flex rounded-full border border-light-outline-variant bg-light-surface-container-lowest p-1">
          <button
            type="button"
            onClick={() => setEntryMethod("manual")}
            className={cn(
              "rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-state-change",
              entryMethod === "manual"
                ? "bg-light-primary-container text-white"
                : "text-light-on-surface-variant hover:text-light-primary"
            )}
          >
            Manual Creation
          </button>
          <button
            type="button"
            onClick={() => setEntryMethod("ai")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-state-change",
              entryMethod === "ai"
                ? "bg-light-primary-container text-white"
                : "text-light-on-surface-variant hover:text-light-primary"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Draft Extractor</span>
          </button>
        </div>
      )}

      {mode === "create" && entryMethod === "ai" && !initialPrefill && (
        <div className="rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-95 text-light-primary">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-headline text-base font-bold text-light-on-surface">
                Describe your request in plain language
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Example: &ldquo;Need $14,800 for Q1 AWS GPU cluster expansion,
                high priority.&rdquo;
              </p>
            </div>
          </div>

          <textarea
            id="ai-natural-prompt"
            rows={3}
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            maxLength={2000}
            placeholder="Describe item, purpose, budget, currency, or urgency..."
            disabled={isExtracting}
            className="mt-4 w-full rounded-xl border border-light-outline-variant bg-light-surface px-4 py-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary disabled:opacity-60"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
              {aiPrompt.length} / 2000 chars
            </span>
            <button
              type="button"
              onClick={handleExtract}
              disabled={isExtracting}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-light-primary-container px-4 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95 disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{isExtracting ? "Extracting..." : "Extract Draft"}</span>
            </button>
          </div>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-light-primary bg-primary-95 px-4 py-3 text-xs font-medium text-light-primary"
        >
          {submitError}
        </div>
      )}

      {showFieldsForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-xl border border-light-outline-variant bg-light-surface-container-lowest p-5 sm:p-6"
        >
          {hasExtractedFields && entryMethod === "ai" && (
            <div className="rounded-lg border border-primary-90 bg-primary-95 px-3.5 py-2.5 text-xs font-medium text-light-primary">
              Review and adjust the AI-extracted fields below before saving as
              Draft. Requests are never submitted automatically.
            </div>
          )}

          <div>
            <label
              htmlFor="req-title"
              className="mb-1.5 block text-xs font-semibold text-light-on-surface"
            >
              Request Title <span className="text-light-primary">*</span>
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
              placeholder="e.g., Q1 Cloud Infrastructure Expansion"
              maxLength={200}
              className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs font-medium text-light-primary">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="req-description"
              className="mb-1.5 block text-xs font-semibold text-light-on-surface"
            >
              Description <span className="text-light-primary">*</span>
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
              className="w-full rounded-xl border border-light-outline-variant bg-light-surface px-4 py-3 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs font-medium text-light-primary">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="req-category"
                className="mb-1.5 block text-xs font-semibold text-light-on-surface"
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
                placeholder="e.g., Infrastructure"
                maxLength={100}
                className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div>
              <label
                htmlFor="req-budget"
                className="mb-1.5 block text-xs font-semibold text-light-on-surface"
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
                placeholder="14800"
                className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 font-mono text-sm text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
              {fieldErrors.budget && (
                <p className="mt-1 text-xs font-medium text-light-primary">
                  {fieldErrors.budget}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-currency"
                className="mb-1.5 block text-xs font-semibold text-light-on-surface"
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
                placeholder="USD / INR"
                maxLength={10}
                className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 font-mono text-sm uppercase text-light-on-surface placeholder:text-light-on-surface-variant/75 focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
              {fieldErrors.currency && (
                <p className="mt-1 text-xs font-medium text-light-primary">
                  {fieldErrors.currency}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="req-priority"
                className="mb-1.5 block text-xs font-semibold text-light-on-surface"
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
                className="h-10 w-full rounded-full border border-light-outline-variant bg-light-surface px-4 text-sm text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              >
                <option value="">Unspecified</option>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-light-outline-variant/60 pt-4">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving}
                className="inline-flex h-9 items-center justify-center rounded-full border border-light-outline-variant bg-white px-4 text-xs font-semibold text-light-on-surface transition-colors hover:border-light-primary hover:text-light-primary disabled:opacity-50"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-9 items-center justify-center rounded-full bg-light-primary-container px-5 text-xs font-semibold text-white transition-all hover:bg-light-primary active:scale-95 disabled:opacity-50"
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
