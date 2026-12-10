export const BOTTOM_SIZES = ["28", "30", "32", "34", "36"] as const;
export const TOP_SIZES = ["S", "M", "L", "XL", "XXL"] as const;
export const APPAREL_SIZES = TOP_SIZES;
export const ONE_SIZE = ["ONE"] as const;

// Keeps all DB product_size enum values (including legacy "XS") unchanged so schema and cart types stay intact.
export const ALL_PRODUCT_SIZES = [
  "XS",
  ...TOP_SIZES,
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
  "t-shirt": "Drop shoulders",
  jacket: "Jackets",
  shacket: "Shackets",
  knitwear: "Hoodies",
  accessories: "Accessories",
  jersey: "Jerseys",
} as const;

export type CategoryKey = keyof typeof CATEGORY_LABELS;
export type ActiveCategoryKey = Exclude<CategoryKey, "jersey">;

export const CATEGORY_GROUPS = {
  bottoms: ["jeans", "other-bottoms"],
  tops: ["shirt", "t-shirt"],
  outerwear: ["jacket", "shacket", "knitwear"],
  accessories: ["accessories"],
} as const satisfies Record<string, readonly ActiveCategoryKey[]>;

export const CATEGORY_MENU_GROUPS: ReadonlyArray<{
  key: keyof typeof CATEGORY_GROUPS;
  heading: string | null;
  categories: readonly ActiveCategoryKey[];
}> = [
  { key: "bottoms", heading: "Bottoms", categories: CATEGORY_GROUPS.bottoms },
  { key: "tops", heading: "Tops", categories: CATEGORY_GROUPS.tops },
  { key: "outerwear", heading: "Outerwear", categories: CATEGORY_GROUPS.outerwear },
  { key: "accessories", heading: null, categories: CATEGORY_GROUPS.accessories },
];

export const ORDERED_ACTIVE_CATEGORIES: readonly ActiveCategoryKey[] = [
  ...CATEGORY_GROUPS.bottoms,
  ...CATEGORY_GROUPS.tops,
  ...CATEGORY_GROUPS.outerwear,
  ...CATEGORY_GROUPS.accessories,
];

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
