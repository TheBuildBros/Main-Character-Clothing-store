import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  productImages,
  products,
  productSizes,
  wishlistItems,
  type Product,
  type ProductSize,
} from "../drizzle/schema";
import type { PublicSizeAvailability, StockStatus } from "./catalog";
import { protectedProcedure, router } from "./_core/trpc";
import { db } from "./db";

const SIZE_ORDER: readonly ProductSize["size"][] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "ONE",
];

export type PublicWishlistItem = {
  slug: string;
  name: string;
  category: Product["category"];
  color: string;
  imageUrl: string | null;
  pricePaise: number;
  stockStatus: StockStatus;
  sizes: PublicSizeAvailability[];
};

type DbExecutor = Pick<typeof db, "select" | "insert" | "delete">;

function computeSizeStockStatus(
  stock: number,
  lowStockThreshold: number
): StockStatus {
  if (stock <= 0) return "sold_out";
  if (stock <= lowStockThreshold) return "low_stock";
  return "in_stock";
}

function aggregateProductStockStatus(
  sizes: PublicSizeAvailability[]
): StockStatus {
  if (sizes.some((row) => row.status === "in_stock")) return "in_stock";
  if (sizes.some((row) => row.status === "low_stock")) return "low_stock";
  return "sold_out";
}

function sortSizeRows<T extends { size: ProductSize["size"] }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)
  );
}

async function readWishlistItems(
  executor: DbExecutor,
  userId: number
): Promise<PublicWishlistItem[]> {
  const rows = await executor
    .select({
      internalProductId: products.id,
      slug: products.slug,
      name: products.name,
      category: products.category,
      color: products.color,
      pricePaise: products.pricePaise,
      fallbackImageUrl: products.imageUrl,
    })
    .from(wishlistItems)
    .innerJoin(products, eq(wishlistItems.productId, products.id))
    .where(and(eq(wishlistItems.userId, userId), eq(products.isPublished, true)))
    .orderBy(desc(wishlistItems.createdAt));

  if (rows.length === 0) {
    return [];
  }

  const productIds = rows.map((row) => row.internalProductId);

  const [sizeRows, imageRows] = await Promise.all([
    executor
      .select({
        productId: productSizes.productId,
        size: productSizes.size,
        stock: productSizes.stock,
        lowStockThreshold: productSizes.lowStockThreshold,
      })
      .from(productSizes)
      .where(inArray(productSizes.productId, productIds)),
    executor
      .select({
        productId: productImages.productId,
        url: productImages.url,
        position: productImages.position,
      })
      .from(productImages)
      .where(inArray(productImages.productId, productIds))
      .orderBy(asc(productImages.position)),
  ]);

  const rawSizesByProduct = new Map<
    number,
    Array<{ size: ProductSize["size"]; stock: number; lowStockThreshold: number }>
  >();
  for (const row of sizeRows) {
    if (row.size === "XS") continue;
    const list = rawSizesByProduct.get(row.productId) ?? [];
    list.push(row);
    rawSizesByProduct.set(row.productId, list);
  }

  const primaryImageByProduct = new Map<number, string>();
  for (const img of imageRows) {
    if (!primaryImageByProduct.has(img.productId)) {
      primaryImageByProduct.set(img.productId, img.url);
    }
  }

  return rows.map((row) => {
    const sortedSizes: PublicSizeAvailability[] = sortSizeRows(
      rawSizesByProduct.get(row.internalProductId) ?? []
    ).map((s) => ({
      size: s.size,
      stock: s.stock,
      status: computeSizeStockStatus(s.stock, s.lowStockThreshold),
    }));

    return {
      slug: row.slug,
      name: row.name,
      category: row.category,
      color: row.color,
      imageUrl:
        primaryImageByProduct.get(row.internalProductId) ??
        row.fallbackImageUrl ??
        null,
      pricePaise: row.pricePaise,
      stockStatus: aggregateProductStockStatus(sortedSizes),
      sizes: sortedSizes,
    };
  });
}

export const wishlistRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const items = await readWishlistItems(db, ctx.user.id);
    return { items };
  }),

  add: protectedProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [product] = await db
        .select({ id: products.id })
        .from(products)
        .where(and(eq(products.slug, input.slug), eq(products.isPublished, true)))
        .limit(1);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found or currently unavailable",
        });
      }

      await db
        .insert(wishlistItems)
        .values({
          userId: ctx.user.id,
          productId: product.id,
        })
        .onConflictDoNothing({
          target: [wishlistItems.userId, wishlistItems.productId],
        });

      const items = await readWishlistItems(db, ctx.user.id);
      return { items };
    }),

  remove: protectedProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const [product] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, input.slug))
        .limit(1);

      if (product) {
        await db
          .delete(wishlistItems)
          .where(
            and(
              eq(wishlistItems.userId, ctx.user.id),
              eq(wishlistItems.productId, product.id)
            )
          );
      }

      const items = await readWishlistItems(db, ctx.user.id);
      return { items };
    }),

  merge: protectedProcedure
    .input(
      z.object({
        slugs: z.array(z.string().trim().min(1)).max(100),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uniqueSlugs = Array.from(new Set(input.slugs));

      const items = await db.transaction(async (tx) => {
        if (uniqueSlugs.length > 0) {
          const validProducts = await tx
            .select({ id: products.id })
            .from(products)
            .where(
              and(
                inArray(products.slug, uniqueSlugs),
                eq(products.isPublished, true)
              )
            );

          if (validProducts.length > 0) {
            await tx
              .insert(wishlistItems)
              .values(
                validProducts.map((product) => ({
                  userId: ctx.user.id,
                  productId: product.id,
                }))
              )
              .onConflictDoNothing({
                target: [wishlistItems.userId, wishlistItems.productId],
              });
          }
        }

        return readWishlistItems(tx, ctx.user.id);
      });

      return { items };
    }),
});
