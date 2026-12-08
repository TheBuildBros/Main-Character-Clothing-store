import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../server/db";
import {
  categories,
  productImages,
  products,
  productSizes,
  productTags,
  type Product,
  type ProductSize,
  type ProductTag,
} from "../drizzle/schema";
import { devProducts } from "../client/src/store/devProducts";

type CategorySlug = Product["category"];
type SizeCode = ProductSize["size"];
type TagSlug = ProductTag["tag"];

const CATEGORY_ROWS: Array<{ slug: CategorySlug; label: string; sortOrder: number }> = [
  { slug: "jeans", label: "Denim", sortOrder: 1 },
  { slug: "other-bottoms", label: "Trousers", sortOrder: 2 },
  { slug: "shirt", label: "Shirts", sortOrder: 3 },
  { slug: "t-shirt", label: "T-Shirts", sortOrder: 4 },
  { slug: "jersey", label: "Jerseys", sortOrder: 5 },
  { slug: "jacket", label: "Outerwear", sortOrder: 6 },
  { slug: "shacket", label: "Shackets", sortOrder: 9 },
  { slug: "knitwear", label: "Hoodies", sortOrder: 7 },
  { slug: "accessories", label: "Accessories", sortOrder: 8 },
];

const SIZE_ORDER: SizeCode[] = ["S", "M", "L", "XL", "XXL", "ONE"];

function toSlug(id: string, name: string): string {
  if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    return id;
  }
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapCategory(category: string, name: string): CategorySlug {
  switch (category.trim()) {
    case "Denim":
      return "jeans";
    case "Trousers":
      return "other-bottoms";
    case "Bottoms":
      return /denim|jean/i.test(name) ? "jeans" : "other-bottoms";
    case "Shirts":
      return "shirt";
    case "T-shirts":
      return "t-shirt";
    case "Jerseys":
      return "jersey";
    case "Outerwear":
      return "jacket";
    case "Shacket":
    case "Shackets":
      return "shacket";
    case "Accessories":
      return "accessories";
    case "Hoodie":
    case "Hoodies":
    case "Knitwear":
      return "knitwear";
    default:
      throw new Error(`Unmapped category "${category}" for product "${name}"`);
  }
}

function mapTag(tag?: string): TagSlug | null {
  if (!tag) return null;
  switch (tag.trim().toLowerCase()) {
    case "new arrival":
    case "new drop":
    case "new-drop":
      return "new-drop";
    case "flash sale":
    case "flash-sale":
      return "flash-sale";
    case "limited":
    case "limited edition":
    case "limited-edition":
      return "limited-edition";
    case "bestseller":
      return "bestseller";
    default:
      throw new Error(`Unmapped tag "${tag}"`);
  }
}

function mapSizes(rawSizes: string[]): SizeCode[] {
  const isOneSizeOnly =
    rawSizes.length > 0 &&
    rawSizes.every((s) => s.trim().toLowerCase() === "one size");

  if (isOneSizeOnly) {
    return ["ONE"];
  }

  const mapped = new Set<SizeCode>();
  for (const raw of rawSizes) {
    const normalized = raw.trim().toUpperCase();
    if (normalized === "XS") {
      continue;
    } else if (normalized === "ONE SIZE") {
      mapped.add("ONE");
    } else if (
      normalized === "S" ||
      normalized === "M" ||
      normalized === "L" ||
      normalized === "XL" ||
      normalized === "XXL" ||
      normalized === "ONE"
    ) {
      mapped.add(normalized);
    } else {
      throw new Error(`Unmapped size "${raw}"`);
    }
  }

  return SIZE_ORDER.filter((size) => mapped.has(size));
}

async function main() {
  await db
    .insert(categories)
    .values(CATEGORY_ROWS)
    .onConflictDoNothing({ target: categories.slug });

  let seededProducts = 0;
  let seededSizes = 0;
  let seededTags = 0;
  let seededImages = 0;

  for (const item of devProducts) {
    const slug = toSlug(item.id, item.name);
    const category = mapCategory(item.category, item.name);
    const pricePaise = Math.round(item.price * 100);
    const compareAtPricePaise =
      item.compareAtPrice != null ? Math.round(item.compareAtPrice * 100) : null;
    const careInstructions =
      item.careInstructions && item.careInstructions.length > 0
        ? item.careInstructions.join("\n")
        : null;

    const [insertedProduct] = await db
      .insert(products)
      .values({
        slug,
        name: item.name,
        category,
        color: item.color,
        colorHex: item.colorHex ?? null,
        description: item.description ?? null,
        careInstructions,
        replacementPolicy: item.replacementPolicy ?? null,
        returnPolicy: item.returnPolicy ?? null,
        sizeGuide: null,
        pricePaise,
        compareAtPricePaise,
        imageUrl: item.image ?? null,
        isPublished: false,
      })
      .onConflictDoNothing({ target: products.slug })
      .returning({ id: products.id });

    let productId: number;
    if (insertedProduct) {
      productId = insertedProduct.id;
      seededProducts += 1;
    } else {
      const [existing] = await db
        .select({ id: products.id })
        .from(products)
        .where(eq(products.slug, slug))
        .limit(1);
      if (!existing) {
        throw new Error(`Could not resolve existing product for slug "${slug}"`);
      }
      productId = existing.id;
    }

    const sizesToInsert = mapSizes(item.sizes).map((size) => ({
      productId,
      size,
      stock: 0,
      lowStockThreshold: 5,
    }));

    if (sizesToInsert.length > 0) {
      const insertedSizeRows = await db
        .insert(productSizes)
        .values(sizesToInsert)
        .onConflictDoNothing({
          target: [productSizes.productId, productSizes.size],
        })
        .returning({ size: productSizes.size });
      seededSizes += insertedSizeRows.length;
    }

    const mappedTag = mapTag(item.tag);
    if (mappedTag) {
      const insertedTagRows = await db
        .insert(productTags)
        .values({ productId, tag: mappedTag })
        .onConflictDoNothing({
          target: [productTags.productId, productTags.tag],
        })
        .returning({ tag: productTags.tag });
      seededTags += insertedTagRows.length;
    }

    if (item.image) {
      const insertedImageRows = await db
        .insert(productImages)
        .values({
          productId,
          url: item.image,
          alt: item.name,
          position: 0,
        })
        .onConflictDoNothing({
          target: [productImages.productId, productImages.position],
        })
        .returning({ id: productImages.id });
      seededImages += insertedImageRows.length;
    }
  }

  console.log(
    `Seeded ${seededProducts} products, ${seededSizes} sizes, ${seededTags} tags, ${seededImages} images`
  );
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("Failed to seed products:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
