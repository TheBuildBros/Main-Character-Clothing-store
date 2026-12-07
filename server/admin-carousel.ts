import { TRPCError } from "@trpc/server";
import { asc, eq, max } from "drizzle-orm";
import { z } from "zod";
import { adminAuditLog, heroCarouselImages } from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { db } from "./db";
import { invalidateHeroCarouselCache } from "./hero-carousel-cache";
import {
  ALLOWED_PRODUCT_IMAGE_MIMES,
  deleteProductImage,
  extractPath,
  MAX_PRODUCT_IMAGE_BYTES,
  uploadHeroCarouselImage,
  type AllowedImageMime,
} from "./product-images";

function verifyMagicBytes(buffer: Buffer, mimeType: AllowedImageMime): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

const IMAGE_URL_RE = /^(https?:\/\/.+|\/[a-zA-Z0-9._/-]+)$/;

export const adminCarouselRouter = router({
  list: adminProcedure.query(async () => {
    return db
      .select({
        id: heroCarouselImages.id,
        url: heroCarouselImages.url,
        alt: heroCarouselImages.alt,
        position: heroCarouselImages.position,
        isActive: heroCarouselImages.isActive,
        createdAt: heroCarouselImages.createdAt,
      })
      .from(heroCarouselImages)
      .orderBy(asc(heroCarouselImages.position), asc(heroCarouselImages.id));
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
      const cleanedBase64 = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
      const buffer = Buffer.from(cleanedBase64, "base64");

      if (buffer.length === 0 || buffer.length > MAX_PRODUCT_IMAGE_BYTES) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Image must be between 1 byte and 5 MB",
        });
      }

      if (!verifyMagicBytes(buffer, input.mimeType)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Uploaded file contents do not match declared image type",
        });
      }

      const uploaded = await uploadHeroCarouselImage({
        buffer,
        mimeType: input.mimeType,
      });

      const [{ maxPos }] = await db
        .select({ maxPos: max(heroCarouselImages.position) })
        .from(heroCarouselImages);
      const nextPosition = (maxPos ?? -1) + 1;

      const [created] = await db
        .insert(heroCarouselImages)
        .values({
          url: uploaded.url,
          alt: input.alt?.trim() || "Main Character product photograph",
          position: nextPosition,
          isActive: true,
        })
        .returning();

      await db.insert(adminAuditLog).values({
        actorUserId: null,
        action: "hero_carousel.upload",
        targetType: "hero_carousel_image",
        targetId: String(created.id),
        details: {
          actor: ctx.admin.username,
          path: uploaded.path,
        },
      });

      invalidateHeroCarouselCache();
      return created;
    }),

  addImageUrl: adminProcedure
    .input(
      z.object({
        url: z
          .string()
          .trim()
          .min(1, "Image URL is required")
          .max(2000, "URL is too long")
          .regex(IMAGE_URL_RE, "Enter a valid http(s) URL or local /images/... path"),
        alt: z.string().trim().max(200).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const [{ maxPos }] = await db
        .select({ maxPos: max(heroCarouselImages.position) })
        .from(heroCarouselImages);
      const nextPosition = (maxPos ?? -1) + 1;

      const [created] = await db
        .insert(heroCarouselImages)
        .values({
          url: input.url,
          alt: input.alt?.trim() || "Main Character product photograph",
          position: nextPosition,
          isActive: true,
        })
        .returning();

      await db.insert(adminAuditLog).values({
        actorUserId: null,
        action: "hero_carousel.add_url",
        targetType: "hero_carousel_image",
        targetId: String(created.id),
        details: {
          actor: ctx.admin.username,
          url: input.url,
        },
      });

      invalidateHeroCarouselCache();
      return created;
    }),

  reorder: adminProcedure
    .input(
      z.object({
        ids: z.array(z.number().int().positive()).min(1).max(50),
      })
    )
    .mutation(async ({ input, ctx }) => {
      await db.transaction(async (tx) => {
        for (let i = 0; i < input.ids.length; i++) {
          await tx
            .update(heroCarouselImages)
            .set({ position: i })
            .where(eq(heroCarouselImages.id, input.ids[i]));
        }

        await tx.insert(adminAuditLog).values({
          actorUserId: null,
          action: "hero_carousel.reorder",
          targetType: "hero_carousel_image",
          targetId: input.ids.join(","),
          details: { actor: ctx.admin.username },
        });
      });

      invalidateHeroCarouselCache();
      return { success: true };
    }),

  toggleActive: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        isActive: z.boolean(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const [updated] = await db
        .update(heroCarouselImages)
        .set({ isActive: input.isActive })
        .where(eq(heroCarouselImages.id, input.id))
        .returning();

      if (!updated) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Carousel image not found" });
      }

      await db.insert(adminAuditLog).values({
        actorUserId: null,
        action: "hero_carousel.toggle",
        targetType: "hero_carousel_image",
        targetId: String(updated.id),
        details: { actor: ctx.admin.username, isActive: input.isActive },
      });

      invalidateHeroCarouselCache();
      return updated;
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input, ctx }) => {
      const [deleted] = await db
        .delete(heroCarouselImages)
        .where(eq(heroCarouselImages.id, input.id))
        .returning();

      if (!deleted) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Carousel image not found" });
      }

      const storagePath = extractPath(deleted.url);
      if (storagePath) {
        await deleteProductImage(storagePath);
      }

      await db.insert(adminAuditLog).values({
        actorUserId: null,
        action: "hero_carousel.delete",
        targetType: "hero_carousel_image",
        targetId: String(deleted.id),
        details: { actor: ctx.admin.username },
      });

      invalidateHeroCarouselCache();
      return { success: true };
    }),
});
