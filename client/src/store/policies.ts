export const DEFAULT_CARE_INSTRUCTIONS =
  "Wash inside out in cold water. Do not bleach. Dry in shade. Iron on low heat.";

export const DEFAULT_REPLACEMENT_POLICY =
  "Replacement within 7 days of delivery if your product arrives torn or damaged. Report the damage with clear photos of the product and outer packaging within 7 days of delivery. If the replacement you choose costs more than the original item, you pay the difference before it ships. If it costs less, no refund is issued.";

export const DEFAULT_RETURN_POLICY =
  "We do not offer refunds. Eligible items are replaced within 7 days of delivery. See the refund, return and replacement policy page for details.";

export const DEFAULT_POLICIES = {
  care: DEFAULT_CARE_INSTRUCTIONS,
  replacementPolicy: DEFAULT_REPLACEMENT_POLICY,
  returnPolicy: DEFAULT_RETURN_POLICY,
} as const;
