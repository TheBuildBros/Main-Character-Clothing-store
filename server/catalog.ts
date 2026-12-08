import { TRPCError } from "@trpc/server";
import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import {
  heroCarouselImages,
  productImages,
  products,
  productSizes,
  productTags,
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

const CATEGORY_VALUES = [
  "jeans",
  "other-bottoms",
  "shirt",
  "t-shirt",
  "jersey",
  "jacket",
  "shacket",
  "accessories",
  "knitwear",
] as const satisfies readonly Product["category"][];

const TAG_VALUES = [
  "new-drop",
  "flash-sale",
  "limited-edition",
  "bestseller",
] as const satisfies readonly ProductTag["tag"][];

const SIZE_ORDER: readonly ProductSize["size"][] = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "ONE",
];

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

function computeStockStatus(stock: number, lowStockThreshold: number): StockStatus {
  if (stock <= 0) return "sold_out";
  if (stock <= lowStockThreshold) return "low_stock";
  return "in_stock";
}

function sortSizeRows<T extends { size: ProductSize["size"] }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)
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
        category: Product["category"];
        imageUrl: string | null;
        tags: ProductTag["tag"][];
        images: PublicProductImage[];
        sizes: PublicSizeAvailability[];
      }>(input.slug);
      if (cachedProduct) {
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
        .where(and(eq(products.slug, input.slug), eq(products.isPublished, true)))
        .limit(1);

      if (!product) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Product not found",
        });
      }

      const [sizeRows, tagRows, imageRows] = await Promise.all([
        db
          .select({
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

      const sizes: PublicSizeAvailability[] = sortSizeRows(
        sizeRows.filter((row) => row.size !== "XS")
      ).map((row) => ({
        size: row.size,
        stock: row.stock,
        status: computeStockStatus(row.stock, row.lowStockThreshold),
      }));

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
        color: product.color,
        colorHex: product.colorHex,
        category: product.category,
        imageUrl: product.imageUrl,
        tags: tagRows.map((row) => row.tag),
        images,
        sizes,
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
        category: Product["category"];
        color: string;
        colorHex: string | null;
        pricePaise: number;
        compareAtPricePaise: number | null;
        imageUrl: string | null;
        tags: ProductTag["tag"][];
        images: PublicProductImage[];
        sizes: PublicSizeAvailability[];
      };
      const cachedList = getCachedCatalogList<ListProductRow>(cacheKey);
      if (cachedList) {
        return cachedList;
      }

      const conditions = [eq(products.isPublished, true)];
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

      if (productRows.length === 0) {
        return [];
      }

      const productIds = productRows.map((row) => row.id);

      const [allSizeRows, allTagRows, allImageRows] = await Promise.all([
        db
          .select({
            productId: productSizes.productId,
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

      const sizesByProduct = new Map<number, PublicSizeAvailability[]>();
      const rawSizesByProduct = new Map<
        number,
        Array<{ size: ProductSize["size"]; stock: number; lowStockThreshold: number }>
      >();
      for (const row of allSizeRows) {
        if (row.size === "XS") continue;
        const list = rawSizesByProduct.get(row.productId) ?? [];
        list.push(row);
        rawSizesByProduct.set(row.productId, list);
      }
      for (const [productId, list] of rawSizesByProduct) {
        sizesByProduct.set(
          productId,
          sortSizeRows(list).map((row) => ({
            size: row.size,
            stock: row.stock,
            status: computeStockStatus(row.stock, row.lowStockThreshold),
          }))
        );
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

      const result = productRows.map((product) => ({
        slug: product.slug,
        name: product.name,
        category: product.category,
        color: product.color,
        colorHex: product.colorHex,
        pricePaise: product.pricePaise,
        compareAtPricePaise: product.compareAtPricePaise,
        imageUrl: product.imageUrl,
        tags: tagsByProduct.get(product.id) ?? [],
        images: (imagesByProduct.get(product.id) ?? []).map((img) => ({
          url: img.url,
          alt: img.alt ?? product.name,
          position: img.position,
        })),
        sizes: sizesByProduct.get(product.id) ?? [],
      }));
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
