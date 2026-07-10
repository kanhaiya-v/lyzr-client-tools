import { create } from "zustand";

/** Form values, organized per step. */
export type OnboardingValues = {
  profile: { fullName: string; email: string };
  company: { company: string; role: string };
  details: { teamSize: string; useCase: string };
};

export type OnboardingStepId = keyof OnboardingValues;

/** Union of every field key across all steps (each is globally unique). */
export type OnboardingFieldKey =
  | keyof OnboardingValues["profile"]
  | keyof OnboardingValues["company"]
  | keyof OnboardingValues["details"];

export type OnboardingFieldErrors = Partial<Record<OnboardingFieldKey, string>>;

const INITIAL_VALUES: OnboardingValues = {
  profile: { fullName: "", email: "" },
  company: { company: "", role: "" },
  details: { teamSize: "", useCase: "" },
};

/** Data-driven step definitions. Each step owns the fields it renders. */
export const ONBOARDING_STEPS = [
  {
    id: "profile",
    title: "About you",
    description: "Tell us who you are.",
    fields: ["fullName", "email"] as const,
  },
  {
    id: "company",
    title: "Your company",
    description: "Where do you work?",
    fields: ["company", "role"] as const,
  },
  {
    id: "details",
    title: "A few details",
    description: "Help us tailor your setup.",
    fields: ["teamSize", "useCase"] as const,
  },
] as const;

export const TEAM_SIZE_OPTIONS = ["1–10", "11–50", "51–200", "200+"] as const;

/** All step ids, in order (e.g. for tool enums / validation). */
export const ONBOARDING_STEP_IDS: OnboardingStepId[] = ONBOARDING_STEPS.map(
  (step) => step.id
);

/** All field keys (flat) and which step each belongs to. */
export const ONBOARDING_FIELD_KEYS: OnboardingFieldKey[] = [
  "fullName",
  "email",
  "company",
  "role",
  "teamSize",
  "useCase",
];

const FIELD_TO_STEP: Record<OnboardingFieldKey, OnboardingStepId> = {
  fullName: "profile",
  email: "profile",
  company: "company",
  role: "company",
  teamSize: "details",
  useCase: "details",
};

