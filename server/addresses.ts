import { TRPCError } from "@trpc/server";
import { and, desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { addresses } from "../drizzle/schema";
import { protectedProcedure, router } from "./_core/trpc";
import { db } from "./db";

const publicAddressColumns = {
  id: addresses.id,
  fullName: addresses.fullName,
  phone: addresses.phone,
  pincode: addresses.pincode,
  city: addresses.city,
  state: addresses.state,
  line1: addresses.line1,
  line2: addresses.line2,
  landmark: addresses.landmark,
  addressType: addresses.addressType,
  isDefault: addresses.isDefault,
  createdAt: addresses.createdAt,
  updatedAt: addresses.updatedAt,
};

const optionalText = (label: string) =>
  z
    .string()
    .trim()
    .max(200, `${label} must be 200 characters or fewer`)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

const addressInputSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name must be 80 characters or fewer"),
  phone: z
    .string()
    .trim()
    .regex(
      /^[6-9]\d{9}$/,
      "Mobile number must be 10 digits starting with 6, 7, 8, or 9"
    ),
  pincode: z.string().trim().regex(/^\d{6}$/, "Pincode must be exactly 6 digits"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(80, "City must be 80 characters or fewer"),
  state: z
    .string()
    .trim()
    .min(2, "State must be at least 2 characters")
    .max(80, "State must be 80 characters or fewer"),
  line1: z
    .string()
    .trim()
    .min(3, "House no. and building must be at least 3 characters")
    .max(200, "House no. and building must be 200 characters or fewer"),
  line2: optionalText("Road name, area, colony"),
  landmark: optionalText("Landmark"),
  addressType: z.enum(["home", "work"]).default("home"),
  setDefault: z.boolean().default(false),
});

const addressIdSchema = z.object({
  id: z.number().int().positive(),
});

export const addressesRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    return db
      .select(publicAddressColumns)
      .from(addresses)
      .where(eq(addresses.userId, ctx.user.id))
      .orderBy(desc(addresses.isDefault), desc(addresses.updatedAt));
  }),

  create: protectedProcedure
    .input(addressInputSchema)
    .mutation(async ({ ctx, input }) => {
      return db.transaction(async (tx) => {
        const existing = await tx
          .select({ id: addresses.id })
          .from(addresses)
          .where(eq(addresses.userId, ctx.user.id))
          .limit(1);

        const makeDefault = existing.length === 0 || input.setDefault;

        if (makeDefault && existing.length > 0) {
          await tx
            .update(addresses)
            .set({ isDefault: false, updatedAt: new Date() })
            .where(
              and(eq(addresses.userId, ctx.user.id), eq(addresses.isDefault, true))
            );
        }

        const [created] = await tx
          .insert(addresses)
          .values({
            userId: ctx.user.id,
            fullName: input.fullName,
            phone: input.phone,
            pincode: input.pincode,
            city: input.city,
            state: input.state,
            line1: input.line1,
            line2: input.line2,
            landmark: input.landmark,
            addressType: input.addressType,
            isDefault: makeDefault,
          })
          .returning(publicAddressColumns);

        return created;
      });
    }),

  update: protectedProcedure
    .input(addressInputSchema.extend({ id: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({
            id: addresses.id,
            userId: addresses.userId,
            isDefault: addresses.isDefault,
          })
          .from(addresses)
          .where(eq(addresses.id, input.id))
          .limit(1);

        if (!existing || existing.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Address not found",
          });
        }

        const makeDefault = input.setDefault ? true : existing.isDefault;

        if (input.setDefault && !existing.isDefault) {
          await tx
            .update(addresses)
            .set({ isDefault: false, updatedAt: new Date() })
            .where(
              and(
                eq(addresses.userId, ctx.user.id),
                eq(addresses.isDefault, true),
                ne(addresses.id, input.id)
              )
            );
        }

        const [updated] = await tx
          .update(addresses)
          .set({
            fullName: input.fullName,
            phone: input.phone,
            pincode: input.pincode,
            city: input.city,
            state: input.state,
            line1: input.line1,
            line2: input.line2,
            landmark: input.landmark,
            addressType: input.addressType,
            isDefault: makeDefault,
            updatedAt: new Date(),
          })
          .where(and(eq(addresses.id, input.id), eq(addresses.userId, ctx.user.id)))
          .returning(publicAddressColumns);

        return updated;
      });
    }),

  setDefault: protectedProcedure
    .input(addressIdSchema)
    .mutation(async ({ ctx, input }) => {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: addresses.id, userId: addresses.userId })
          .from(addresses)
          .where(eq(addresses.id, input.id))
          .limit(1);

        if (!existing || existing.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Address not found",
          });
        }

        await tx
          .update(addresses)
          .set({ isDefault: false, updatedAt: new Date() })
          .where(
            and(
              eq(addresses.userId, ctx.user.id),
              eq(addresses.isDefault, true),
              ne(addresses.id, input.id)
            )
          );

        const [updated] = await tx
          .update(addresses)
          .set({ isDefault: true, updatedAt: new Date() })
          .where(and(eq(addresses.id, input.id), eq(addresses.userId, ctx.user.id)))
          .returning(publicAddressColumns);

        return updated;
      });
    }),

  remove: protectedProcedure
    .input(addressIdSchema)
    .mutation(async ({ ctx, input }) => {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({
            id: addresses.id,
            userId: addresses.userId,
            isDefault: addresses.isDefault,
          })
          .from(addresses)
          .where(eq(addresses.id, input.id))
          .limit(1);

        if (!existing || existing.userId !== ctx.user.id) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Address not found",
          });
        }

        await tx
          .delete(addresses)
          .where(and(eq(addresses.id, input.id), eq(addresses.userId, ctx.user.id)));

        if (existing.isDefault) {
          const [replacement] = await tx
            .select({ id: addresses.id })
            .from(addresses)
            .where(eq(addresses.userId, ctx.user.id))
            .orderBy(desc(addresses.updatedAt), desc(addresses.id))
            .limit(1);

          if (replacement) {
            await tx
              .update(addresses)
              .set({ isDefault: true, updatedAt: new Date() })
              .where(
                and(
                  eq(addresses.id, replacement.id),
                  eq(addresses.userId, ctx.user.id)
                )
              );
          }
        }

        return { success: true } as const;
      });
    }),
});
