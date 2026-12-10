import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, ilike, inArray, lt, ne, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import {
  adminAuditLog,
  productCategoryEnum,
  productImages,
  products,
  productSizeEnum,
  productSizes,
  productTagEnum,
  productTags,
  productVariants,
  stockMovements,
} from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { invalidateCatalogCache } from "./catalog-cache";
import { db } from "./db";
import {
  ALLOWED_PRODUCT_IMAGE_MIMES,
  deleteProductImage,
  extractPath,
  MAX_PRODUCT_IMAGE_BYTES,
  uploadProductImage,
  type AllowedImageMime,
} from "./product-images";
import {
  TOP_SIZES,
  isSizeValidForCategory,
  sizesForCategory,
} from "../shared/product-config";

const CATEGORY_VALUES = productCategoryEnum.enumValues;
const SIZE_VALUES = productSizeEnum.enumValues;
const TAG_VALUES = productTagEnum.enumValues;

const PAGE_LIMIT = 50;
const MAX_IMAGES_PER_PRODUCT = 10;
const SLUG_RE = /^[a-z0-9-]{2,120}$/;
const HEX_COLOR_RE = /^(#[0-9a-fA-F]{6})?$/;

const VALID_CATEGORY_SIZE_SQL = sql`(
  (${products.category} IN ('jeans', 'other-bottoms') AND ps.size IN ('28', '30', '32', '34', '36'))
  OR (${products.category} = 'accessories' AND ps.size = 'ONE')
  OR (${products.category} NOT IN ('jeans', 'other-bottoms', 'accessories') AND ps.size IN (${sql.join(
    TOP_SIZES.map((size) => sql`${size}`),
    sql`, `
  )}))
) AND EXISTS (
  SELECT 1 FROM product_variants pv WHERE pv.id = ps.variant_id AND pv.is_published = true
)`;

function isTopCategory(category: string): boolean {
  return (
    category !== "jeans" &&
    category !== "other-bottoms" &&
    category !== "accessories"
  );
}

function assertSizesValidForCategory(
  category: string,
  sizes: Array<{ size: string }>
): void {
  for (const entry of sizes) {
    if (!isSizeValidForCategory(category, entry.size)) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Size not valid for this category",
      });
    }
  }
}

function escapeLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;
}

function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

function parseCareLines(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function normalizeOptionalText(val: string | null | undefined): string | null {
  if (val == null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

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

const priceRupeesSchema = z
  .number()
  .finite("Enter a valid price")
  .min(1, "Price must be at least ₹1")
  .max(1_000_000, "Price cannot exceed ₹10,00,000")
  .refine(hasAtMostTwoDecimals, "Price can have at most two decimal places");

const sizeInputSchema = z.object({
  size: z.enum(SIZE_VALUES),
  stock: z
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative")
    .max(100_000, "Stock cannot exceed 100,000")
    .nullable(),
  lowStockThreshold: z
    .number()
    .int("Threshold must be a whole number")
    .min(0, "Threshold cannot be negative")
    .max(1_000, "Threshold cannot exceed 1,000")
    .default(5),
});

const variantInputSchema = z.object({
  id: z.number().int().positive().optional(),
  color: z
    .string()
    .trim()
    .min(1, "Color is required")
    .max(60, "Color cannot exceed 60 characters"),
  colorHex: z
    .string()
    .trim()
    .regex(HEX_COLOR_RE, "Color hex must be #RRGGBB or empty")
    .optional()
    .nullable(),
  sizes: z.array(sizeInputSchema).default([]),
});

const productPayloadBaseSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(120, "Slug cannot exceed 120 characters")
    .regex(SLUG_RE, "Slug may only contain lowercase letters, digits, and hyphens"),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(200, "Name cannot exceed 200 characters"),
  category: z.enum(CATEGORY_VALUES),
  variants: z
    .array(variantInputSchema)
    .min(1, "At least one colour is required"),
  description: z
    .string()
    .max(2000, "Description cannot exceed 2000 characters")
    .optional()
    .nullable(),
  careInstructions: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Care instruction line cannot be empty")
        .max(200, "Each care instruction line cannot exceed 200 characters")
    )
    .max(10, "At most 10 care instruction lines are allowed")
    .default([]),
  replacementPolicy: z
    .string()
    .max(1000, "Replacement policy cannot exceed 1000 characters")
    .optional()
    .nullable(),
  returnPolicy: z
    .string()
    .max(1000, "Return policy cannot exceed 1000 characters")
    .optional()
    .nullable(),
  sizeGuide: z
    .string()
    .max(2000, "Size guide cannot exceed 2000 characters")
    .optional()
    .nullable(),
  priceRupees: priceRupeesSchema,
  compareAtPriceRupees: priceRupeesSchema.optional().nullable(),
  isPublished: z.boolean().default(false),
  tags: z.array(z.enum(TAG_VALUES)).default([]),
});

function validateCompareAtPrice<T extends z.ZodTypeAny>(schema: T) {
  return schema.superRefine((data: unknown, ctx) => {
    const val = data as {
      priceRupees: number;
      compareAtPriceRupees?: number | null;
      variants: Array<{
        color: string;
        sizes: Array<{ size: string }>;
      }>;
    };
    if (
      val.compareAtPriceRupees != null &&
      val.compareAtPriceRupees <= val.priceRupees
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["compareAtPriceRupees"],
        message: "Compare-at price must be greater than price",
      });
    }
    const seenColors = new Set<string>();
    for (let i = 0; i < val.variants.length; i++) {
      const variant = val.variants[i];
      const colorKey = variant.color.trim().toLowerCase();
      if (seenColors.has(colorKey)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["variants"],
          message: `Duplicate colour name: ${variant.color.trim()}`,
        });
        break;
      }
      seenColors.add(colorKey);

      const seenSizes = new Set<string>();
      for (const s of variant.sizes) {
        if (seenSizes.has(s.size)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["variants"],
            message: `Duplicate size entry (${s.size}) in colour ${variant.color.trim()}`,
          });
          return;
        }
        seenSizes.add(s.size);
      }
    }
  });
}

