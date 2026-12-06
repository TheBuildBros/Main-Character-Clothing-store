import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { publicProcedure, router } from "./_core/trpc";

type PincodeLookupResult = {
  city: string;
  state: string;
  district: string;
};

type CacheEntry = {
  value: PincodeLookupResult;
  expiresAt: number;
};

type IndiaPostOffice = {
  District?: unknown;
  State?: unknown;
};

type IndiaPostResponseItem = {
  Status?: unknown;
  PostOffice?: unknown;
};

const PINCODE_TIMEOUT_MS = 5000;
const PINCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const PINCODE_CACHE_MAX_ENTRIES = 500;

const pincodeCache = new Map<string, CacheEntry>();

function getCachedPincode(pincode: string): PincodeLookupResult | null {
  const entry = pincodeCache.get(pincode);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    pincodeCache.delete(pincode);
    return null;
  }
  return entry.value;
}

function setCachedPincode(pincode: string, value: PincodeLookupResult): void {
  const now = Date.now();
  if (pincodeCache.size >= PINCODE_CACHE_MAX_ENTRIES) {
    for (const [key, entry] of pincodeCache) {
      if (now > entry.expiresAt) {
        pincodeCache.delete(key);
      }
    }
    if (pincodeCache.size >= PINCODE_CACHE_MAX_ENTRIES) {
      const oldestKey = pincodeCache.keys().next().value;
      if (oldestKey !== undefined) {
        pincodeCache.delete(oldestKey);
      }
    }
  }
  pincodeCache.set(pincode, {
    value,
    expiresAt: now + PINCODE_CACHE_TTL_MS,
  });
}

export const checkoutRouter = router({
  lookupPincode: publicProcedure
    .input(
      z.object({
        pincode: z.string().regex(/^\d{6}$/, "Enter a 6-digit pincode"),
      })
    )
    .query(async ({ input }): Promise<PincodeLookupResult> => {
      const cached = getCachedPincode(input.pincode);
      if (cached) {
        return cached;
      }

      let payload: unknown;
      try {
        const response = await fetch(
          `https://api.postalpincode.in/pincode/${input.pincode}`,
          { signal: AbortSignal.timeout(PINCODE_TIMEOUT_MS) }
        );
        if (!response.ok) {
          throw new Error(`India Post API responded with HTTP ${response.status}`);
        }
        payload = await response.json();
      } catch (error) {
        console.error("[checkout.lookupPincode] India Post lookup failed:", error);
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "Pincode lookup is unavailable right now",
        });
      }

      if (!Array.isArray(payload) || payload.length === 0) {
        console.error("[checkout.lookupPincode] Unexpected India Post response format");
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "Pincode lookup is unavailable right now",
        });
      }

      const first = payload[0] as IndiaPostResponseItem | null;
      const postOffices = Array.isArray(first?.PostOffice)
        ? (first.PostOffice as IndiaPostOffice[])
        : [];

      if (first?.Status !== "Success" || postOffices.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pincode not found",
        });
      }

      const firstOffice = postOffices[0];
      const district =
        typeof firstOffice?.District === "string" ? firstOffice.District.trim() : "";
      const state =
        typeof firstOffice?.State === "string" ? firstOffice.State.trim() : "";

      if (!district || !state) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Pincode not found",
        });
      }

      const result: PincodeLookupResult = {
        city: district,
        state,
        district,
      };

      setCachedPincode(input.pincode, result);
      return result;
    }),
});