/** Fields that must be filled before onboarding can complete. */
const REQUIRED_FIELDS: OnboardingFieldKey[] = [
  "fullName",
  "email",
  "company",
  "role",
  "teamSize",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Read a flat field value from the nested, step-organized values. */
function readField(values: OnboardingValues, field: OnboardingFieldKey): string {
  const step = FIELD_TO_STEP[field];
  return (values[step] as Record<string, string>)[field] ?? "";
}

/**
 * Format-validate a single field value (empty values pass here — required-ness
 * is checked separately). Returns an error string, or null when valid.
 * Reused by the form submit and the client-tool data validation.
 */
export function validateField(
  field: OnboardingFieldKey,
  value: string
): string | null {
  const v = value.trim();
  if (!v) return null;

  if (field === "email" && !EMAIL_RE.test(v)) {
    return "Enter a valid email address";
  }
  if (field === "fullName" && v.split(/\s+/).filter(Boolean).length < 2) {
    return "Please provide both a first and last name";
  }
  return null;
}

/** Validate the whole form (used on final submit). */
function validateAll(values: OnboardingValues): OnboardingFieldErrors {
  const errors: OnboardingFieldErrors = {};

  for (const key of REQUIRED_FIELDS) {
    if (!readField(values, key).trim()) {
      errors[key] = "This field is required";
    }
  }
  for (const key of ONBOARDING_FIELD_KEYS) {
    if (errors[key]) continue;
    const error = validateField(key, readField(values, key));
    if (error) errors[key] = error;
  }

  return errors;
}

const FIRST_STEP_ID: OnboardingStepId = ONBOARDING_STEPS[0].id;

function stepIndex(id: OnboardingStepId): number {
  return ONBOARDING_STEPS.findIndex((step) => step.id === id);
}

/** Id of the first step that contains one of the errored fields. */
function firstStepWithError(errors: OnboardingFieldErrors): OnboardingStepId {
  const errored = Object.keys(errors) as OnboardingFieldKey[];
  const step = ONBOARDING_STEPS.find((step) =>
    step.fields.some((field) => errored.includes(field))
  );
  return step ? step.id : FIRST_STEP_ID;
}

/**
 * Single store for the onboarding flow, organized by step:
 *   - `values` are nested under their step
 *   - `currentStep` / `completedSteps` track wizard progress
 *   - generic field handlers plus the step actions that drive it
 */
type OnboardingStore = {
  // --- Form state (per step) ---
  values: OnboardingValues;
  errors: OnboardingFieldErrors;

  // --- Step state ---
  currentStep: OnboardingStepId;
  completedSteps: OnboardingStepId[];
  status: "in_progress" | "complete";
  /** Direction of the last step change (drives the transition animation). */
  lastDirection: "forward" | "back";
  /** True while the submission is being saved to the DB. */
  isSubmitting: boolean;

  // --- Generic form handlers ---
  /** Update one field within a step (typed per step + key) and clear its error. */
  setField: <S extends OnboardingStepId, K extends keyof OnboardingValues[S]>(
    step: S,
    key: K,
    value: OnboardingValues[S][K]
  ) => void;
  /** Update a field by its (globally unique) name; routes to the right step. */
  setFieldByName: (field: OnboardingFieldKey, value: string) => void;

  // --- Step actions ---
  /** Mark the current step complete and advance (validation is on submit). */
  next: () => void;
  back: () => void;
  goToStep: (step: OnboardingStepId) => void;
  /** Validate the whole form; on failure set errors + jump to the first error. */
  validate: () => boolean;
  setSubmitting: (value: boolean) => void;
  /** Mark onboarding complete (all steps done). Call after a successful save. */
  complete: () => void;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingStore>()((set, get) => ({
  values: INITIAL_VALUES,
  errors: {},
  currentStep: FIRST_STEP_ID,
  completedSteps: [],
  status: "in_progress",
  lastDirection: "forward",
  isSubmitting: false,

  setField: (step, key, value) =>
    set((state) => ({
      values: {
        ...state.values,
        [step]: { ...state.values[step], [key]: value },
      },
      errors: { ...state.errors, [key as OnboardingFieldKey]: undefined },
    })),

  setFieldByName: (field, value) => {
    const step = FIELD_TO_STEP[field];
    set((state) => ({
      values: {
        ...state.values,
        [step]: { ...state.values[step], [field]: value },
      },
      errors: { ...state.errors, [field]: undefined },
    }));
  },

  next: () =>
    set((state) => {
      const stepId = state.currentStep;
      const completedSteps = state.completedSteps.includes(stepId)
        ? state.completedSteps
        : [...state.completedSteps, stepId];
      const nextIndex = Math.min(
        stepIndex(stepId) + 1,
        ONBOARDING_STEPS.length - 1
      );
      return {
        completedSteps,
        currentStep: ONBOARDING_STEPS[nextIndex].id,
        lastDirection: "forward",
      };
    }),

  back: () =>
    set((state) => {
      const prevIndex = Math.max(stepIndex(state.currentStep) - 1, 0);
      return {
        currentStep: ONBOARDING_STEPS[prevIndex].id,
        lastDirection: "back",
      };
    }),

  goToStep: (step) =>
    set((state) => ({
      currentStep: step,
      lastDirection:
        stepIndex(step) < stepIndex(state.currentStep) ? "back" : "forward",
    })),

  validate: () => {
    const errors = validateAll(get().values);
    if (Object.keys(errors).length > 0) {
      const target = firstStepWithError(errors);
      set((state) => ({
        errors,
        currentStep: target,
        lastDirection:
          stepIndex(target) < stepIndex(state.currentStep) ? "back" : "forward",
      }));
      return false;
    }
    set({ errors: {} });
    return true;
  },

  setSubmitting: (value) => set({ isSubmitting: value }),

  complete: () =>
    set({
      status: "complete",
      errors: {},
      completedSteps: ONBOARDING_STEPS.map((step) => step.id),
    }),

  reset: () =>
    set({
      values: INITIAL_VALUES,
      errors: {},
      currentStep: FIRST_STEP_ID,
      completedSteps: [],
      status: "in_progress",
      lastDirection: "forward",
      isSubmitting: false,
    }),
}));

export type OnboardingSnapshot = {
  values: OnboardingValues;
  errors: OnboardingFieldErrors;
  currentStep: OnboardingStepId;
  completedSteps: OnboardingStepId[];
  status: "in_progress" | "complete";
};

/** Serializable snapshot of the onboarding store's state (no actions). */
export function getOnboardingSnapshot(): OnboardingSnapshot {
  const { values, errors, currentStep, completedSteps, status } =
    useOnboardingStore.getState();
  return { values, errors, currentStep, completedSteps, status };
}

/** Flatten the nested values into a single record keyed by field name. */
export function flattenOnboardingValues(
  values: OnboardingValues
): Record<OnboardingFieldKey, string> {
  return {
    fullName: values.profile.fullName,
    email: values.profile.email,
    company: values.company.company,
    role: values.company.role,
    teamSize: values.details.teamSize,
    useCase: values.details.useCase,
  };
}
