import { TRPCError } from "@trpc/server";
import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import {
  cartItems,
  carts,
  productImages,
  products,
  productSizes,
  productVariants,
  type ProductSize,
} from "../drizzle/schema";
import { protectedProcedure, router } from "./_core/trpc";
import { db } from "./db";
import {
  ALL_PRODUCT_SIZES,
  isSizeValidForCategory,
} from "../shared/product-config";

const MAX_ITEM_QUANTITY = 10;

const SIZE_VALUES = ALL_PRODUCT_SIZES satisfies readonly ProductSize["size"][];

type SizeCode = (typeof SIZE_VALUES)[number];

export type PublicCartItem = {
  productId: string;
  name: string;
  size: SizeCode;
  color: string;
  quantity: number;
  unitPricePaise: number;
  imageUrl: string | null;
};

type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete">;

function normalizeSize(raw: string): SizeCode | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const upper =
    trimmed.toLowerCase() === "one size" ? "ONE" : trimmed.toUpperCase();
  return (SIZE_VALUES as readonly string[]).includes(upper)
    ? (upper as SizeCode)
    : null;
}

const sizeInputSchema = z
  .string()
  .trim()
  .transform((value) =>
    value.toLowerCase() === "one size" ? "ONE" : value.toUpperCase()
  )
  .pipe(z.enum(SIZE_VALUES));

const quantityInputSchema = z.number().int().min(1).max(MAX_ITEM_QUANTITY);

async function getOrCreateCartId(
  executor: DbExecutor,
  userId: number
): Promise<number> {
  const [inserted] = await executor
    .insert(carts)
    .values({ userId })
    .onConflictDoNothing({ target: carts.userId })
    .returning({ id: carts.id });

  if (inserted) {
    return inserted.id;
  }

  const [existing] = await executor
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  if (!existing) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Could not initialize cart",
    });
  }

  return existing.id;
}

async function readCartItems(
  executor: DbExecutor,
  cartId: number
): Promise<PublicCartItem[]> {
  const rows = await executor
    .select({
      internalProductId: products.id,
      slug: products.slug,
      name: products.name,
      itemColor: cartItems.color,
      fallbackColor: products.color,
      size: cartItems.size,
      quantity: cartItems.quantity,
      pricePaise: products.pricePaise,
      fallbackImageUrl: products.imageUrl,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.cartId, cartId))
    .orderBy(asc(cartItems.addedAt), asc(cartItems.id));

  if (rows.length === 0) {
    return [];
  }

  const productIds = Array.from(new Set(rows.map((row) => row.internalProductId)));
  const imageRows = await executor
    .select({
      productId: productImages.productId,
      url: productImages.url,
      position: productImages.position,
    })
    .from(productImages)
    .where(inArray(productImages.productId, productIds))
    .orderBy(asc(productImages.position));

  const primaryImageByProduct = new Map<number, string>();
  for (const img of imageRows) {
    if (!primaryImageByProduct.has(img.productId)) {
      primaryImageByProduct.set(img.productId, img.url);
    }
  }

  return rows.map((row) => ({
    productId: row.slug,
    name: row.name,
    size: row.size,
    color: row.itemColor ?? row.fallbackColor,
    quantity: row.quantity,
    unitPricePaise: row.pricePaise,
    imageUrl: primaryImageByProduct.get(row.internalProductId) ?? row.fallbackImageUrl ?? null,
  }));
}

async function findPurchasableProductSize(
  executor: DbExecutor,
  slug: string,
  size: SizeCode,
  requestedColor?: string
): Promise<{ productId: number; color: string } | null> {
  const [product] = await executor
    .select({
      id: products.id,
      category: products.category,
      color: products.color,
    })
    .from(products)
    .where(
      and(
        eq(products.slug, slug),
        eq(products.isPublished, true),
        ne(products.category, "jersey")
      )
    )
    .limit(1);

  if (!product || !isSizeValidForCategory(product.category, size)) {
    return null;
  }

  const publishedVariants = await executor
    .select({
      id: productVariants.id,
      color: productVariants.color,
    })
    .from(productVariants)
    .where(
      and(
        eq(productVariants.productId, product.id),
        eq(productVariants.isPublished, true)
      )
    )
    .orderBy(asc(productVariants.position), asc(productVariants.id));

  const trimmedColor = requestedColor?.trim();
  const matchedVariant = trimmedColor
    ? publishedVariants.find(
        (v) => v.color.trim().toLowerCase() === trimmedColor.toLowerCase()
      )
    : publishedVariants[0];

  if (!matchedVariant) {
    return null;
  }

  const [sizeRow] = await executor
    .select({ stock: productSizes.stock })
    .from(productSizes)
    .where(
      and(
        eq(productSizes.variantId, matchedVariant.id),
        eq(productSizes.size, size)
      )
    )
    .limit(1);

  if (!sizeRow || sizeRow.stock <= 0) {
    return null;
  }

  return { productId: product.id, color: matchedVariant.color };
}

