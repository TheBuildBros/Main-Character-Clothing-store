import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { adminAuditLog, siteSettings } from "../drizzle/schema";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { db } from "./db";
import {
  ALLOWED_PRODUCT_IMAGE_MIMES,
  deleteProductImage,
  extractPath,
  MAX_PRODUCT_IMAGE_BYTES,
  uploadImageToFolder,
  verifyImageMagicBytes,
} from "./product-images";

const HOME_COIN_IMAGE_KEY = "home_coin_image";
const HOME_COIN_IMAGE_FOLDER = "site/home-coin";

type CoinImageSettingValue = {
  url: string;
  path: string;
  updatedAt: string;
};

function parseCoinImageValue(raw: unknown): {
  url: string | null;
  path: string | null;
} {
  if (!raw || typeof raw !== "object") {
    return { url: null, path: null };
  }
  const obj = raw as Record<string, unknown>;
  const url =
    typeof obj.url === "string" && obj.url.trim().length > 0
      ? obj.url.trim()
      : null;
  const path =
    typeof obj.path === "string" && obj.path.trim().length > 0
      ? obj.path.trim()
      : url
      ? extractPath(url)
      : null;
  return { url, path };
}

export const adminHomepageRouter = router({
  getCoinImage: publicProcedure.query(async () => {
    try {
      const [row] = await db
        .select({ value: siteSettings.value })
        .from(siteSettings)
        .where(eq(siteSettings.key, HOME_COIN_IMAGE_KEY))
        .limit(1);

      if (!row) {
        return { url: null };
      }

      const { url } = parseCoinImageValue(row.value);
      return { url };
    } catch (err) {
      console.error("Failed to load homepage coin image setting:", err);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to load homepage coin image.",
      });
    }
  }),

  uploadCoinImage: adminProcedure
    .input(
      z.object({
        fileName: z.string().trim().min(1, "File name is required").max(255),
        mimeType: z.enum(ALLOWED_PRODUCT_IMAGE_MIMES),
        base64: z.string().min(1, "Image file is required"),
      })
    )
    .mutation(async ({ input }) => {
      const cleanedBase64 = input.base64
        .trim()
        .replace(/^data:[^;]+;base64,/, "")
        .replace(/\s+/g, "");

      if (!cleanedBase64 || !/^[A-Za-z0-9+/]*={0,2}$/.test(cleanedBase64)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Invalid image data.",
        });
      }

      const buffer = Buffer.from(cleanedBase64, "base64");

      if (buffer.length === 0 || buffer.length > MAX_PRODUCT_IMAGE_BYTES) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Image must be between 1 byte and 5 MB.",
        });
      }

      if (!verifyImageMagicBytes(buffer, input.mimeType)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message:
            "Uploaded file contents do not match the selected image type (JPEG, PNG, or WebP).",
        });
      }

      let oldPath: string | null = null;
      try {
        const [existing] = await db
          .select({ value: siteSettings.value })
          .from(siteSettings)
          .where(eq(siteSettings.key, HOME_COIN_IMAGE_KEY))
          .limit(1);
        if (existing) {
          oldPath = parseCoinImageValue(existing.value).path;
        }
      } catch (err) {
        console.error("Failed to read existing homepage coin image setting:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update coin image right now.",
        });
      }

      const uploaded = await uploadImageToFolder({
        folder: HOME_COIN_IMAGE_FOLDER,
        buffer,
        mimeType: input.mimeType,
      });

      const now = new Date();
      const nextValue: CoinImageSettingValue = {
        url: uploaded.url,
        path: uploaded.path,
        updatedAt: now.toISOString(),
      };

      try {
        await db.transaction(async (tx) => {
          await tx
            .insert(siteSettings)
            .values({
              key: HOME_COIN_IMAGE_KEY,
              value: nextValue,
              updatedAt: now,
              updatedByUserId: null,
            })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: {
                value: nextValue,
                updatedAt: now,
                updatedByUserId: null,
              },
            });

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "homepage.coin_image.update",
            targetType: "site_setting",
            targetId: HOME_COIN_IMAGE_KEY,
            details: {
              mimeType: input.mimeType,
              sizeBytes: buffer.length,
            },
          });
        });
      } catch (err) {
        console.error("Failed to persist homepage coin image setting:", err);
        await deleteProductImage(uploaded.path);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to save coin image.",
        });
      }

      if (oldPath && oldPath !== uploaded.path) {
        await deleteProductImage(oldPath);
      }

      return { url: uploaded.url };
    }),

  resetCoinImage: adminProcedure.mutation(async () => {
    let oldPath: string | null = null;
    try {
      const [existing] = await db
        .select({ value: siteSettings.value })
        .from(siteSettings)
        .where(eq(siteSettings.key, HOME_COIN_IMAGE_KEY))
        .limit(1);
      if (existing) {
        oldPath = parseCoinImageValue(existing.value).path;
      }

      await db.transaction(async (tx) => {
        await tx
          .delete(siteSettings)
          .where(eq(siteSettings.key, HOME_COIN_IMAGE_KEY));

        await tx.insert(adminAuditLog).values({
          actorUserId: null,
          action: "homepage.coin_image.reset",
          targetType: "site_setting",
          targetId: HOME_COIN_IMAGE_KEY,
          details: null,
        });
      });
    } catch (err) {
      console.error("Failed to reset homepage coin image setting:", err);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to reset coin image.",
      });
    }

    if (oldPath) {
      await deleteProductImage(oldPath);
    }

    return { url: null };
  }),
});
