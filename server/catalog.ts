import { TRPCError } from "@trpc/server";
import { and, asc, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import {
  heroCarouselImages,
  productImages,
  products,
  productSizes,
  productTags,
  productVariants,
  type Product,
  type ProductSize,
  type ProductTag,
} from "../drizzle/schema";
import { publicProcedure, router } from "./_core/trpc";
import { db } from "./db";
import {
  getCachedCatalogList,
  getCachedCatalogProduct,
  setCachedCatalogList,
  setCachedCatalogProduct,
} from "./catalog-cache";
import {
  getCachedHeroCarousel,
  setCachedHeroCarousel,
} from "./hero-carousel-cache";
import { sizesForCategory } from "../shared/product-config";

const HIDDEN_CATEGORY: Product["category"] = "jersey";

const CATEGORY_VALUES = [
  "jeans",
  "other-bottoms",
  "shirt",
  "t-shirt",
  "jacket",
  "shacket",
  "accessories",
  "knitwear",
] as const satisfies readonly Product["category"][];

export type PublicCatalogCategory = (typeof CATEGORY_VALUES)[number];

function isPublicCatalogCategory(
  category: Product["category"]
): category is PublicCatalogCategory {
  return category !== HIDDEN_CATEGORY;
}

const TAG_VALUES = [
  "new-drop",
  "flash-sale",
  "limited-edition",
  "bestseller",
] as const satisfies readonly ProductTag["tag"][];

export type StockStatus = "in_stock" | "low_stock" | "sold_out";

export type PublicSizeAvailability = {
  size: ProductSize["size"];
  stock: number;
  status: StockStatus;
};

export type PublicProductImage = {
  url: string;
  alt: string;
  position: number;
};

export type PublicProductVariant = {
  id: number;
  color: string;
  colorHex: string | null;
  sizes: PublicSizeAvailability[];
};

export type PublicCatalogListVariant = PublicProductVariant & {
  anyInStock: boolean;
};

function computeStockStatus(stock: number, lowStockThreshold: number): StockStatus {
  if (stock <= 0) return "sold_out";
  if (stock <= lowStockThreshold) return "low_stock";
  return "in_stock";
}

function filterAndSortSizeRows<T extends { size: ProductSize["size"] }>(
  category: Product["category"],
  rows: T[]
): T[] {
  const allowed = sizesForCategory(category) as readonly string[];
  return rows
    .filter((row) => allowed.includes(row.size))
    .sort((a, b) => allowed.indexOf(a.size) - allowed.indexOf(b.size));
}

function buildAggregatedSizes(
  category: Product["category"],
  variants: PublicProductVariant[]
): PublicSizeAvailability[] {
  const allowed = sizesForCategory(category) as readonly string[];
  const bySize = new Map<ProductSize["size"], PublicSizeAvailability>();
  for (const variant of variants) {
    for (const row of variant.sizes) {
      const existing = bySize.get(row.size);
      if (!existing || row.stock > existing.stock) {
        bySize.set(row.size, row);
      }
    }
  }
  return Array.from(bySize.values()).sort(
    (a, b) => allowed.indexOf(a.size) - allowed.indexOf(b.size)
  );
}

function parseCareInstructions(raw: string | null): string[] | null {
  if (!raw) return null;
  const lines = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return lines.length > 0 ? lines : null;
}

export const catalogRouter = router({
  getProduct: publicProcedure
    .input(
      z.object({
        slug: z.string().trim().min(1),
      })
    )
    .query(async ({ input }) => {
      const cachedProduct = getCachedCatalogProduct<{
        slug: string;
        name: string;
        description: string | null;
        careInstructions: string[] | null;
        replacementPolicy: string | null;
        returnPolicy: string | null;
        sizeGuide: string | null;
        pricePaise: number;
        compareAtPricePaise: number | null;
        color: string;
        colorHex: string | null;
        category: PublicCatalogCategory;
        imageUrl: string | null;
        tags: ProductTag["tag"][];
        images: PublicProductImage[];
        sizes: PublicSizeAvailability[];
        variants: PublicProductVariant[];
      }>(input.slug);
      if (cachedProduct) {
        if (!isPublicCatalogCategory(cachedProduct.category)) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Product not found",
          });
        }
        return cachedProduct;
      }

      const [product] = await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          description: products.description,
          careInstructions: products.careInstructions,
          replacementPolicy: products.replacementPolicy,
          returnPolicy: products.returnPolicy,
          sizeGuide: products.sizeGuide,
          pricePaise: products.pricePaise,
          compareAtPricePaise: products.compareAtPricePaise,
          color: products.color,
          colorHex: products.colorHex,
          category: products.category,
          imageUrl: products.imageUrl,
        })
        .from(products)
        .where(
          and(
            eq(products.slug, input.slug),
            eq(products.isPublished, true),
            ne(products.category, HIDDEN_CATEGORY)
          )
        )
        .limit(1);

      if (!product || !isPublicCatalogCategory(product.category)) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found",
        });
      }

      const [variantRows, sizeRows, tagRows, imageRows] = await Promise.all([
        db
          .select({
            id: productVariants.id,
            color: productVariants.color,
            colorHex: productVariants.colorHex,
            position: productVariants.position,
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
            url: productImages.url,
            alt: productImages.alt,
            position: productImages.position,
          })
          .from(productImages)
          .where(eq(productImages.productId, product.id))
          .orderBy(asc(productImages.position)),
      ]);

      const images: PublicProductImage[] = imageRows.map((img) => ({
        url: img.url,
        alt: img.alt ?? product.name,
        position: img.position,
      }));

      const rawSizesByVariant = new Map<
        number,
        Array<{ size: ProductSize["size"]; stock: number; lowStockThreshold: number }>
      >();
      for (const row of sizeRows) {
        const list = rawSizesByVariant.get(row.variantId) ?? [];
        list.push(row);
        rawSizesByVariant.set(row.variantId, list);
      }

      const variants: PublicProductVariant[] = variantRows.map((variant) => ({
        id: variant.id,
        color: variant.color,
        colorHex: variant.colorHex,
        sizes: filterAndSortSizeRows(
          product.category,
          rawSizesByVariant.get(variant.id) ?? []
        ).map((row) => ({
          size: row.size,
          stock: row.stock,
          status: computeStockStatus(row.stock, row.lowStockThreshold),
        })),
      }));

      const primaryVariant = variants[0];
      const sizes = buildAggregatedSizes(product.category, variants);

      const result = {
        slug: product.slug,
        name: product.name,
        description: product.description,
        careInstructions: parseCareInstructions(product.careInstructions),
        replacementPolicy: product.replacementPolicy,
        returnPolicy: product.returnPolicy,
        sizeGuide: product.sizeGuide,
        pricePaise: product.pricePaise,
        compareAtPricePaise: product.compareAtPricePaise,
        color: primaryVariant?.color ?? product.color,
        colorHex: primaryVariant?.colorHex ?? product.colorHex,
        category: product.category,
        imageUrl: product.imageUrl,
        tags: tagRows.map((row) => row.tag),
        images,
        sizes,
        variants,
      };
      setCachedCatalogProduct(input.slug, result);
      return result;
    }),

  listProducts: publicProcedure
    .input(
      z
        .object({
          category: z.enum(CATEGORY_VALUES).optional(),
          tag: z.enum(TAG_VALUES).optional(),
          limit: z.number().int().min(1).max(100).default(48),
        })
        .optional()
    )
    .query(async ({ input }) => {
      const category = input?.category;
      const tag = input?.tag;
      const limit = input?.limit ?? 48;
      const cacheKey = `${category ?? ""}|${tag ?? ""}|${limit}`;
      type ListProductRow = {
        slug: string;
        name: string;
        category: PublicCatalogCategory;
        color: string;
        colorHex: string | null;
        pricePaise: number;
        compareAtPricePaise: number | null;
        imageUrl: string | null;
        tags: ProductTag["tag"][];
        images: PublicProductImage[];
        sizes: PublicSizeAvailability[];
        variants: PublicCatalogListVariant[];
      };
      const cachedList = getCachedCatalogList<ListProductRow>(cacheKey);
      if (cachedList) {
        return cachedList.filter((item) => isPublicCatalogCategory(item.category));
      }

      const conditions = [
        eq(products.isPublished, true),
        ne(products.category, HIDDEN_CATEGORY),
      ];
      if (category) {
        conditions.push(eq(products.category, category));
      }

      if (tag) {
        const taggedRows = await db
          .select({ productId: productTags.productId })
          .from(productTags)
          .where(eq(productTags.tag, tag));
        const taggedIds = taggedRows.map((row) => row.productId);
        if (taggedIds.length === 0) {
          return [];
        }
        conditions.push(inArray(products.id, taggedIds));
      }

      const productRows = await db
        .select({
          id: products.id,
          slug: products.slug,
          name: products.name,
          category: products.category,
          color: products.color,
          colorHex: products.colorHex,
          pricePaise: products.pricePaise,
          compareAtPricePaise: products.compareAtPricePaise,
          imageUrl: products.imageUrl,
        })
        .from(products)
        .where(and(...conditions))
        .orderBy(asc(products.id))
        .limit(limit);

      const visibleProductRows = productRows.filter(
        (product): product is (typeof productRows)[number] & { category: PublicCatalogCategory } =>
          isPublicCatalogCategory(product.category)
      );

      if (visibleProductRows.length === 0) {
        return [];
      }

      const productIds = visibleProductRows.map((row) => row.id);

      const [allVariantRows, allSizeRows, allTagRows, allImageRows] =
        await Promise.all([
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
                inArray(productVariants.productId, productIds),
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
            .where(inArray(productSizes.productId, productIds)),
          db
            .select({
              productId: productTags.productId,
              tag: productTags.tag,
            })
            .from(productTags)
            .where(inArray(productTags.productId, productIds)),
          db
            .select({
              productId: productImages.productId,
              url: productImages.url,
              alt: productImages.alt,
              position: productImages.position,
            })
            .from(productImages)
            .where(inArray(productImages.productId, productIds))
            .orderBy(asc(productImages.position)),
        ]);

      const rawSizesByVariant = new Map<
        number,
        Array<{ size: ProductSize["size"]; stock: number; lowStockThreshold: number }>
      >();
      for (const row of allSizeRows) {
        const list = rawSizesByVariant.get(row.variantId) ?? [];
        list.push(row);
        rawSizesByVariant.set(row.variantId, list);
      }

      const categoryByProduct = new Map<number, Product["category"]>(
        visibleProductRows.map((row) => [row.id, row.category])
      );
      const variantsByProduct = new Map<number, PublicCatalogListVariant[]>();
      for (const variant of allVariantRows) {
        const productCategory = categoryByProduct.get(variant.productId);
        if (!productCategory) continue;
        const sizes = filterAndSortSizeRows(
          productCategory,
          rawSizesByVariant.get(variant.id) ?? []
        ).map((row) => ({
          size: row.size,
          stock: row.stock,
          status: computeStockStatus(row.stock, row.lowStockThreshold),
        }));
        const list = variantsByProduct.get(variant.productId) ?? [];
        list.push({
          id: variant.id,
          color: variant.color,
          colorHex: variant.colorHex,
          sizes,
          anyInStock: sizes.some((row) => row.status !== "sold_out"),
        });
        variantsByProduct.set(variant.productId, list);
      }

      const tagsByProduct = new Map<number, ProductTag["tag"][]>();
      for (const row of allTagRows) {
        const list = tagsByProduct.get(row.productId) ?? [];
        list.push(row.tag);
        tagsByProduct.set(row.productId, list);
      }

      const imagesByProduct = new Map<
        number,
        Array<{ url: string; alt: string | null; position: number }>
      >();
      for (const row of allImageRows) {
        const list = imagesByProduct.get(row.productId) ?? [];
        list.push(row);
        imagesByProduct.set(row.productId, list);
      }

      const result = visibleProductRows.map((product) => {
        const variants = variantsByProduct.get(product.id) ?? [];
        const primaryVariant = variants[0];
        return {
          slug: product.slug,
          name: product.name,
          category: product.category,
          color: primaryVariant?.color ?? product.color,
          colorHex: primaryVariant?.colorHex ?? product.colorHex,
          pricePaise: product.pricePaise,
          compareAtPricePaise: product.compareAtPricePaise,
          imageUrl: product.imageUrl,
          tags: tagsByProduct.get(product.id) ?? [],
          images: (imagesByProduct.get(product.id) ?? []).map((img) => ({
            url: img.url,
            alt: img.alt ?? product.name,
            position: img.position,
          })),
          sizes: buildAggregatedSizes(product.category, variants),
          variants,
        };
      });
      setCachedCatalogList(cacheKey, result);
      return result;
    }),

  listHeroCarousel: publicProcedure.query(async () => {
    const cached = getCachedHeroCarousel();
    if (cached) {
      return cached;
    }

    const rows = await db
      .select({
        id: heroCarouselImages.id,
        url: heroCarouselImages.url,
        alt: heroCarouselImages.alt,
        position: heroCarouselImages.position,
      })
      .from(heroCarouselImages)
      .where(eq(heroCarouselImages.isActive, true))
      .orderBy(asc(heroCarouselImages.position), asc(heroCarouselImages.id));

    setCachedHeroCarousel(rows);
    return rows;
  }),
});