export const cartRouter = router({
  get: protectedProcedure.query(async ({ ctx }) => {
    const cartId = await getOrCreateCartId(db, ctx.user.id);
    const items = await readCartItems(db, cartId);
    return { items };
  }),

  addItem: protectedProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
        size: sizeInputSchema,
        color: z.string().trim().max(60).optional(),
        quantity: quantityInputSchema.default(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [product] = await db
        .select({
          id: products.id,
          category: products.category,
        })
        .from(products)
        .where(
          and(
            eq(products.slug, input.slug),
            eq(products.isPublished, true),
            ne(products.category, "jersey")
          )
        )
        .limit(1);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found or currently unavailable",
        });
      }

      if (!isSizeValidForCategory(product.category, input.size)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Selected size is not available for this product",
        });
      }

      const publishedVariants = await db
        .select({
          id: productVariants.id,
          color: productVariants.color,
        })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.productId, product.id),
            eq(productVariants.isPublished, true)
          )
        )
        .orderBy(asc(productVariants.position), asc(productVariants.id));

      const requestedColor = input.color?.trim();
      const matchedVariant = requestedColor
        ? publishedVariants.find(
            (v) => v.color.trim().toLowerCase() === requestedColor.toLowerCase()
          )
        : publishedVariants[0];

      if (!matchedVariant) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Selected colour is currently unavailable",
        });
      }

      const [sizeRow] = await db
        .select({ stock: productSizes.stock })
        .from(productSizes)
        .where(
          and(
            eq(productSizes.variantId, matchedVariant.id),
            eq(productSizes.size, input.size)
          )
        )
        .limit(1);

      if (!sizeRow || sizeRow.stock <= 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Selected size is currently sold out",
        });
      }

      const resolvedColor = matchedVariant.color;

      const items = await db.transaction(async (tx) => {
        const cartId = await getOrCreateCartId(tx, ctx.user.id);
        const [existing] = await tx
          .select({ id: cartItems.id, quantity: cartItems.quantity })
          .from(cartItems)
          .where(
            and(
              eq(cartItems.cartId, cartId),
              eq(cartItems.productId, product.id),
              eq(cartItems.color, resolvedColor),
              eq(cartItems.size, input.size)
            )
          )
          .limit(1);

        if (existing) {
          const nextQuantity = Math.min(
            MAX_ITEM_QUANTITY,
            existing.quantity + input.quantity
          );
          await tx
            .update(cartItems)
            .set({ quantity: nextQuantity })
            .where(eq(cartItems.id, existing.id));
        } else {
          await tx.insert(cartItems).values({
            cartId,
            productId: product.id,
            color: resolvedColor,
            size: input.size,
            quantity: Math.min(MAX_ITEM_QUANTITY, input.quantity),
          });
        }

        await tx
          .update(carts)
          .set({ updatedAt: new Date() })
          .where(eq(carts.id, cartId));

        return readCartItems(tx, cartId);
      });

      return { items };
    }),

  updateQuantity: protectedProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
        size: sizeInputSchema,
        color: z.string().trim().max(60).optional(),
        quantity: quantityInputSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [cart] = await db
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, ctx.user.id))
        .limit(1);

      if (!cart) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item not found in your bag",
        });
      }

      const [product] = await db
        .select({ id: products.id, color: products.color })
        .from(products)
        .where(eq(products.slug, input.slug))
        .limit(1);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item not found in your bag",
        });
      }

      const trimmedColor = input.color?.trim();
      let updated: Array<{ id: number }> = [];

      if (trimmedColor) {
        updated = await db
          .update(cartItems)
          .set({ quantity: input.quantity })
          .where(
            and(
              eq(cartItems.cartId, cart.id),
              eq(cartItems.productId, product.id),
              eq(cartItems.color, trimmedColor),
              eq(cartItems.size, input.size)
            )
          )
          .returning({ id: cartItems.id });

        if (
          updated.length === 0 &&
          trimmedColor.toLowerCase() === product.color.trim().toLowerCase()
        ) {
          updated = await db
            .update(cartItems)
            .set({ quantity: input.quantity })
            .where(
              and(
                eq(cartItems.cartId, cart.id),
                eq(cartItems.productId, product.id),
                isNull(cartItems.color),
                eq(cartItems.size, input.size)
              )
            )
            .returning({ id: cartItems.id });
        }
      } else {
        updated = await db
          .update(cartItems)
          .set({ quantity: input.quantity })
          .where(
            and(
              eq(cartItems.cartId, cart.id),
              eq(cartItems.productId, product.id),
              isNull(cartItems.color),
              eq(cartItems.size, input.size)
            )
          )
          .returning({ id: cartItems.id });
      }

      if (updated.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Item not found in your bag",
        });
      }

      await db
        .update(carts)
        .set({ updatedAt: new Date() })
        .where(eq(carts.id, cart.id));

      const items = await readCartItems(db, cart.id);
      return { items };
    }),

  removeItem: protectedProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
        size: sizeInputSchema,
        color: z.string().trim().max(60).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [cart] = await db
        .select({ id: carts.id })
        .from(carts)
        .where(eq(carts.userId, ctx.user.id))
        .limit(1);

      if (!cart) {
        return { items: [] as PublicCartItem[] };
      }

      const [product] = await db
        .select({ id: products.id, color: products.color })
        .from(products)
        .where(eq(products.slug, input.slug))
        .limit(1);

      if (product) {
        const trimmedColor = input.color?.trim();
        if (trimmedColor) {
          const deleted = await db
            .delete(cartItems)
            .where(
              and(
                eq(cartItems.cartId, cart.id),
                eq(cartItems.productId, product.id),
                eq(cartItems.color, trimmedColor),
                eq(cartItems.size, input.size)
              )
            )
            .returning({ id: cartItems.id });

          if (
            deleted.length === 0 &&
            trimmedColor.toLowerCase() === product.color.trim().toLowerCase()
          ) {
            await db
              .delete(cartItems)
              .where(
                and(
                  eq(cartItems.cartId, cart.id),
                  eq(cartItems.productId, product.id),
                  isNull(cartItems.color),
                  eq(cartItems.size, input.size)
                )
              );
          }
        } else {
          await db
            .delete(cartItems)
            .where(
              and(
                eq(cartItems.cartId, cart.id),
                eq(cartItems.productId, product.id),
                isNull(cartItems.color),
                eq(cartItems.size, input.size)
              )
            );
        }

        await db
          .update(carts)
          .set({ updatedAt: new Date() })
          .where(eq(carts.id, cart.id));
      }

      const items = await readCartItems(db, cart.id);
      return { items };
    }),

  clear: protectedProcedure.mutation(async ({ ctx }) => {
    const [cart] = await db
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.userId, ctx.user.id))
      .limit(1);

    if (cart) {
      await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
      await db
        .update(carts)
        .set({ updatedAt: new Date() })
        .where(eq(carts.id, cart.id));
    }

    return { items: [] as PublicCartItem[] };
  }),

  merge: protectedProcedure
    .input(
      z.object({
        items: z
          .array(
            z.object({
              slug: z.string().trim().min(1),
              size: z.string().trim().min(1),
              color: z.string().trim().max(60).optional(),
              quantity: quantityInputSchema,
            })
          )
          .max(50),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const items = await db.transaction(async (tx) => {
        const cartId = await getOrCreateCartId(tx, ctx.user.id);

        for (const entry of input.items) {
          const normalizedSize = normalizeSize(entry.size);
          if (!normalizedSize) continue;

          const valid = await findPurchasableProductSize(
            tx,
            entry.slug,
            normalizedSize,
            entry.color
          );
          if (!valid) continue;

          const [existing] = await tx
            .select({ id: cartItems.id, quantity: cartItems.quantity })
            .from(cartItems)
            .where(
              and(
                eq(cartItems.cartId, cartId),
                eq(cartItems.productId, valid.productId),
                eq(cartItems.color, valid.color),
                eq(cartItems.size, normalizedSize)
              )
            )
            .limit(1);

          if (existing) {
            const nextQuantity = Math.min(
              MAX_ITEM_QUANTITY,
              existing.quantity + entry.quantity
            );
            await tx
              .update(cartItems)
              .set({ quantity: nextQuantity })
              .where(eq(cartItems.id, existing.id));
          } else {
            await tx.insert(cartItems).values({
              cartId,
              productId: valid.productId,
              color: valid.color,
              size: normalizedSize,
              quantity: Math.min(MAX_ITEM_QUANTITY, entry.quantity),
            });
          }
        }

        await tx
          .update(carts)
          .set({ updatedAt: new Date() })
          .where(eq(carts.id, cartId));

        return readCartItems(tx, cartId);
      });

      return { items };
    }),
});
