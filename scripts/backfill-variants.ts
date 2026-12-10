import "dotenv/config";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "../server/db";
import { products, productSizes, productVariants } from "../drizzle/schema";

const args = new Set(process.argv.slice(2));
const shouldApply = args.has("--apply") && !args.has("--dry-run");

async function main() {
  const allProducts = await db
    .select({
      id: products.id,
      color: products.color,
      colorHex: products.colorHex,
    })
    .from(products);

  const productsChecked = allProducts.length;

  if (productsChecked === 0) {
    console.log(
      JSON.stringify({
        mode: shouldApply ? "apply" : "dry-run",
        productsChecked: 0,
        ...(shouldApply
          ? { variantsCreated: 0, sizeRowsLinked: 0 }
          : { variantsWouldCreate: 0, sizeRowsWouldLink: 0 }),
      })
    );
    return;
  }

  const productIds = allProducts.map((p) => p.id);

  if (!shouldApply) {
    const [existingVariants, unlinkedSizes] = await Promise.all([
      db
        .select({
          productId: productVariants.productId,
          color: productVariants.color,
        })
        .from(productVariants)
        .where(inArray(productVariants.productId, productIds)),
      db
        .select({
          productId: productSizes.productId,
          size: productSizes.size,
        })
        .from(productSizes)
        .where(
          and(
            inArray(productSizes.productId, productIds),
            isNull(productSizes.variantId)
          )
        ),
    ]);

    const existingVariantKeys = new Set(
      existingVariants.map((v) => `${v.productId}::${v.color}`)
    );

    let variantsWouldCreate = 0;
    for (const product of allProducts) {
      if (!existingVariantKeys.has(`${product.id}::${product.color}`)) {
        variantsWouldCreate += 1;
      }
    }

    console.log(
      JSON.stringify({
        mode: "dry-run",
        productsChecked,
        variantsWouldCreate,
        sizeRowsWouldLink: unlinkedSizes.length,
      })
    );
    return;
  }

  const summary = await db.transaction(async (tx) => {
    let variantsCreated = 0;
    let sizeRowsLinked = 0;

    for (const product of allProducts) {
      const [inserted] = await tx
        .insert(productVariants)
        .values({
          productId: product.id,
          color: product.color,
          colorHex: product.colorHex ?? null,
          position: 0,
          isPublished: true,
        })
        .onConflictDoNothing({
          target: [productVariants.productId, productVariants.color],
        })
        .returning({ id: productVariants.id });

      let variantId: number;
      if (inserted) {
        variantId = inserted.id;
        variantsCreated += 1;
      } else {
        const [existing] = await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(
            and(
              eq(productVariants.productId, product.id),
              eq(productVariants.color, product.color)
            )
          )
          .limit(1);

        if (!existing) {
          throw new Error("Could not resolve variant after conflict");
        }
        variantId = existing.id;
      }

      const linked = await tx
        .update(productSizes)
        .set({ variantId })
        .where(
          and(
            eq(productSizes.productId, product.id),
            isNull(productSizes.variantId)
          )
        )
        .returning({ size: productSizes.size });

      sizeRowsLinked += linked.length;
    }

    return { variantsCreated, sizeRowsLinked };
  });

  console.log(
    JSON.stringify({
      mode: "apply",
      productsChecked,
      variantsCreated: summary.variantsCreated,
      sizeRowsLinked: summary.sizeRowsLinked,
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
    console.error("Failed to backfill variants (code:", code + ")");
    process.exit(1);
  });
