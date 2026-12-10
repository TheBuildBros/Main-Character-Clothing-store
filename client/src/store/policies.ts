export const DEFAULT_CARE_INSTRUCTIONS =
  "Wash inside out in cold water. Do not bleach. Dry in shade. Iron on low heat.";

export const DEFAULT_REPLACEMENT_POLICY =
  "Eligible items qualify for replacement stock equivalent to the original purchase value with no additional product or shipping charges, subject to verification and available stock. Selected products carry a 3, 6, or 12-month product-specific warranty.";

export const DEFAULT_RETURN_POLICY =
  "Main Character Culture does not offer cash refunds or payment reversals. All eligible cases are handled through exchange or replacement only. See the Refund, Return & Replacement Policy page for full details.";

export const DEFAULT_POLICIES = {
  care: DEFAULT_CARE_INSTRUCTIONS,
  replacementPolicy: DEFAULT_REPLACEMENT_POLICY,
  returnPolicy: DEFAULT_RETURN_POLICY,
} as const;
