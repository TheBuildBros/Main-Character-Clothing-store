import "dotenv/config";
import { and, inArray } from "drizzle-orm";
import { db } from "../server/db";
import { products, productSizes } from "../drizzle/schema";
import { BOTTOM_CATEGORIES, BOTTOM_SIZES } from "../shared/product-config";

const args = new Set(process.argv.slice(2));
const shouldApply = args.has("--apply") && !args.has("--dry-run");

async function main() {
  const bottomProducts = await db
    .select({
      id: products.id,
      category: products.category,
    })
    .from(products)
    .where(inArray(products.category, [...BOTTOM_CATEGORIES]));

  const productsByCategory = {
    jeans: 0,
    "other-bottoms": 0,
  };
  for (const product of bottomProducts) {
    if (product.category === "jeans" || product.category === "other-bottoms") {
      productsByCategory[product.category] += 1;
    }
  }

  if (bottomProducts.length === 0) {
    console.log(
      JSON.stringify({
        mode: shouldApply ? "apply" : "dry-run",
        productsChecked: 0,
        productsByCategory,
        ...(shouldApply ? { rowsInserted: 0 } : { rowsWouldInsert: 0 }),
      })
    );
    return;
  }

  const productIds = bottomProducts.map((product) => product.id);
  const existingBottomRows = await db
    .select({
      productId: productSizes.productId,
      size: productSizes.size,
    })
    .from(productSizes)
    .where(
      and(
        inArray(productSizes.productId, productIds),
        inArray(productSizes.size, [...BOTTOM_SIZES])
      )
    );

  const existingKeys = new Set(
    existingBottomRows.map((row) => `${row.productId}:${row.size}`)
  );

  const missingRows: Array<{
    productId: number;
    size: (typeof BOTTOM_SIZES)[number];
    stock: number;
  }> = [];

  for (const product of bottomProducts) {
    for (const size of BOTTOM_SIZES) {
      if (!existingKeys.has(`${product.id}:${size}`)) {
        missingRows.push({
          productId: product.id,
          size,
          stock: 0,
        });
      }
    }
  }

  if (!shouldApply) {
    console.log(
      JSON.stringify({
        mode: "dry-run",
        productsChecked: bottomProducts.length,
        productsByCategory,
        rowsWouldInsert: missingRows.length,
      })
    );
    return;
  }

  let rowsInserted = 0;
  if (missingRows.length > 0) {
    const inserted = await db
      .insert(productSizes)
      .values(missingRows)
      .onConflictDoNothing({
        target: [productSizes.productId, productSizes.size],
      })
      .returning({
        productId: productSizes.productId,
        size: productSizes.size,
      });
    rowsInserted = inserted.length;
  }

  console.log(
    JSON.stringify({
      mode: "apply",
      productsChecked: bottomProducts.length,
      productsByCategory,
      rowsInserted,
    })
  );
}

main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code)
        : "unknown";
    console.error("Failed to update bottom sizes (code:", code + ")");
    process.exit(1);
  });