const createProductSchema = validateCompareAtPrice(productPayloadBaseSchema);
const updateProductSchema = validateCompareAtPrice(
  productPayloadBaseSchema.extend({
    id: z.number().int().positive(),
  })
);

type DbOrTx = Pick<typeof db, "select" | "update" | "insert" | "delete">;

async function syncMainImageUrl(tx: DbOrTx, productId: number): Promise<string | null> {
  const [firstImg] = await tx
    .select({ url: productImages.url })
    .from(productImages)
    .where(eq(productImages.productId, productId))
    .orderBy(asc(productImages.position))
    .limit(1);

  const mainUrl = firstImg?.url ?? null;
  await tx
    .update(products)
    .set({ imageUrl: mainUrl, updatedAt: new Date() })
    .where(eq(products.id, productId));
  return mainUrl;
}

export const adminProductsRouter = router({
  list: adminProcedure
    .input(
      z
        .object({
          search: z.string().trim().max(120).optional(),
          category: z.enum(CATEGORY_VALUES).optional(),
          status: z.enum(["all", "published", "draft"]).default("all"),
          tag: z.enum(TAG_VALUES).optional(),
          stock: z.enum(["all", "low", "out"]).default("all"),
          cursor: z.number().int().positive().optional(),
        })
        .default({ status: "all", stock: "all" })
    )
    .query(async ({ input }) => {
      const conditions: SQL[] = [];

      if (input.search) {
        const pattern = `%${escapeLike(input.search)}%`;
        const match = or(ilike(products.name, pattern), ilike(products.slug, pattern));
        if (match) conditions.push(match);
      }

      if (input.category) {
        conditions.push(eq(products.category, input.category));
      }

      if (input.status === "published") {
        conditions.push(eq(products.isPublished, true));
      } else if (input.status === "draft") {
        conditions.push(eq(products.isPublished, false));
      }

      if (input.tag) {
        conditions.push(
          sql`EXISTS (SELECT 1 FROM product_tags pt WHERE pt.product_id = ${products.id} AND pt.tag = ${input.tag})`
        );
      }

      if (input.stock === "out") {
        conditions.push(
          sql`COALESCE((SELECT SUM(ps.stock) FROM product_sizes ps WHERE ps.product_id = ${products.id} AND ${VALID_CATEGORY_SIZE_SQL}), 0) = 0`
        );
      } else if (input.stock === "low") {
        conditions.push(
          sql`EXISTS (SELECT 1 FROM product_sizes ps WHERE ps.product_id = ${products.id} AND ${VALID_CATEGORY_SIZE_SQL} AND ps.stock > 0 AND ps.stock <= ps.low_stock_threshold)`
        );
      }

      if (input.cursor) {
        conditions.push(lt(products.id, input.cursor));
      }

      const rows = await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          category: products.category,
          color: products.color,
          pricePaise: products.pricePaise,
          isPublished: products.isPublished,
          imageUrl: products.imageUrl,
        })
        .from(products)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(products.id))
        .limit(PAGE_LIMIT + 1);

      const hasMore = rows.length > PAGE_LIMIT;
      const pageRows = hasMore ? rows.slice(0, PAGE_LIMIT) : rows;
      const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

      if (pageRows.length === 0) {
        return { items: [], nextCursor: null };
      }

      const ids = pageRows.map((p) => p.id);

      const [variantRows, sizeRows, tagRows, mainImageRows] = await Promise.all([
        db
          .select({
            id: productVariants.id,
            productId: productVariants.productId,
            color: productVariants.color,
            position: productVariants.position,
          })
          .from(productVariants)
          .where(
            and(
              inArray(productVariants.productId, ids),
              eq(productVariants.isPublished, true)
            )
          )
          .orderBy(asc(productVariants.position), asc(productVariants.id)),
        db
          .select({
            productId: productSizes.productId,
            variantId: productSizes.variantId,
            size: productSizes.size,
            stock: productSizes.stock,
            lowStockThreshold: productSizes.lowStockThreshold,
          })
          .from(productSizes)
          .where(inArray(productSizes.productId, ids)),
        db
          .select({
            productId: productTags.productId,
            tag: productTags.tag,
          })
          .from(productTags)
          .where(inArray(productTags.productId, ids)),
        db
          .select({
            productId: productImages.productId,
            url: productImages.url,
          })
          .from(productImages)
          .where(
            and(
              inArray(productImages.productId, ids),
              eq(productImages.position, 0)
            )
          ),
      ]);

      const publishedVariantIds = new Set(variantRows.map((v) => v.id));
      const variantCountByProduct = new Map<number, number>();
      const primaryColorByProduct = new Map<number, string>();
      for (const v of variantRows) {
        variantCountByProduct.set(
          v.productId,
          (variantCountByProduct.get(v.productId) ?? 0) + 1
        );
        if (!primaryColorByProduct.has(v.productId)) {
          primaryColorByProduct.set(v.productId, v.color);
        }
      }

      const categoryById = new Map(pageRows.map((row) => [row.id, row.category]));
      const stockByProduct = new Map<
        number,
        { totalStock: number; lowStock: boolean }
      >();
      for (const s of sizeRows) {
        if (!publishedVariantIds.has(s.variantId)) {
          continue;
        }
        const productCategory = categoryById.get(s.productId);
        if (!productCategory || !isSizeValidForCategory(productCategory, s.size)) {
          continue;
        }
        const entry = stockByProduct.get(s.productId) ?? {
          totalStock: 0,
          lowStock: false,
        };
        entry.totalStock += s.stock;
        if (s.stock > 0 && s.stock <= s.lowStockThreshold) {
          entry.lowStock = true;
        }
        stockByProduct.set(s.productId, entry);
      }

      const tagsByProduct = new Map<number, string[]>();
      for (const t of tagRows) {
        const list = tagsByProduct.get(t.productId) ?? [];
        list.push(t.tag);
        tagsByProduct.set(t.productId, list);
      }

      const mainImageByProduct = new Map<number, string>();
      for (const img of mainImageRows) {
        mainImageByProduct.set(img.productId, img.url);
      }

      return {
        items: pageRows.map((row) => {
          const stockInfo = stockByProduct.get(row.id) ?? {
            totalStock: 0,
            lowStock: false,
          };
          return {
            id: row.id,
            slug: row.slug,
            name: row.name,
            category: row.category,
            color: primaryColorByProduct.get(row.id) ?? row.color,
            variantCount: variantCountByProduct.get(row.id) ?? 0,
            pricePaise: row.pricePaise,
            totalStock: stockInfo.totalStock,
            lowStock: stockInfo.lowStock,
            isPublished: row.isPublished,
            tags: tagsByProduct.get(row.id) ?? [],
            imageUrl: mainImageByProduct.get(row.id) ?? row.imageUrl ?? null,
          };
        }),
        nextCursor,
      };
    }),

  get: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const [product] = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!product) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Product not found." });
      }

      const [variantRows, sizeRows, tagRows, imageRows] = await Promise.all([
        db
          .select({
            id: productVariants.id,
            color: productVariants.color,
            colorHex: productVariants.colorHex,
            position: productVariants.position,
            isPublished: productVariants.isPublished,
          })
          .from(productVariants)
          .where(
            and(
              eq(productVariants.productId, product.id),
              eq(productVariants.isPublished, true)
            )
          )
          .orderBy(asc(productVariants.position), asc(productVariants.id)),
        db
          .select({
            variantId: productSizes.variantId,
            size: productSizes.size,
            stock: productSizes.stock,
            lowStockThreshold: productSizes.lowStockThreshold,
          })
          .from(productSizes)
          .where(eq(productSizes.productId, product.id)),
        db
          .select({ tag: productTags.tag })
          .from(productTags)
          .where(eq(productTags.productId, product.id)),
        db
          .select({
            id: productImages.id,
            url: productImages.url,
            alt: productImages.alt,
            position: productImages.position,
          })
          .from(productImages)
          .where(eq(productImages.productId, product.id))
          .orderBy(asc(productImages.position)),
      ]);

      const sizesByVariant = new Map<
        number,
        Map<string, { stock: number; lowStockThreshold: number }>
      >();
      for (const row of sizeRows) {
        const map = sizesByVariant.get(row.variantId) ?? new Map();
        map.set(row.size, {
          stock: row.stock,
          lowStockThreshold: row.lowStockThreshold,
        });
        sizesByVariant.set(row.variantId, map);
      }

      const categorySizes = sizesForCategory(product.category);
      const variants = variantRows.map((variant) => {
        const sizeMap = sizesByVariant.get(variant.id) ?? new Map();
        return {
          id: variant.id,
          color: variant.color,
          colorHex: variant.colorHex ?? "",
          position: variant.position,
          isPublished: variant.isPublished,
          sizes: categorySizes.map((size) => {
            const row = sizeMap.get(size);
            return {
              size,
              stock: row ? row.stock : null,
              lowStockThreshold: row ? row.lowStockThreshold : 5,
            };
          }),
        };
      });

      const primaryVariant = variants[0];

      return {
        id: product.id,
        slug: product.slug,
        name: product.name,
        category: product.category,
        color: primaryVariant?.color ?? product.color,
        colorHex: primaryVariant?.colorHex ?? product.colorHex ?? "",
        description: product.description ?? "",
        careInstructions: parseCareLines(product.careInstructions),
        replacementPolicy: product.replacementPolicy ?? "",
        returnPolicy: product.returnPolicy ?? "",
        sizeGuide: product.sizeGuide ?? "",
        priceRupees: product.pricePaise / 100,
        compareAtPriceRupees:
          product.compareAtPricePaise != null
            ? product.compareAtPricePaise / 100
            : null,
        imageUrl: product.imageUrl ?? null,
        isPublished: product.isPublished,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
        tags: tagRows.map((t) => t.tag),
        variants,
        sizes:
          primaryVariant?.sizes ??
          categorySizes.map((size) => ({
            size,
            stock: null,
            lowStockThreshold: 5,
          })),
        images: imageRows.map((img) => ({
          id: img.id,
          url: img.url,
          alt: img.alt ?? "",
          position: img.position,
        })),
      };
    }),

  create: adminProcedure
    .input(createProductSchema)
    .mutation(async ({ input }) => {
      if (input.category === "jersey") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "The jersey category is hidden and cannot be used for new products.",
        });
      }

      for (const variant of input.variants) {
        assertSizesValidForCategory(input.category, variant.sizes);
      }

      const [existingSlug] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, input.slug))
        .limit(1);

      if (existingSlug) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A product with this slug already exists.",
        });
      }

      const firstVariant = input.variants[0];
      const careText =
        input.careInstructions.length > 0
          ? input.careInstructions.join("\n")
          : null;
      const pricePaise = rupeesToPaise(input.priceRupees);
      const compareAtPricePaise =
        input.compareAtPriceRupees != null
          ? rupeesToPaise(input.compareAtPriceRupees)
          : null;
      const uniqueTags = Array.from(new Set(input.tags));

      try {
        return await db.transaction(async (tx) => {
          const [created] = await tx
            .insert(products)
            .values({
              slug: input.slug,
              name: input.name,
              category: input.category,
              color: firstVariant.color,
              colorHex: normalizeOptionalText(firstVariant.colorHex),
              description: normalizeOptionalText(input.description),
              careInstructions: careText,
              replacementPolicy: normalizeOptionalText(input.replacementPolicy),
              returnPolicy: normalizeOptionalText(input.returnPolicy),
              sizeGuide: normalizeOptionalText(input.sizeGuide),
              pricePaise,
              compareAtPricePaise,
              imageUrl: null,
              isPublished: input.isPublished,
            })
            .returning({ id: products.id, slug: products.slug });

          for (let pos = 0; pos < input.variants.length; pos++) {
            const v = input.variants[pos];
            const [createdVariant] = await tx
              .insert(productVariants)
              .values({
                productId: created.id,
                color: v.color,
                colorHex: normalizeOptionalText(v.colorHex),
                position: pos,
                isPublished: true,
              })
              .returning({ id: productVariants.id });

            for (const s of v.sizes) {
              if (s.stock === null) continue;
              await tx.insert(productSizes).values({
                productId: created.id,
                variantId: createdVariant.id,
                size: s.size,
                stock: s.stock,
                lowStockThreshold: s.lowStockThreshold,
              });
              if (s.stock !== 0) {
                await tx.insert(stockMovements).values({
                  productId: created.id,
                  size: s.size,
                  change: s.stock,
                  reason: "manual_adjustment",
                  referenceId: `variant:${createdVariant.id}:product-form`.slice(0, 64),
                  createdByUserId: null,
                });
              }
            }
          }

          if (uniqueTags.length > 0) {
            await tx.insert(productTags).values(
              uniqueTags.map((tag) => ({
                productId: created.id,
                tag,
              }))
            );
          }

          const createdFields = [
            "slug",
            "name",
            "category",
            "color",
            "pricePaise",
            "isPublished",
            "variants",
            ...(uniqueTags.length > 0 ? ["tags"] : []),
          ];

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.create",
            targetType: "product",
            targetId: String(created.id),
            details: {
              actor: "env-admin",
              changedFields: createdFields,
            },
          });

          invalidateCatalogCache();
          return { id: created.id, slug: created.slug };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to create product:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to create product.",
        });
      }
    }),

  update: adminProcedure
    .input(updateProductSchema)
    .mutation(async ({ input }) => {
      const [existing] = await db
        .select()
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!existing) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Product not found." });
      }

      if (input.category === "jersey" && existing.category !== "jersey") {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Products cannot be moved into the hidden jersey category.",
        });
      }

      for (const variant of input.variants) {
        assertSizesValidForCategory(input.category, variant.sizes);
      }

      if (input.slug !== existing.slug) {
        const [slugConflict] = await db
          .select({ id: products.id })
          .from(products)
          .where(and(eq(products.slug, input.slug), ne(products.id, input.id)))
          .limit(1);

        if (slugConflict) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Another product already uses this slug.",
          });
        }
      }

      const firstVariant = input.variants[0];
      const nextColor = firstVariant.color;
      const nextColorHex = normalizeOptionalText(firstVariant.colorHex);
      const nextDescription = normalizeOptionalText(input.description);
      const nextCare =
        input.careInstructions.length > 0
          ? input.careInstructions.join("\n")
          : null;
      const nextReplacement = normalizeOptionalText(input.replacementPolicy);
      const nextReturn = normalizeOptionalText(input.returnPolicy);
      const nextSizeGuide = normalizeOptionalText(input.sizeGuide);
      const nextPricePaise = rupeesToPaise(input.priceRupees);
      const nextCompareAtPricePaise =
        input.compareAtPriceRupees != null
          ? rupeesToPaise(input.compareAtPriceRupees)
          : null;
      const uniqueTags = Array.from(new Set(input.tags)).sort();

      try {
        return await db.transaction(async (tx) => {
          const [existingVariants, existingSizes, existingTags] = await Promise.all([
            tx
              .select({
                id: productVariants.id,
                color: productVariants.color,
                colorHex: productVariants.colorHex,
                position: productVariants.position,
                isPublished: productVariants.isPublished,
              })
              .from(productVariants)
              .where(eq(productVariants.productId, input.id))
              .orderBy(asc(productVariants.position), asc(productVariants.id)),
            tx
              .select({
                variantId: productSizes.variantId,
                size: productSizes.size,
                stock: productSizes.stock,
                lowStockThreshold: productSizes.lowStockThreshold,
              })
              .from(productSizes)
              .where(eq(productSizes.productId, input.id)),
            tx
              .select({ tag: productTags.tag })
              .from(productTags)
              .where(eq(productTags.productId, input.id)),
          ]);

          const changedFields: string[] = [];
          if (existing.slug !== input.slug) changedFields.push("slug");
          if (existing.name !== input.name) changedFields.push("name");
          if (existing.category !== input.category) changedFields.push("category");
          if (existing.color !== nextColor) changedFields.push("color");
          if ((existing.colorHex ?? null) !== nextColorHex) changedFields.push("colorHex");
          if ((existing.description ?? null) !== nextDescription)
            changedFields.push("description");
          if ((existing.careInstructions ?? null) !== nextCare)
            changedFields.push("careInstructions");
          if ((existing.replacementPolicy ?? null) !== nextReplacement)
            changedFields.push("replacementPolicy");
          if ((existing.returnPolicy ?? null) !== nextReturn)
            changedFields.push("returnPolicy");
          if ((existing.sizeGuide ?? null) !== nextSizeGuide)
            changedFields.push("sizeGuide");
          if (existing.pricePaise !== nextPricePaise)
            changedFields.push("pricePaise");
          if ((existing.compareAtPricePaise ?? null) !== nextCompareAtPricePaise)
            changedFields.push("compareAtPricePaise");
          if (existing.isPublished !== input.isPublished)
            changedFields.push("isPublished");

          await tx
            .update(products)
            .set({
              slug: input.slug,
              name: input.name,
              category: input.category,
              color: nextColor,
              colorHex: nextColorHex,
              description: nextDescription,
              careInstructions: nextCare,
              replacementPolicy: nextReplacement,
              returnPolicy: nextReturn,
              sizeGuide: nextSizeGuide,
              pricePaise: nextPricePaise,
              compareAtPricePaise: nextCompareAtPricePaise,
              isPublished: input.isPublished,
              updatedAt: new Date(),
            })
            .where(eq(products.id, input.id));

          const existingVariantById = new Map(
            existingVariants.map((v) => [v.id, v])
          );
          const existingVariantByLowerColor = new Map(
            existingVariants.map((v) => [v.color.trim().toLowerCase(), v])
          );
          const existingSizeByVariantAndSize = new Map(
            existingSizes.map((s) => [`${s.variantId}::${s.size}`, s])
          );

          const matchedAssignments: Array<{
            incoming: (typeof input.variants)[number];
            position: number;
            matched: (typeof existingVariants)[number] | null;
          }> = [];
          const retainedVariantIds = new Set<number>();

          for (let pos = 0; pos < input.variants.length; pos++) {
            const incoming = input.variants[pos];
            let matched: (typeof existingVariants)[number] | null = null;
            if (incoming.id && existingVariantById.has(incoming.id)) {
              const candidate = existingVariantById.get(incoming.id)!;
              if (!retainedVariantIds.has(candidate.id)) {
                matched = candidate;
              }
            }
            if (!matched) {
              const byColor = existingVariantByLowerColor.get(
                incoming.color.trim().toLowerCase()
              );
              if (byColor && !retainedVariantIds.has(byColor.id)) {
                matched = byColor;
              }
            }
            if (matched) {
              retainedVariantIds.add(matched.id);
            }
            matchedAssignments.push({ incoming, position: pos, matched });
          }

          let variantsChanged = false;
          let sizesChanged = false;

          // Unpublish removed variants without deleting variant rows or stock history
          for (const prevVariant of existingVariants) {
            if (!retainedVariantIds.has(prevVariant.id) && prevVariant.isPublished) {
              variantsChanged = true;
              await tx
                .update(productVariants)
                .set({ isPublished: false })
                .where(eq(productVariants.id, prevVariant.id));
            }
          }

          // Avoid unique (product_id, color) collisions when renaming existing variants
          const existingColorSet = new Set(existingVariants.map((v) => v.color));
          for (const item of matchedAssignments) {
            if (
              item.matched &&
              item.matched.color !== item.incoming.color &&
              existingColorSet.has(item.incoming.color)
            ) {
              await tx
                .update(productVariants)
                .set({ color: `__tmp_${item.matched.id}_${Date.now()}`.slice(0, 60) })
                .where(eq(productVariants.id, item.matched.id));
            }
          }

          for (const { incoming, position, matched } of matchedAssignments) {
            const incomingColorHex = normalizeOptionalText(incoming.colorHex);
            let variantId: number;

            if (matched) {
              variantId = matched.id;
              if (
                matched.color !== incoming.color ||
                (matched.colorHex ?? null) !== incomingColorHex ||
                matched.position !== position ||
                !matched.isPublished
              ) {
                variantsChanged = true;
                await tx
                  .update(productVariants)
                  .set({
                    color: incoming.color,
                    colorHex: incomingColorHex,
                    position,
                    isPublished: true,
                  })
                  .where(eq(productVariants.id, variantId));
              }
            } else {
              variantsChanged = true;
              const [createdVariant] = await tx
                .insert(productVariants)
                .values({
                  productId: input.id,
                  color: incoming.color,
                  colorHex: incomingColorHex,
                  position,
                  isPublished: true,
                })
                .returning({ id: productVariants.id });
              variantId = createdVariant.id;
            }

            // Update sizes for this variant without ever deleting product_sizes rows
            for (const s of incoming.sizes) {
              const prev = existingSizeByVariantAndSize.get(`${variantId}::${s.size}`);
              if (prev) {
                const targetStock = s.stock === null ? 0 : s.stock;
                const diff = targetStock - prev.stock;
                if (diff !== 0 || s.lowStockThreshold !== prev.lowStockThreshold) {
                  sizesChanged = true;
                  await tx
                    .update(productSizes)
                    .set({
                      stock: targetStock,
                      lowStockThreshold: s.lowStockThreshold,
                    })
                    .where(
                      and(
                        eq(productSizes.variantId, variantId),
                        eq(productSizes.size, s.size)
                      )
                    );
                }
                if (diff !== 0) {
                  await tx.insert(stockMovements).values({
                    productId: input.id,
                    size: s.size,
                    change: diff,
                    reason: "manual_adjustment",
                    referenceId: `variant:${variantId}:product-form`.slice(0, 64),
                    createdByUserId: null,
                  });
                }
              } else if (s.stock !== null) {
                sizesChanged = true;
                await tx.insert(productSizes).values({
                  productId: input.id,
                  variantId,
                  size: s.size,
                  stock: s.stock,
                  lowStockThreshold: s.lowStockThreshold,
                });
                if (s.stock !== 0) {
                  await tx.insert(stockMovements).values({
                    productId: input.id,
                    size: s.size,
                    change: s.stock,
                    reason: "manual_adjustment",
                    referenceId: `variant:${variantId}:product-form`.slice(0, 64),
                    createdByUserId: null,
                  });
                }
              }
            }
          }

          if (variantsChanged) changedFields.push("variants");
          if (sizesChanged) changedFields.push("sizes");

          // Replace tags in the same transaction
          const prevTagList = existingTags.map((t) => t.tag).sort();
          const tagsChanged =
            prevTagList.length !== uniqueTags.length ||
            prevTagList.some((tag, i) => tag !== uniqueTags[i]);

          if (tagsChanged) {
            changedFields.push("tags");
            await tx
              .delete(productTags)
              .where(eq(productTags.productId, input.id));
            if (uniqueTags.length > 0) {
              await tx.insert(productTags).values(
                uniqueTags.map((tag) => ({
                  productId: input.id,
                  tag,
                }))
              );
            }
          }

          await syncMainImageUrl(tx, input.id);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.update",
            targetType: "product",
            targetId: String(input.id),
            details: {
              actor: "env-admin",
              changedFields,
            },
          });

          invalidateCatalogCache();
          return { id: input.id, slug: input.slug };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to update product:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update product.",
        });
      }
    }),

  setPublished: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        isPublished: z.boolean(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(products)
            .set({
              isPublished: input.isPublished,
              updatedAt: new Date(),
            })
            .where(eq(products.id, input.id))
            .returning({ id: products.id, isPublished: products.isPublished });

          if (!updated) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Product not found.",
            });
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.set_published",
            targetType: "product",
            targetId: String(updated.id),
            details: {
              actor: "env-admin",
              changedFields: ["isPublished"],
            },
          });

          invalidateCatalogCache();
          return updated;
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to toggle product published state:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update product status.",
        });
      }
    }),

  uploadImage: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        fileName: z.string().trim().min(1).max(200),
        mimeType: z.enum(ALLOWED_PRODUCT_IMAGE_MIMES),
        base64: z.string().min(1).max(8 * 1024 * 1024),
      })
    )
    .mutation(async ({ input }) => {
      const [product] = await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
        })
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Product not found." });
      }

      const existingImages = await db
        .select({ position: productImages.position })
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(asc(productImages.position));

      if (existingImages.length >= MAX_IMAGES_PER_PRODUCT) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images.`,
        });
      }

      const cleanBase64 = input.base64.includes(",")
        ? input.base64.slice(input.base64.indexOf(",") + 1)
        : input.base64;

      const buffer = Buffer.from(cleanBase64, "base64");
      if (buffer.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Uploaded image is empty.",
        });
      }
      if (buffer.length > MAX_PRODUCT_IMAGE_BYTES) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Image must be 5MB or smaller.",
        });
      }
      if (!verifyMagicBytes(buffer, input.mimeType)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Image file signature does not match the selected format.",
        });
      }

      const uploaded = await uploadProductImage({
        slug: product.slug,
        buffer,
        mimeType: input.mimeType,
      });

      const nextPosition =
        existingImages.length > 0
          ? existingImages[existingImages.length - 1].position + 1
          : 0;

      try {
        return await db.transaction(async (tx) => {
          const [inserted] = await tx
            .insert(productImages)
            .values({
              productId: product.id,
              url: uploaded.url,
              alt: product.name.slice(0, 200),
              position: nextPosition,
            })
            .returning({
              id: productImages.id,
              url: productImages.url,
              alt: productImages.alt,
              position: productImages.position,
            });

          await syncMainImageUrl(tx, product.id);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.image_upload",
            targetType: "product",
            targetId: String(product.id),
            details: {
              actor: "env-admin",
              imageId: inserted.id,
              position: inserted.position,
            },
          });

          invalidateCatalogCache();
          return {
            id: inserted.id,
            url: inserted.url,
            alt: inserted.alt ?? "",
            position: inserted.position,
          };
        });
      } catch (err) {
        await deleteProductImage(uploaded.path);
        if (err instanceof TRPCError) throw err;
        console.error("Failed to save uploaded image record:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to save image record.",
        });
      }
    }),

  setImageAlt: adminProcedure
    .input(
      z.object({
        imageId: z.number().int().positive(),
        alt: z.string().trim().max(200),
      })
    )
    .mutation(async ({ input }) => {
      try {
        return await db.transaction(async (tx) => {
          const [updated] = await tx
            .update(productImages)
            .set({ alt: input.alt || null })
            .where(eq(productImages.id, input.imageId))
            .returning({
              id: productImages.id,
              productId: productImages.productId,
              alt: productImages.alt,
            });

          if (!updated) {
            throw new TRPCError({ code: "NOT_FOUND", message: "Image not found." });
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.image_alt_update",
            targetType: "product",
            targetId: String(updated.productId),
            details: {
              actor: "env-admin",
              imageId: updated.id,
              changedFields: ["alt"],
            },
          });

          invalidateCatalogCache();
          return { id: updated.id, alt: updated.alt ?? "" };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to update image alt text:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update image alt text.",
        });
      }
    }),

  reorderImages: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        imageIds: z.array(z.number().int().positive()).min(1).max(MAX_IMAGES_PER_PRODUCT),
      })
    )
    .mutation(async ({ input }) => {
      const uniqueIds = new Set(input.imageIds);
      if (uniqueIds.size !== input.imageIds.length) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Duplicate image IDs provided.",
        });
      }

      try {
        return await db.transaction(async (tx) => {
          const existing = await tx
            .select({ id: productImages.id })
            .from(productImages)
            .where(eq(productImages.productId, input.productId));

          if (
            existing.length !== input.imageIds.length ||
            existing.some((img) => !uniqueIds.has(img.id))
          ) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Image list does not match the product's images.",
            });
          }

          // First set negative temporary positions to avoid unique index conflicts
          for (let i = 0; i < input.imageIds.length; i += 1) {
            await tx
              .update(productImages)
              .set({ position: -(i + 1) })
              .where(
                and(
                  eq(productImages.id, input.imageIds[i]),
                  eq(productImages.productId, input.productId)
                )
              );
          }

          // Then assign final 0..N-1 positions
          for (let i = 0; i < input.imageIds.length; i += 1) {
            await tx
              .update(productImages)
              .set({ position: i })
              .where(
                and(
                  eq(productImages.id, input.imageIds[i]),
                  eq(productImages.productId, input.productId)
                )
              );
          }

          const mainUrl = await syncMainImageUrl(tx, input.productId);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.images_reorder",
            targetType: "product",
            targetId: String(input.productId),
            details: {
              actor: "env-admin",
              changedFields: ["images"],
            },
          });

          invalidateCatalogCache();
          return { success: true as const, mainImageUrl: mainUrl };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to reorder product images:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to reorder images.",
        });
      }
    }),

  deleteImage: adminProcedure
    .input(z.object({ imageId: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const [image] = await db
        .select({
          id: productImages.id,
          productId: productImages.productId,
          url: productImages.url,
        })
        .from(productImages)
        .where(eq(productImages.id, input.imageId))
        .limit(1);

      if (!image) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Image not found." });
      }

      const storagePath = extractPath(image.url);
      if (storagePath) {
        await deleteProductImage(storagePath);
      }

      try {
        return await db.transaction(async (tx) => {
          await tx.delete(productImages).where(eq(productImages.id, image.id));

          const remaining = await tx
            .select({ id: productImages.id })
            .from(productImages)
            .where(eq(productImages.productId, image.productId))
            .orderBy(asc(productImages.position));

          for (let i = 0; i < remaining.length; i += 1) {
            await tx
              .update(productImages)
              .set({ position: -(i + 1) })
              .where(eq(productImages.id, remaining[i].id));
          }
          for (let i = 0; i < remaining.length; i += 1) {
            await tx
              .update(productImages)
              .set({ position: i })
              .where(eq(productImages.id, remaining[i].id));
          }

          const mainUrl = await syncMainImageUrl(tx, image.productId);

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.image_delete",
            targetType: "product",
            targetId: String(image.productId),
            details: {
              actor: "env-admin",
              imageId: image.id,
            },
          });

          invalidateCatalogCache();
          return { success: true as const, mainImageUrl: mainUrl };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to delete product image:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to delete image.",
        });
      }
    }),

  delete: adminProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        confirmSlug: z.string().trim().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const [product] = await db
        .select({
          id: products.id,
          slug: products.slug,
          imageUrl: products.imageUrl,
        })
        .from(products)
        .where(eq(products.id, input.id))
        .limit(1);

      if (!product) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Product not found." });
      }

      if (input.confirmSlug !== product.slug) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Confirmation slug does not match this product.",
        });
      }

      const imgs = await db
        .select({ url: productImages.url })
        .from(productImages)
        .where(eq(productImages.productId, product.id));

      const paths = new Set<string>();
      for (const img of imgs) {
        const p = extractPath(img.url);
        if (p) paths.add(p);
      }
      if (product.imageUrl) {
        const p = extractPath(product.imageUrl);
        if (p) paths.add(p);
      }

      for (const storagePath of paths) {
        await deleteProductImage(storagePath);
      }

      try {
        return await db.transaction(async (tx) => {
          await tx.delete(products).where(eq(products.id, product.id));

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "product.delete",
            targetType: "product",
            targetId: String(product.id),
            details: {
              actor: "env-admin",
              slug: product.slug,
            },
          });

          invalidateCatalogCache();
          return { success: true as const, slug: product.slug };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to delete product:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to delete product.",
        });
      }
    }),

  inventory: adminProcedure
    .input(
      z
        .object({
          category: z.enum(CATEGORY_VALUES).optional(),
          stock: z.enum(["all", "low", "out"]).default("all"),
          search: z.string().trim().max(120).optional(),
          limit: z.number().int().min(1).max(50).default(50),
          cursor: z.number().int().positive().optional(),
        })
        .default({ stock: "all", limit: 50 })
    )
    .query(async ({ input }) => getInventoryList(input)),

  adjustStock: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive(),
        size: z.enum(SIZE_VALUES),
        newStock: z
          .number()
          .int("Stock must be a whole number")
          .min(0, "Stock cannot be negative")
          .max(100_000, "Stock cannot exceed 100,000"),
        reason: z.enum(["restock", "manual_adjustment", "return"]),
        note: z
          .string()
          .trim()
          .min(3, "Note must be at least 3 characters")
          .max(200, "Note cannot exceed 200 characters"),
      })
    )
    .mutation(async ({ input }) => runAdjustStock(input)),

  stockHistory: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        limit: z.number().int().min(1).max(50).default(20),
      })
    )
    .query(async ({ input }) => getStockHistory(input)),
});

export async function getInventoryList(input: {
  category?: (typeof CATEGORY_VALUES)[number];
  stock: "all" | "low" | "out";
  search?: string;
  limit: number;
  cursor?: number;
}) {
  const conditions: SQL[] = [];

  if (input.search) {
    const pattern = `%${escapeLike(input.search)}%`;
    const match = or(ilike(products.name, pattern), ilike(products.slug, pattern));
    if (match) conditions.push(match);
  }
  if (input.category) {
    conditions.push(eq(products.category, input.category));
  }
  if (input.stock === "out") {
    conditions.push(
      sql`COALESCE((SELECT SUM(ps.stock) FROM product_sizes ps WHERE ps.product_id = ${products.id} AND ${VALID_CATEGORY_SIZE_SQL}), 0) = 0`
    );
  } else if (input.stock === "low") {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM product_sizes ps WHERE ps.product_id = ${products.id} AND ${VALID_CATEGORY_SIZE_SQL} AND ps.stock > 0 AND ps.stock <= ps.low_stock_threshold)`
    );
  }
  if (input.cursor) {
    conditions.push(lt(products.id, input.cursor));
  }

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      category: products.category,
      color: products.color,
      isPublished: products.isPublished,
      imageUrl: products.imageUrl,
    })
    .from(products)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(products.id))
    .limit(input.limit + 1);

  const hasMore = rows.length > input.limit;
  const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
  const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

  if (pageRows.length === 0) {
    return { items: [], nextCursor: null };
  }

  const ids = pageRows.map((p) => p.id);
  const [variantRows, sizeRows, mainImageRows] = await Promise.all([
    db
      .select({
        id: productVariants.id,
        productId: productVariants.productId,
        color: productVariants.color,
        colorHex: productVariants.colorHex,
        position: productVariants.position,
      })
      .from(productVariants)
      .where(
        and(
          inArray(productVariants.productId, ids),
          eq(productVariants.isPublished, true)
        )
      )
      .orderBy(asc(productVariants.position), asc(productVariants.id)),
    db
      .select({
        productId: productSizes.productId,
        variantId: productSizes.variantId,
        size: productSizes.size,
        stock: productSizes.stock,
        lowStockThreshold: productSizes.lowStockThreshold,
      })
      .from(productSizes)
      .where(inArray(productSizes.productId, ids)),
    db
      .select({
        productId: productImages.productId,
        url: productImages.url,
      })
      .from(productImages)
      .where(
        and(inArray(productImages.productId, ids), eq(productImages.position, 0))
      ),
  ]);

  const sizesByVariant = new Map<
    number,
    Array<{ size: (typeof SIZE_VALUES)[number]; stock: number; lowStockThreshold: number }>
  >();

  for (const s of sizeRows) {
    const list = sizesByVariant.get(s.variantId) ?? [];
    list.push({
      size: s.size,
      stock: s.stock,
      lowStockThreshold: s.lowStockThreshold,
    });
    sizesByVariant.set(s.variantId, list);
  }

  const variantsByProduct = new Map<
    number,
    Array<{
      id: number;
      color: string;
      colorHex: string | null;
      position: number;
    }>
  >();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push(v);
    variantsByProduct.set(v.productId, list);
  }

  const mainImageByProduct = new Map(mainImageRows.map((i) => [i.productId, i.url]));

  return {
    items: pageRows.map((row) => {
      const allowedSizes = sizesForCategory(row.category) as readonly string[];
      const productVariantList = (variantsByProduct.get(row.id) ?? []).map((v) => {
        const vSizes = (sizesByVariant.get(v.id) ?? [])
          .filter((s) => allowedSizes.includes(s.size))
          .sort((a, b) => allowedSizes.indexOf(a.size) - allowedSizes.indexOf(b.size));
        const vTotalStock = vSizes.reduce((sum, s) => sum + s.stock, 0);
        const vHasLowStock = vSizes.some(
          (s) => s.stock > 0 && s.stock <= s.lowStockThreshold
        );
        return {
          id: v.id,
          color: v.color,
          colorHex: v.colorHex,
          totalStock: vTotalStock,
          hasLowStock: vHasLowStock,
          sizes: vSizes,
        };
      });
      const totalStock = productVariantList.reduce((sum, v) => sum + v.totalStock, 0);
      const hasLowStock = productVariantList.some((v) => v.hasLowStock);
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        category: row.category,
        color: productVariantList[0]?.color ?? row.color,
        isPublished: row.isPublished,
        imageUrl: mainImageByProduct.get(row.id) ?? row.imageUrl ?? null,
        totalStock,
        hasLowStock,
        variants: productVariantList,
        sizes: productVariantList[0]?.sizes ?? [],
      };
    }),
    nextCursor,
  };
}

