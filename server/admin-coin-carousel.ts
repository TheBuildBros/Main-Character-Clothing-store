import { TRPCError } from "@trpc/server";
import { asc, eq, max } from "drizzle-orm";
import { z } from "zod";
import { adminAuditLog, coinCarouselImages } from "../drizzle/schema";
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

const COIN_CAROUSEL_FOLDER = "coin-carousel";
const IMAGE_URL_RE = /^(https?:\/\/.+|\/[a-zA-Z0-9._/-]+)$/;

const coinSlideAdminColumns = {
  id: coinCarouselImages.id,
  url: coinCarouselImages.url,
  alt: coinCarouselImages.alt,
  position: coinCarouselImages.position,
  isActive: coinCarouselImages.isActive,
  createdAt: coinCarouselImages.createdAt,
};

export const adminCoinCarouselRouter = router({
  list: adminProcedure.query(async () => {
    try {
      return await db
        .select(coinSlideAdminColumns)
        .from(coinCarouselImages)
        .orderBy(asc(coinCarouselImages.position), asc(coinCarouselImages.id));
    } catch (err) {
      console.error("Failed to list coin carousel images:", err);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to load coin carousel images.",
      });
    }
  }),

  getActive: publicProcedure.query(async () => {
    try {
      return await db
        .select({
          id: coinCarouselImages.id,
          url: coinCarouselImages.url,
          alt: coinCarouselImages.alt,
          position: coinCarouselImages.position,
        })
        .from(coinCarouselImages)
        .where(eq(coinCarouselImages.isActive, true))
        .orderBy(asc(coinCarouselImages.position), asc(coinCarouselImages.id));
    } catch (err) {
      console.error("Failed to load active coin carousel images:", err);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to load coin carousel images.",
      });
    }
  }),

  uploadImage: adminProcedure
    .input(
      z.object({
        mimeType: z.enum(ALLOWED_PRODUCT_IMAGE_MIMES),
        dataBase64: z.string().min(1, "Image file is required"),
        alt: z.string().trim().max(200).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const cleanedBase64 = input.dataBase64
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
          message: "Image must be between 1 byte and 5 MB",
        });
      }

      if (!verifyImageMagicBytes(buffer, input.mimeType)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Uploaded file contents do not match declared image type",
        });
      }

      const uploaded = await uploadImageToFolder({
        folder: COIN_CAROUSEL_FOLDER,
        buffer,
        mimeType: input.mimeType,
      });

      const now = new Date();
      try {
        return await db.transaction(async (tx) => {
          const [{ maxPos }] = await tx
            .select({ maxPos: max(coinCarouselImages.position) })
            .from(coinCarouselImages);
          const nextPosition = (maxPos ?? -1) + 1;

          const [created] = await tx
            .insert(coinCarouselImages)
            .values({
              url: uploaded.url,
              storagePath: uploaded.path,
              alt: input.alt?.trim() || "Main Character coin photograph",
              position: nextPosition,
              isActive: true,
              createdAt: now,
              updatedAt: now,
            })
            .returning(coinSlideAdminColumns);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.upload",
            targetType: "coin_carousel_image",
            targetId: String(created.id),
            details: {
              actor: ctx.admin.username,
              mimeType: input.mimeType,
              sizeBytes: buffer.length,
            },
          });

          return created;
        });
      } catch (err) {
        console.error("Failed to save coin carousel image:", err);
        await deleteProductImage(uploaded.path);
        if (err instanceof TRPCError) throw err;
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to save coin carousel image.",
        });
      }
    }),

  addImageUrl: adminProcedure
    .input(
      z.object({
        url: z
          .string()
          .trim()
          .min(1, "Image URL is required")
          .max(2000, "URL is too long")
          .regex(
            IMAGE_URL_RE,
            "Enter a valid http(s) URL or local /images/... path"
          ),
        alt: z.string().trim().max(200).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const now = new Date();
      try {
        return await db.transaction(async (tx) => {
          const [{ maxPos }] = await tx
            .select({ maxPos: max(coinCarouselImages.position) })
            .from(coinCarouselImages);
          const nextPosition = (maxPos ?? -1) + 1;

          const [created] = await tx
            .insert(coinCarouselImages)
            .values({
              url: input.url,
              storagePath: "",
              alt: input.alt?.trim() || "Main Character coin photograph",
              position: nextPosition,
              isActive: true,
              createdAt: now,
              updatedAt: now,
            })
            .returning(coinSlideAdminColumns);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.add_url",
            targetType: "coin_carousel_image",
            targetId: String(created.id),
            details: {
              actor: ctx.admin.username,
              url: input.url,
            },
          });

          return created;
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to add coin carousel image URL:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to add coin carousel image URL.",
        });
      }
    }),

  updateAlt: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        alt: z.string().trim().max(200),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        return await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(coinCarouselImages)
            .set({
              alt: input.alt || "Main Character coin photograph",
              updatedAt: new Date(),
            })
            .where(eq(coinCarouselImages.id, input.id))
            .returning(coinSlideAdminColumns);

          if (!updated) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Coin carousel image not found",
            });
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.update_alt",
            targetType: "coin_carousel_image",
            targetId: String(updated.id),
            details: {
              actor: ctx.admin.username,
              altLength: updated.alt.length,
            },
          });

          return updated;
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to update coin carousel image alt text:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update alt text.",
        });
      }
    }),

  reorder: adminProcedure
    .input(
      z.object({
        ids: z.array(z.number().int().positive()).min(1).max(50),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const uniqueIds = new Set(input.ids);
      if (uniqueIds.size !== input.ids.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Duplicate image IDs provided.",
        });
      }

      const now = new Date();
      try {
        await db.transaction(async (tx) => {
          const existing = await tx
            .select({ id: coinCarouselImages.id })
            .from(coinCarouselImages);

          if (
            existing.length !== input.ids.length ||
            existing.some((row) => !uniqueIds.has(row.id))
          ) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Image list does not match the current coin carousel.",
            });
          }

          for (let i = 0; i < input.ids.length; i += 1) {
            await tx
              .update(coinCarouselImages)
              .set({ position: -(i + 1) })
              .where(eq(coinCarouselImages.id, input.ids[i]));
          }

          for (let i = 0; i < input.ids.length; i += 1) {
            await tx
              .update(coinCarouselImages)
              .set({ position: i, updatedAt: now })
              .where(eq(coinCarouselImages.id, input.ids[i]));
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.reorder",
            targetType: "coin_carousel_image",
            targetId: input.ids.join(","),
            details: { actor: ctx.admin.username },
          });
        });

        return { success: true };
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to reorder coin carousel images:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to reorder coin carousel images.",
        });
      }
    }),

  toggleActive: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        isActive: z.boolean(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        return await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(coinCarouselImages)
            .set({ isActive: input.isActive, updatedAt: new Date() })
            .where(eq(coinCarouselImages.id, input.id))
            .returning(coinSlideAdminColumns);

          if (!updated) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Coin carousel image not found",
            });
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.toggle",
            targetType: "coin_carousel_image",
            targetId: String(updated.id),
            details: { actor: ctx.admin.username, isActive: input.isActive },
          });

          return updated;
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to update coin carousel visibility:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update image visibility.",
        });
      }
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const now = new Date();
      let storagePathToDelete: string | null = null;

      try {
        await db.transaction(async (tx) => {
          const [deleted] = await tx
            .delete(coinCarouselImages)
            .where(eq(coinCarouselImages.id, input.id))
            .returning({
              id: coinCarouselImages.id,
              url: coinCarouselImages.url,
              storagePath: coinCarouselImages.storagePath,
            });

          if (!deleted) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Coin carousel image not found",
            });
          }

          storagePathToDelete =
            deleted.storagePath || extractPath(deleted.url);

          const remaining = await tx
            .select({ id: coinCarouselImages.id })
            .from(coinCarouselImages)
            .orderBy(
              asc(coinCarouselImages.position),
              asc(coinCarouselImages.id)
            );

          for (let i = 0; i < remaining.length; i += 1) {
            await tx
              .update(coinCarouselImages)
              .set({ position: -(i + 1) })
              .where(eq(coinCarouselImages.id, remaining[i].id));
          }
          for (let i = 0; i < remaining.length; i += 1) {
            await tx
              .update(coinCarouselImages)
              .set({ position: i, updatedAt: now })
              .where(eq(coinCarouselImages.id, remaining[i].id));
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "coin_carousel.delete",
            targetType: "coin_carousel_image",
            targetId: String(deleted.id),
            details: { actor: ctx.admin.username },
          });
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to delete coin carousel image:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to remove coin carousel image.",
        });
      }

      if (storagePathToDelete) {
        await deleteProductImage(storagePathToDelete);
      }

      return { success: true };
    }),
});
