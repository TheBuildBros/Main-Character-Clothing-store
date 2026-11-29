export const DEFAULT_CARE_INSTRUCTIONS =
  "Wash inside out in cold water. Do not bleach. Dry in shade. Iron on low heat.";

export const DEFAULT_REPLACEMENT_POLICY =
  "Size exchange within 14 days of delivery, subject to stock. Items must be unworn with tags attached.";

export const DEFAULT_RETURN_POLICY =
  "Returns accepted within 14 days of delivery. Refunds go to your original payment method after quality check.";

export const DEFAULT_POLICIES = {
  care: DEFAULT_CARE_INSTRUCTIONS,
  replacementPolicy: DEFAULT_REPLACEMENT_POLICY,
  returnPolicy: DEFAULT_RETURN_POLICY,
} as const;