export async function runAdjustStock(input: {
  productId: number;
  variantId: number;
  size: (typeof SIZE_VALUES)[number];
  newStock: number;
  reason: "restock" | "manual_adjustment" | "return";
  note: string;
}) {
  if (input.newStock < 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Stock cannot be negative.",
    });
  }

  try {
    return await db.transaction(async (tx) => {
      const [product] = await tx
        .select({
          id: products.id,
          category: products.category,
        })
        .from(products)
        .where(eq(products.id, input.productId))
        .limit(1);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found.",
        });
      }

      const [variant] = await tx
        .select({
          id: productVariants.id,
          isPublished: productVariants.isPublished,
        })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, input.variantId),
            eq(productVariants.productId, input.productId)
          )
        )
        .limit(1);

      if (!variant) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Colour variant not found for this product.",
        });
      }

      if (!isSizeValidForCategory(product.category, input.size)) {
        const isRetiredTopSize =
          isTopCategory(product.category) && input.size === "XS";
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: isRetiredTopSize
            ? "Size not offered for this product"
            : "Size not valid for this category",
        });
      }

      const [existing] = await tx
        .select({
          productId: productSizes.productId,
          variantId: productSizes.variantId,
          size: productSizes.size,
          stock: productSizes.stock,
          lowStockThreshold: productSizes.lowStockThreshold,
        })
        .from(productSizes)
        .where(
          and(
            eq(productSizes.variantId, input.variantId),
            eq(productSizes.size, input.size)
          )
        )
        .limit(1);

      if (!existing) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Size not offered for this colour",
        });
      }

      const change = input.newStock - existing.stock;
      if (change === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "New stock must be different from current stock.",
        });
      }

      await tx
        .update(productSizes)
        .set({ stock: input.newStock })
        .where(
          and(
            eq(productSizes.variantId, input.variantId),
            eq(productSizes.size, input.size)
          )
        );

      await tx.insert(stockMovements).values({
        productId: input.productId,
        size: input.size,
        change,
        reason: input.reason,
        referenceId: `variant:${input.variantId}:${input.note}`.slice(0, 64),
        createdByUserId: null,
      });

      await tx.insert(adminAuditLog).values({
        actorUserId: null,
        action: "inventory.adjust_stock",
        targetType: "product",
        targetId: String(input.productId),
        details: {
          actor: "env-admin",
          changedFields: ["stock"],
        },
      });

      invalidateCatalogCache();
      return {
        productId: input.productId,
        variantId: input.variantId,
        size: input.size,
        stock: input.newStock,
        change,
      };
    });
  } catch (err) {
    if (err instanceof TRPCError) throw err;
    console.error("Failed to adjust stock:", err);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Unable to adjust stock.",
    });
  }
}

export async function getStockHistory(input: {
  productId: number;
  limit: number;
}) {
  const [product] = await db
    .select({ category: products.category })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);

  const conditions: SQL[] = [eq(stockMovements.productId, input.productId)];
  if (product && isTopCategory(product.category)) {
    conditions.push(inArray(stockMovements.size, [...TOP_SIZES]));
  }

  const rows = await db
    .select({
      id: stockMovements.id,
      size: stockMovements.size,
      change: stockMovements.change,
      reason: stockMovements.reason,
      referenceId: stockMovements.referenceId,
      createdAt: stockMovements.createdAt,
    })
    .from(stockMovements)
    .where(and(...conditions))
    .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
    .limit(input.limit);

  return rows;
}
