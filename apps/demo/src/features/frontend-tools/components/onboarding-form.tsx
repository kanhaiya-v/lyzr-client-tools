"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  RotateCcw,
  UserPlus,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { z } from "zod";
import { useRegisterLyzrClientTool, useToolInteraction } from "lyzr-client-tools";

import { submitOnboarding } from "@/features/frontend-tools/api/submit-onboarding";
import { SubmitOnboardingConfirm } from "@/features/frontend-tools/components/submit-onboarding-confirm";
import { StateConflictPrompt } from "@/features/frontend-tools/components/state-conflict-prompt";
import {
  ONBOARDING_FIELD_KEYS,
  ONBOARDING_STEP_IDS,
  ONBOARDING_STEPS,
  TEAM_SIZE_OPTIONS,
  useOnboardingStore,
  validateField,
  type OnboardingStepId,
} from "@/features/frontend-tools/store/onboarding-store";

/** Labelled field wrapper with inline error. */
function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="text-xs font-medium text-muted-foreground"
      >
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

const inputClass =
  "border-[var(--glass-border)] bg-white/50 backdrop-blur-md focus-visible:border-foreground/25 focus-visible:ring-0";

export function OnboardingForm() {
  const values = useOnboardingStore((s) => s.values);
  const errors = useOnboardingStore((s) => s.errors);
  const currentStep = useOnboardingStore((s) => s.currentStep);
  const completedSteps = useOnboardingStore((s) => s.completedSteps);
  const lastDirection = useOnboardingStore((s) => s.lastDirection);
  const status = useOnboardingStore((s) => s.status);
  const isSubmitting = useOnboardingStore((s) => s.isSubmitting);
  const setField = useOnboardingStore((s) => s.setField);
  const next = useOnboardingStore((s) => s.next);
  const back = useOnboardingStore((s) => s.back);
  const reset = useOnboardingStore((s) => s.reset);

  // Human-in-the-loop trigger for the submit tool (see SubmitOnboardingConfirm).
  const { start: confirmSubmit } = useToolInteraction<boolean, { summary?: string }>(
    "submit_onboarding"
  );

  // Expose a client-side tool so an agent can fill the form via a tool call.
  useRegisterLyzrClientTool({
    name: "update_onboarding_form",
    type: "function",
    // Guards the "onboarding" app-state slice: if the user edits the form while
    // this tool call is in flight, the library pauses for conflict resolution
    // (keep the user's edit or apply the agent's) before the handler writes.
    guards: ["onboarding"],
    description:
      "Update one or more fields of the user onboarding form (full name, " +
      "email, company, role, team size, primary use case) and/or move the " +
      "wizard to a specific step (profile, company, details).",
    parameters: z.object({
      fullName: z.string().describe("The user's full name").optional(),
      email: z.string().describe("The user's email address").optional(),
      company: z
        .string()
        .describe("The user's company or organization")
        .optional(),
      role: z.string().describe("The user's role or job title").optional(),
      teamSize: z
        .string()
        .describe("Team size bucket, e.g. '1–10', '11–50', '51–200', '200+'")
        .optional(),
      useCase: z
        .string()
        .describe("What the user wants to build with the agent")
        .optional(),
      currentStep: z
        .enum(ONBOARDING_STEP_IDS)
        .describe(
          "Move the onboarding wizard to this step: 'profile', 'company', or 'details'."
        )
        .optional(),
    }),
    handler: (args) => {
      const store = useOnboardingStore.getState();

      // Collect the string fields the agent wants to set.
      const provided = ONBOARDING_FIELD_KEYS.flatMap((key) => {
        const value = args[key];
        return typeof value === "string" ? [[key, value] as const] : [];
      });

      // Validate the agent's data BEFORE touching the UI. On failure, save
      // nothing and return the error so it's sent back to the agent.
      const errors = provided
        .map(([key, value]) => {
          const error = validateField(key, value);
          return error ? `${key}: ${error}` : null;
        })
        .filter((e): e is string => e !== null);

      if (errors.length > 0) {
        return `Validation failed - ${errors.join("; ")}. Nothing was saved; please correct the data and try again.`;
      }

      // Valid — apply the updates.
      const updated: string[] = [];
      for (const [key, value] of provided) {
        store.setFieldByName(key, value);
        updated.push(key);
      }

      const step = args.currentStep;
      const stepChanged =
        typeof step === "string" &&
        (ONBOARDING_STEP_IDS as string[]).includes(step);
      if (stepChanged) {
        store.goToStep(step as OnboardingStepId);
      }

      const parts: string[] = [];
      if (updated.length) parts.push(`updated ${updated.join(", ")}`);
      if (stepChanged) parts.push(`moved to the "${step}" step`);
      return parts.length
        ? `Onboarding form ${parts.join(" and ")} successfully.`
        : "No onboarding changes to apply.";
    },
  });

  // Expose a submit tool so the agent can finalize onboarding (save to DB).
  useRegisterLyzrClientTool({
    name: "submit_onboarding",
    type: "function",
    description:
      "Submit the completed onboarding form. Validates all required fields, " +
      "then saves the collected customer information to the database. Asks the " +
      "user to confirm first; if they decline, nothing is saved.",
    handler: async () => {
      const name = useOnboardingStore.getState().values.profile.fullName;
      try {
        // Pause the round-trip until the user approves the confirmation modal.
        await confirmSubmit({
          summary: `Submit onboarding${name ? ` for ${name}` : ""} and save these details?`,
        });
      } catch {
        return "User declined to submit; nothing was saved.";
      }
      return submitOnboarding();
    },
  });

  const total = ONBOARDING_STEPS.length;
  const currentIndex = ONBOARDING_STEPS.findIndex((s) => s.id === currentStep);
  const step = ONBOARDING_STEPS[currentIndex];
  const isLast = currentIndex === total - 1;

  if (status === "complete") {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="animate-fade-up flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_8px_24px_-8px_oklch(0.145_0_0/0.4)]">
          <CheckCircle2 className="size-7" />
        </div>
        <h2
          className="animate-fade-up mt-5 text-xl font-semibold tracking-tight"
          style={{ animationDelay: "80ms" }}
        >
          You&apos;re all set, {values.profile.fullName.split(" ")[0] || "there"}
          !
        </h2>
        <p
          className="animate-fade-up mt-2 max-w-xs text-sm text-muted-foreground"
          style={{ animationDelay: "140ms" }}
        >
          Your profile has been captured. The agent now has everything it needs
          to get started.
        </p>
        <dl
          className="animate-fade-up glass-soft mt-6 w-full max-w-xs space-y-2 rounded-2xl p-4 text-left text-sm"
          style={{ animationDelay: "200ms" }}
        >
          {(
            [
              ["Name", values.profile.fullName],
              ["Email", values.profile.email],
              ["Company", values.company.company],
              ["Role", values.company.role],
              ["Team size", values.details.teamSize],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="truncate font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        <Button
          variant="outline"
          onClick={reset}
          className="animate-fade-up mt-6 gap-2 bg-white/40 backdrop-blur-md"
          style={{ animationDelay: "260ms" }}
        >
          <RotateCcw className="size-4" />
          Start over
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col p-6">
      {/* HITL confirmation modal for the submit_onboarding tool (portal). */}
      <SubmitOnboardingConfirm />

      {/* Conflict prompt when the user edits the form mid-request and the agent's
          update_onboarding_form (guards: ["onboarding"]) is about to overwrite it. */}
      <StateConflictPrompt />

      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-neutral-700 to-neutral-900 text-white shadow-[0_6px_18px_-6px_oklch(0.145_0_0/0.4)]">
          <UserPlus className="size-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            User Onboarding
          </h2>
          <p className="text-xs text-muted-foreground">
            Step {currentIndex + 1} of {total} · {step.title}
          </p>
        </div>
      </div>

      {/* Progress segments */}
      <div className="mt-5 flex gap-1.5">
        {ONBOARDING_STEPS.map((s) => {
          const isDone = completedSteps.includes(s.id);
          const isCurrent = s.id === currentStep;
          return (
            <span
              key={s.id}
              className={cn(
                "h-1 flex-1 rounded-full transition-colors duration-300",
                isDone || isCurrent ? "bg-foreground" : "bg-black/10",
                isCurrent && !isDone && "bg-foreground/60"
              )}
            />
          );
        })}
      </div>

      {/* Step body — re-keyed so it re-animates (directionally) on step change */}
      <div
        key={currentStep}
        className={cn(
          "mt-7 flex-1 space-y-5",
          lastDirection === "back"
            ? "animate-step-back"
            : "animate-step-forward"
        )}
      >
        <div>
          <h3 className="text-sm font-semibold">{step.title}</h3>
          <p className="text-xs text-muted-foreground">{step.description}</p>
        </div>

        {step.id === "profile" && (
          <div className="space-y-4">
            <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
              <Input
                id="fullName"
                value={values.profile.fullName}
                onChange={(e) => setField("profile", "fullName", e.target.value)}
                placeholder="Ada Lovelace"
                className={inputClass}
              />
            </Field>
            <Field label="Email" htmlFor="email" error={errors.email}>
              <Input
                id="email"
                type="email"
                value={values.profile.email}
                onChange={(e) => setField("profile", "email", e.target.value)}
                placeholder="ada@example.com"
                className={inputClass}
              />
            </Field>
          </div>
        )}

        {step.id === "company" && (
          <div className="space-y-4">
            <Field label="Company" htmlFor="company" error={errors.company}>
              <Input
                id="company"
                value={values.company.company}
                onChange={(e) => setField("company", "company", e.target.value)}
                placeholder="Analytical Engines Inc."
                className={inputClass}
              />
            </Field>
            <Field label="Role" htmlFor="role" error={errors.role}>
              <Input
                id="role"
                value={values.company.role}
                onChange={(e) => setField("company", "role", e.target.value)}
                placeholder="Founder, Engineer, PM…"
                className={inputClass}
              />
            </Field>
          </div>
        )}

        {step.id === "details" && (
          <div className="space-y-4">
            <Field label="Team size" error={errors.teamSize}>
              <div className="grid grid-cols-4 gap-1.5">
                {TEAM_SIZE_OPTIONS.map((option) => {
                  const active = values.details.teamSize === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setField("details", "teamSize", option)}
                      className={cn(
                        "rounded-lg border px-2 py-2 text-xs font-medium transition-all",
                        active
                          ? "border-transparent bg-foreground text-background shadow-[0_4px_12px_-4px_oklch(0.145_0_0/0.35)]"
                          : "border-[var(--glass-border)] bg-white/40 text-muted-foreground hover:bg-white/70 hover:text-foreground"
                      )}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </Field>
            <Field
              label="Primary use case (optional)"
              htmlFor="useCase"
              error={errors.useCase}
            >
              <textarea
                id="useCase"
                value={values.details.useCase}
                onChange={(e) => setField("details", "useCase", e.target.value)}
                placeholder="What do you want to build with the agent?"
                rows={4}
                className="flex w-full resize-none rounded-md border border-[var(--glass-border)] bg-white/50 px-3 py-2 text-sm shadow-xs backdrop-blur-md outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-foreground/25"
              />
            </Field>
          </div>
        )}
      </div>

      {/* Footer nav */}
      <div className="mt-6 flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          onClick={back}
          disabled={currentIndex === 0 || isSubmitting}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>

        {isLast ? (
          <Button
            onClick={() => submitOnboarding()}
            disabled={isSubmitting}
            className="gap-1.5 shadow-[0_4px_14px_-4px_oklch(0.145_0_0/0.35)]"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Check className="size-4" />
            )}
            {isSubmitting ? "Submitting…" : "Finish"}
          </Button>
        ) : (
          <Button
            onClick={next}
            className="gap-1.5 shadow-[0_4px_14px_-4px_oklch(0.145_0_0/0.35)]"
          >
            Continue
            <ArrowRight className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
