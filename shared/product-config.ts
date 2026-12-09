export const BOTTOM_SIZES = ["28", "30", "32", "34", "36"] as const;
export const TOP_SIZES = ["XS", "S", "M", "L", "XL"] as const;
export const APPAREL_SIZES = TOP_SIZES;
export const ONE_SIZE = ["ONE"] as const;

// Keeps legacy enum value "XXL" so DB enum / cart types stay intact without altering drizzle/schema.ts or server/cart.ts.
export const ALL_PRODUCT_SIZES = [
  ...TOP_SIZES,
  "XXL",
  ...ONE_SIZE,
  ...BOTTOM_SIZES,
] as const;

export type BottomSize = (typeof BOTTOM_SIZES)[number];
export type TopSize = (typeof TOP_SIZES)[number];
export type ApparelSize = (typeof APPAREL_SIZES)[number];
export type OneSize = (typeof ONE_SIZE)[number];
export type ProductSizeCode = (typeof ALL_PRODUCT_SIZES)[number];

export const BOTTOM_CATEGORIES = ["jeans", "other-bottoms"] as const;

export const CATEGORY_LABELS = {
  jeans: "Denim",
  "other-bottoms": "Trousers",
  shirt: "Shirts",
  "t-shirt": "T-shirts",
  jacket: "Outerwear",
  knitwear: "Knitwear",
  accessories: "Accessories",
} as const;

export type ActiveCategoryKey = keyof typeof CATEGORY_LABELS;

export function sizesForCategory(
  category: string
): readonly ProductSizeCode[] {
  if (category === "jeans" || category === "other-bottoms") {
    return BOTTOM_SIZES;
  }
  if (category === "accessories") {
    return ONE_SIZE;
  }
  return TOP_SIZES;
}

export function isSizeValidForCategory(category: string, size: string): boolean {
  return (sizesForCategory(category) as readonly string[]).includes(size);
}

export function getCategoryLabel(category: string): string {
  return (
    (CATEGORY_LABELS as Record<string, string>)[category] ?? category
  );
}
