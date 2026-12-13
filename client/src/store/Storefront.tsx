import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { Link, useLocation } from "wouter";
import { ArrowRight, ArrowUp, Check, Heart, Mail, Phone, Share2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { ScrollProgressBar, ScrollReveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";
import { FloatingWhatsAppButton } from "@/components/FloatingWhatsAppButton";
import { BagDrawer } from "@/components/layout/BagDrawer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { trpc } from "@/lib/trpc";
import { shareProduct } from "@/lib/share-product";
import {
  ALL_PRODUCT_SIZES,
  BOTTOM_SIZES,
  CATEGORY_LABELS,
  TOP_SIZES,
  type ActiveCategoryKey,
  type ProductSizeCode,
} from "@shared/product-config";
import { devProducts } from "./devProducts";

export type ProductStockStatus = "in_stock" | "low_stock" | "sold_out";

export type ProductSizeStock = {
  size: string;
  stock: number;
  status: ProductStockStatus;
};

export type CatalogCategorySlug = ActiveCategoryKey;

export type CatalogTagSlug =
  | "new-drop"
  | "flash-sale"
  | "limited-edition"
  | "bestseller";

export type ProductVariantDisplay = {
  id: number;
  color: string;
  colorHex: string | null;
  sizes: ProductSizeStock[];
  anyInStock: boolean;
};

export type CatalogListItem = {
  slug: string;
  name: string;
  category: CatalogCategorySlug;
  color: string;
  colorHex: string | null;
  pricePaise: number;
  compareAtPricePaise: number | null;
  imageUrl: string | null;
  tags: CatalogTagSlug[];
  images: Array<{ url: string; alt: string; position: number }>;
  sizes: ProductSizeStock[];
  variants?: ProductVariantDisplay[];
};

export type Product = {
  id: string;
  name: string;
  category: string;
  categorySlug?: CatalogCategorySlug;
  price: number;
  compareAtPrice?: number;
  color: string;
  colorHex: string;
  sizes: string[];
  sizeStocks?: ProductSizeStock[];
  variants?: ProductVariantDisplay[];
  image: string;
  images?: Array<{ url: string; alt: string }>;
  tone: string;
  tag?: string;
  tags?: CatalogTagSlug[];
  description: string;
  careInstructions?: string[];
  replacementPolicy?: string;
  returnPolicy?: string;
};

export function formatSizeLabel(size: string): string {
  return size === "ONE" ? "One size" : size;
}

export function mapCatalogCategoryLabel(category: string): string {
  if (category === "jersey") return "Collection";
  return (CATEGORY_LABELS as Record<string, string>)[category] ?? "Collection";
}

export function mapCatalogTagLabel(tag?: CatalogTagSlug): string | undefined {
  switch (tag) {
    case "new-drop":
      return "New Arrival";
    case "flash-sale":
      return "Sale";
    case "limited-edition":
      return "Limited Edition";
    case "bestseller":
      return undefined;
    default:
      return undefined;
  }
}

export function mapCatalogListItemToProduct(item: CatalogListItem): Product {
  const primaryImage = item.images[0]?.url ?? item.imageUrl ?? "";
  return {
    id: item.slug,
    name: item.name,
    category: mapCatalogCategoryLabel(item.category),
    categorySlug: item.category,
    price: Math.round(item.pricePaise / 100),
    compareAtPrice:
      item.compareAtPricePaise != null
        ? Math.round(item.compareAtPricePaise / 100)
        : undefined,
    color: item.color,
    colorHex: item.colorHex ?? "#0057ff",
    sizes: item.sizes.map((row) => row.size),
    sizeStocks: item.sizes,
    variants: item.variants,
    image: primaryImage,
    images: item.images.map((img) => ({ url: img.url, alt: img.alt })),
    tone: "#f5f6f8",
    tag: mapCatalogTagLabel(item.tags[0]),
    tags: item.tags,
    description: "",
  };
}

export type BagLine = {
  productId: string;
  size: string;
  color: string;
  quantity: number;
};

export type CheckoutAddressType = "Home" | "Work";

export type CheckoutAddress = {
  fullName: string;
  mobile: string;
  pincode: string;
  state: string;
  city: string;
  houseBuilding: string;
  roadArea: string;
  landmark: string;
  addressType: CheckoutAddressType;
};

export const baseProducts: Product[] = [
  { id: "blue-hour-shirt", name: "Blue Hour Shirt", category: CATEGORY_LABELS.shirt, categorySlug: "shirt", price: 3490, color: "Electric blue", colorHex: "#0057ff", sizes: [...TOP_SIZES], image: "/images/main-character-2.webp", tone: "#e8f0ff", tag: "New arrival", description: "A crisp, oversized cotton shirt with a relaxed line and a little more point of view." },
  { id: "after-hours-tee", name: "After Hours Tee", category: CATEGORY_LABELS["t-shirt"], categorySlug: "t-shirt", price: 2190, color: "Ice white", colorHex: "#e6e9ee", sizes: [...TOP_SIZES], image: "/images/main-character-3.webp", tone: "#f2f3f4", tag: "Bestseller", description: "Heavyweight organic cotton, cut boxy and finished with a clean, considered silhouette." },
  { id: "still-frame-bomber", name: "Still Frame Bomber", category: CATEGORY_LABELS.jacket, categorySlug: "jacket", price: 8990, color: "Ink black", colorHex: "#0b0f1a", sizes: [...TOP_SIZES], image: "/images/main-character-4.webp", tone: "#e7e9ed", tag: "Limited", description: "A softly structured bomber with silver hardware and enough room for a second layer." },
  { id: "off-script-denim", name: "Off Script Denim", category: CATEGORY_LABELS.jeans, categorySlug: "jeans", price: 6290, color: "Washed blue", colorHex: "#7896c9", sizes: [...BOTTOM_SIZES], image: "/images/denim.jpg", tone: "#eaf0f8", description: "Easy straight-leg denim with a lived-in wash and a clean, modern finish." },
  { id: "soft-focus-knit", name: "Maneki Graphic T-Shirt", category: CATEGORY_LABELS["t-shirt"], categorySlug: "t-shirt", price: 5490, compareAtPrice: 6490, color: "Cream", colorHex: "#e5dfd5", sizes: [...TOP_SIZES], image: "/images/knit.jpg", tone: "#eceff3", tag: "Sale", description: "Relaxed-fit cotton short-sleeve T-shirt featuring a cobalt blue Maneki-neko graphic print." },
  { id: "main-character-cap", name: "Studio Mesh Cap", category: CATEGORY_LABELS.accessories, categorySlug: "accessories", price: 1890, color: "Ice white", colorHex: "#f2f3f5", sizes: ["One size"], image: "/images/cap.jpg", tone: "#f2f3f5", description: "A structured white mesh cap with a curved brim and an adjustable snapback closure." },
  { id: "daylight-layer", name: "Daylight Layer", category: CATEGORY_LABELS["t-shirt"], categorySlug: "t-shirt", price: 2590, compareAtPrice: 3290, color: "Sky glow", colorHex: "#00aeff", sizes: [...TOP_SIZES], image: "/images/tee.jpg", tone: "#e8f4ff", tag: "Flash sale", description: "A lighter-weight everyday layer in a quietly vivid shade of blue." },
  { id: "city-lights-jacket", name: "City Lights Jacket", category: CATEGORY_LABELS.jacket, categorySlug: "jacket", price: 10990, color: "Steel", colorHex: "#8a93a0", sizes: [...TOP_SIZES], image: "/images/jacket.jpg", tone: "#e8eaed", tag: "New arrival", description: "A clean, city-ready layer with a generous cut and thoughtful utility details." },
];

export const products: Product[] = import.meta.env.DEV
  ? [
      ...baseProducts,
      ...devProducts
        .filter((item) => item.category.toLowerCase() !== "jerseys")
        .map((item) => {
          const lower = item.category.toLowerCase();
          if (lower === "bottoms") {
            const isDenim = /denim|jean/i.test(item.name);
            return {
              ...item,
              category: isDenim
                ? CATEGORY_LABELS.jeans
                : CATEGORY_LABELS["other-bottoms"],
              categorySlug: (isDenim ? "jeans" : "other-bottoms") as CatalogCategorySlug,
              sizes: [...BOTTOM_SIZES],
            };
          }
          if (lower === "t-shirts") {
            return {
              ...item,
              category: CATEGORY_LABELS["t-shirt"],
              categorySlug: "t-shirt" as CatalogCategorySlug,
              sizes: [...TOP_SIZES],
            };
          }
          if (lower === "outerwear") {
            return {
              ...item,
              category: CATEGORY_LABELS.jacket,
              categorySlug: "jacket" as CatalogCategorySlug,
              sizes: [...TOP_SIZES],
            };
          }
          if (lower === "knitwear") {
            return {
              ...item,
              category: CATEGORY_LABELS.knitwear,
              categorySlug: "knitwear" as CatalogCategorySlug,
              sizes: [...TOP_SIZES],
            };
          }
          if (lower === "shirts") {
            return {
              ...item,
              category: CATEGORY_LABELS.shirt,
              categorySlug: "shirt" as CatalogCategorySlug,
              sizes: [...TOP_SIZES],
            };
          }
          if (lower === "accessories") {
            return {
              ...item,
              category: CATEGORY_LABELS.accessories,
              categorySlug: "accessories" as CatalogCategorySlug,
            };
          }
          return item;
        }),
    ]
  : baseProducts;

const CART_KEY = "mc-bag-v1";
const CART_MERGE_SESSION_KEY = "mc-bag-merged-user-v1";
const THEME_KEY = "mc-theme-v3";
const WISH_KEY = "mc-wish-v1";
const WISH_MERGE_SESSION_KEY = "mc-wish-merged-user-v1";
export const MIN_BAG_QUANTITY = 1;
export const MAX_BAG_QUANTITY = 10;

export type WishlistItemDisplay = {
  slug: string;
  name: string;
  category: string;
  color: string;
  imageUrl: string;
  priceRupees: number;
  stockStatus: ProductStockStatus;
  sizes: ProductSizeStock[];
};

type CartSizeCode = ProductSizeCode;

function normalizeCartSize(size: string): CartSizeCode | null {
  const trimmed = size.trim();
  if (!trimmed) return null;
  const normalized =
    trimmed.toLowerCase() === "one size" ? "ONE" : trimmed.toUpperCase();
  if ((ALL_PRODUCT_SIZES as readonly string[]).includes(normalized)) {
    return normalized as CartSizeCode;
  }
  return null;
}

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return MIN_BAG_QUANTITY;
  return Math.min(MAX_BAG_QUANTITY, Math.max(MIN_BAG_QUANTITY, Math.round(quantity)));
}

function resolveProductColor(productId: string, color?: string): string {
  const trimmed = color?.trim();
  if (trimmed) return trimmed;
  return products.find((p) => p.id === productId)?.color ?? "";
}

function normalizeBag(raw: unknown): BagLine[] {
  if (!Array.isArray(raw)) return [];
  const merged = new Map<string, BagLine>();
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const entry = item as Partial<BagLine>;
    if (typeof entry.productId !== "string" || typeof entry.size !== "string") continue;
    const productId = entry.productId.trim();
    const size = entry.size.trim();
    if (!productId || !size) continue;
    const color = resolveProductColor(
      productId,
      typeof entry.color === "string" ? entry.color : undefined
    );
    const qty = clampQuantity(typeof entry.quantity === "number" ? entry.quantity : 1);
    const key = `${productId}::${size}::${color}`;
    const existing = merged.get(key);
    if (existing) {
      existing.quantity = clampQuantity(existing.quantity + qty);
    } else {
      merged.set(key, { productId, size, color, quantity: qty });
    }
  }
  return Array.from(merged.values());
}

function normalizeFavorites(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item === "string") {
      const slug = item.trim();
      if (slug && !seen.has(slug)) {
        seen.add(slug);
        result.push(slug);
      }
    }
  }
  return result;
}

function normalizeTheme(raw: unknown): "light" | "dark" {
  return raw === "dark" ? "dark" : "light";
}

function usePersistedState<T>(
  key: string,
  fallback: T,
  normalize?: (raw: unknown) => T
): [T, Dispatch<SetStateAction<T>>] {
  const [state, setState] = useState<T>(() => {
    if (typeof window === "undefined") return fallback;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed: unknown = JSON.parse(raw);
      return normalize ? normalize(parsed) : (parsed as T);
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [key, state]);

  return [state, setState];
}

type AddToBagOptions = {
  openDrawer?: boolean;
};

type StoreContextValue = {
  bag: BagLine[];
  addToBag: (
    id: string,
    size: string,
    quantity?: number,
    color?: string,
    options?: AddToBagOptions
  ) => void;
  bagDrawerOpen: boolean;
  openBagDrawer: () => void;
  closeBagDrawer: () => void;
  setQuantity: (id: string, size: string, quantity: number, color?: string) => void;
  removeFromBag: (id: string, size: string, color?: string) => void;
  clearBag: () => void;
  checkoutAddress: CheckoutAddress | null;
  setCheckoutAddress: (address: CheckoutAddress | null) => void;
  selectedSizes: Record<string, string>;
  setSelectedSize: (id: string, size: string) => void;
  catalogProducts: Product[];
  catalogLoading: boolean;
  catalogError: boolean;
  refetchCatalog: () => void;
  count: number;
  theme: "light" | "dark";
  toggleTheme: () => void;
  favorites: string[];
  wishlistItems: WishlistItemDisplay[];
  wishlistLoading: boolean;
  toggleFavorite: (id: string) => void;
  toast: (message: string, kind?: "success" | "info") => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("StoreProvider is missing");
  return value;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const utils = trpc.useUtils();
  const [guestBag, setGuestBag] = usePersistedState<BagLine[]>(CART_KEY, [], normalizeBag);
  const [bagDrawerOpen, setBagDrawerOpen] = useState(false);
  const [checkoutAddress, setCheckoutAddress] = useState<CheckoutAddress | null>(null);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [theme, setTheme] = usePersistedState<"light" | "dark">(THEME_KEY, "light", normalizeTheme);
  const [guestFavorites, setGuestFavorites] = usePersistedState<string[]>(
    WISH_KEY,
    [],
    normalizeFavorites
  );
  const [notice, setNotice] = useState<{
    message: string;
    kind: "success" | "info";
    id: number;
  } | null>(null);

  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });
  const currentUserId = meQuery.data?.id ?? null;
  const isSignedIn = currentUserId !== null;

  const catalogQuery = trpc.catalog.listProducts.useQuery(
    { limit: 100 },
    { retry: false, refetchOnWindowFocus: false }
  );

  const cartQuery = trpc.cart.get.useQuery(undefined, {
    enabled: isSignedIn,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const wishlistQuery = trpc.wishlist.list.useQuery(undefined, {
    enabled: isSignedIn,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const addItemMutation = trpc.cart.addItem.useMutation();
  const updateQuantityMutation = trpc.cart.updateQuantity.useMutation();
  const removeItemMutation = trpc.cart.removeItem.useMutation();
  const clearCartMutation = trpc.cart.clear.useMutation();
  const mergeCartMutation = trpc.cart.merge.useMutation();

  const addWishlistMutation = trpc.wishlist.add.useMutation();
  const removeWishlistMutation = trpc.wishlist.remove.useMutation();
  const mergeWishlistMutation = trpc.wishlist.merge.useMutation();

  const prevUserIdRef = useRef<number | null>(null);
  const mergeInFlightRef = useRef(false);
  const prevWishlistUserIdRef = useRef<number | null>(null);
  const wishlistMergeInFlightRef = useRef(false);

  const catalogProducts = useMemo(
    () => (catalogQuery.data ?? []).map(mapCatalogListItemToProduct),
    [catalogQuery.data]
  );

  const catalogBySlug = useMemo(
    () => new Map(catalogProducts.map((item) => [item.id, item])),
    [catalogProducts]
  );

  const serverBag = useMemo<BagLine[]>(
    () =>
      (cartQuery.data?.items ?? []).map((item) => ({
        productId: item.productId,
        size: item.size,
        color:
          item.color ||
          catalogBySlug.get(item.productId)?.color ||
          resolveProductColor(item.productId),
        quantity: clampQuantity(item.quantity),
      })),
    [cartQuery.data?.items, catalogBySlug]
  );

  const bag = isSignedIn ? serverBag : guestBag;

  const serverWishlistItems = wishlistQuery.data?.items ?? [];

  const favorites = useMemo<string[]>(
    () =>
      isSignedIn
        ? serverWishlistItems.map((item) => item.slug)
        : guestFavorites,
    [guestFavorites, isSignedIn, serverWishlistItems]
  );

  const wishlistItems = useMemo<WishlistItemDisplay[]>(() => {
    if (isSignedIn) {
      return serverWishlistItems.map((item) => ({
        slug: item.slug,
        name: item.name,
        category: mapCatalogCategoryLabel(item.category),
        color: item.color,
        imageUrl: item.imageUrl ?? "",
        priceRupees: Math.round(item.pricePaise / 100),
        stockStatus: item.stockStatus,
        sizes: item.sizes,
      }));
    }

    const resolved: WishlistItemDisplay[] = [];
    for (const slug of guestFavorites) {
      const product =
        catalogBySlug.get(slug) ?? products.find((p) => p.id === slug);
      if (!product) continue;
      const sizeStocks: ProductSizeStock[] =
        product.sizeStocks ??
        product.sizes.map((size) => ({
          size,
          stock: 1,
          status: "in_stock" as const,
        }));
      const stockStatus: ProductStockStatus = sizeStocks.some(
        (s) => s.status === "in_stock"
      )
        ? "in_stock"
        : sizeStocks.some((s) => s.status === "low_stock")
        ? "low_stock"
        : "sold_out";
      resolved.push({
        slug: product.id,
        name: product.name,
        category: product.category,
        color: product.color,
        imageUrl: product.image,
        priceRupees: product.price,
        stockStatus,
        sizes: sizeStocks,
      });
    }
    return resolved;
  }, [catalogBySlug, guestFavorites, isSignedIn, serverWishlistItems]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(timer);
  }, [notice]);

  const toast = (message: string, kind: "success" | "info" = "success") =>
    setNotice({ message, kind, id: Date.now() });

  // Handle sign-out: clear in-memory server cart and keep localStorage bag empty
  useEffect(() => {
    const prevUserId = prevUserIdRef.current;
    prevUserIdRef.current = currentUserId;

    if (prevUserId !== null && currentUserId === null) {
      utils.cart.get.setData(undefined, { items: [] });
      void utils.cart.get.reset();
      setGuestBag([]);
      try {
        window.sessionStorage.removeItem(CART_MERGE_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [currentUserId, setGuestBag, utils]);

  // Merge guest localStorage bag into server bag once per sign-in
  useEffect(() => {
    if (!isSignedIn || currentUserId === null) return;
    if (mergeInFlightRef.current) return;

    const userKey = String(currentUserId);
    let alreadyMerged = false;
    try {
      alreadyMerged = window.sessionStorage.getItem(CART_MERGE_SESSION_KEY) === userKey;
    } catch {
      alreadyMerged = false;
    }

    if (alreadyMerged) return;

    if (guestBag.length === 0) {
      try {
        window.sessionStorage.setItem(CART_MERGE_SESSION_KEY, userKey);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    mergeInFlightRef.current = true;
    try {
      window.sessionStorage.setItem(CART_MERGE_SESSION_KEY, userKey);
    } catch {
      // Ignore storage errors
    }

    const payloadItems = guestBag.slice(0, 50).map((line) => ({
      slug: line.productId,
      size: line.size,
      color: line.color || undefined,
      quantity: clampQuantity(line.quantity),
    }));

    mergeCartMutation.mutate(
      { items: payloadItems },
      {
        onSuccess: (data) => {
          setGuestBag([]);
          utils.cart.get.setData(undefined, data);
        },
        onError: (error) => {
          toast(error.message || "Could not sync your bag", "info");
        },
        onSettled: () => {
          mergeInFlightRef.current = false;
          void utils.cart.get.invalidate();
        },
      }
    );
  }, [currentUserId, guestBag, isSignedIn, mergeCartMutation, setGuestBag, utils]);

  const addToBag = (
    productId: string,
    size: string,
    quantity = 1,
    color?: string,
    options?: AddToBagOptions
  ) => {
    const trimmedSize = size.trim();
    if (!trimmedSize) return;
    const resolvedColor =
      color?.trim() ||
      catalogBySlug.get(productId)?.color ||
      resolveProductColor(productId, color);
    const safeDelta = clampQuantity(quantity);

    if (!isSignedIn) {
      const existing = guestBag.find(
        (line) =>
          line.productId === productId &&
          line.size === trimmedSize &&
          line.color === resolvedColor
      );
      const hitLimit = Boolean(existing && existing.quantity >= MAX_BAG_QUANTITY);

      setGuestBag((current) => {
        const found = current.find(
          (line) =>
            line.productId === productId &&
            line.size === trimmedSize &&
            line.color === resolvedColor
        );
        return found
          ? current.map((line) =>
              line === found
                ? { ...line, quantity: clampQuantity(line.quantity + safeDelta) }
                : line
            )
          : [
              ...current,
              {
                productId,
                size: trimmedSize,
                color: resolvedColor,
                quantity: safeDelta,
              },
            ];
      });
      if (options?.openDrawer && !hitLimit) {
        setBagDrawerOpen(true);
      } else {
        toast(
          hitLimit
            ? `Maximum quantity (${MAX_BAG_QUANTITY}) reached for this item`
            : "Added to your bag",
          hitLimit ? "info" : "success"
        );
      }
      return;
    }

    const sizeCode = normalizeCartSize(trimmedSize);
    if (!sizeCode) {
      toast("Invalid size selected", "info");
      return;
    }

    const previous = utils.cart.get.getData(undefined);
    const currentItems = previous?.items ?? [];
    const existingItem = currentItems.find(
      (item) =>
        item.productId === productId &&
        item.size === sizeCode &&
        item.color.trim().toLowerCase() === resolvedColor.trim().toLowerCase()
    );
    const hitLimit = Boolean(existingItem && existingItem.quantity >= MAX_BAG_QUANTITY);
    const productMeta =
      catalogBySlug.get(productId) ?? products.find((p) => p.id === productId);

    const optimisticItems = existingItem
      ? currentItems.map((item) =>
          item === existingItem
            ? { ...item, quantity: clampQuantity(item.quantity + safeDelta) }
            : item
        )
      : [
          ...currentItems,
          {
            productId,
            name: productMeta?.name ?? productId,
            size: sizeCode,
            color: resolvedColor || productMeta?.color || "",
            quantity: safeDelta,
            unitPricePaise: Math.round((productMeta?.price ?? 0) * 100),
            imageUrl: productMeta?.image ?? null,
          },
        ];

    utils.cart.get.setData(undefined, { items: optimisticItems });
    if (options?.openDrawer && !hitLimit) {
      setBagDrawerOpen(true);
    }

    addItemMutation.mutate(
      {
        slug: productId,
        size: sizeCode,
        color: resolvedColor || undefined,
        quantity: safeDelta,
      },
      {
        onSuccess: (data) => {
          utils.cart.get.setData(undefined, data);
          if (!options?.openDrawer || hitLimit) {
            toast(
              hitLimit
                ? `Maximum quantity (${MAX_BAG_QUANTITY}) reached for this item`
                : "Added to your bag",
              hitLimit ? "info" : "success"
            );
          }
        },
        onError: (error) => {
          utils.cart.get.setData(undefined, previous);
          toast(error.message || "Could not add item to bag", "info");
        },
        onSettled: () => {
          void utils.cart.get.invalidate();
        },
      }
    );
  };

  const setQuantity = (
    productId: string,
    size: string,
    quantity: number,
    color?: string
  ) => {
    const nextQty = clampQuantity(quantity);

    if (!isSignedIn) {
      const resolvedColor = resolveProductColor(productId, color);
      setGuestBag((current) =>
        current.map((line) =>
          line.productId === productId &&
          line.size === size &&
          line.color === resolvedColor
            ? { ...line, quantity: nextQty }
            : line
        )
      );
      return;
    }

    const sizeCode = normalizeCartSize(size);
    if (!sizeCode) return;
    const resolvedColor = color?.trim() || undefined;

    const previous = utils.cart.get.getData(undefined);
    const currentItems = previous?.items ?? [];
    utils.cart.get.setData(undefined, {
      items: currentItems.map((item) =>
        item.productId === productId &&
        item.size === sizeCode &&
        (!resolvedColor ||
          item.color.trim().toLowerCase() === resolvedColor.toLowerCase())
          ? { ...item, quantity: nextQty }
          : item
      ),
    });

    updateQuantityMutation.mutate(
      { slug: productId, size: sizeCode, color: resolvedColor, quantity: nextQty },
      {
        onSuccess: (data) => {
          utils.cart.get.setData(undefined, data);
        },
        onError: (error) => {
          utils.cart.get.setData(undefined, previous);
          toast(error.message || "Could not update quantity", "info");
        },
        onSettled: () => {
          void utils.cart.get.invalidate();
        },
      }
    );
  };

  const removeFromBag = (productId: string, size: string, color?: string) => {
    if (!isSignedIn) {
      const resolvedColor = resolveProductColor(productId, color);
      setGuestBag((current) =>
        current.filter(
          (line) =>
            !(
              line.productId === productId &&
              line.size === size &&
              line.color === resolvedColor
            )
        )
      );
      return;
    }

    const sizeCode = normalizeCartSize(size);
    if (!sizeCode) return;
    const resolvedColor = color?.trim() || undefined;

    const previous = utils.cart.get.getData(undefined);
    const currentItems = previous?.items ?? [];
    utils.cart.get.setData(undefined, {
      items: currentItems.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.size === sizeCode &&
            (!resolvedColor ||
              item.color.trim().toLowerCase() === resolvedColor.toLowerCase())
          )
      ),
    });

    removeItemMutation.mutate(
      { slug: productId, size: sizeCode, color: resolvedColor },
      {
        onSuccess: (data) => {
          utils.cart.get.setData(undefined, data);
        },
        onError: (error) => {
          utils.cart.get.setData(undefined, previous);
          toast(error.message || "Could not remove item from bag", "info");
        },
        onSettled: () => {
          void utils.cart.get.invalidate();
        },
      }
    );
  };

  const clearBag = () => {
    if (!isSignedIn) {
      setGuestBag([]);
      return;
    }

    const previous = utils.cart.get.getData(undefined);
    utils.cart.get.setData(undefined, { items: [] });

    clearCartMutation.mutate(undefined, {
      onSuccess: (data) => {
        utils.cart.get.setData(undefined, data);
      },
      onError: (error) => {
        utils.cart.get.setData(undefined, previous);
        toast(error.message || "Could not clear bag", "info");
      },
      onSettled: () => {
        void utils.cart.get.invalidate();
      },
    });
  };

  const setSelectedSize = (productId: string, size: string) => {
    const trimmed = size.trim();
    setSelectedSizes((current) =>
      trimmed
        ? { ...current, [productId]: trimmed }
        : Object.fromEntries(
            Object.entries(current).filter(([key]) => key !== productId)
          )
    );
  };

  const count = useMemo(
    () =>
      bag.reduce(
        (total, line) =>
          isSignedIn ||
          catalogBySlug.has(line.productId) ||
          products.some((p) => p.id === line.productId)
            ? total + line.quantity
            : total,
        0
      ),
    [bag, catalogBySlug, isSignedIn]
  );

  // Handle wishlist sign-out: clear in-memory server wishlist without copying to localStorage
  useEffect(() => {
    const prevUserId = prevWishlistUserIdRef.current;
    prevWishlistUserIdRef.current = currentUserId;

    if (prevUserId !== null && currentUserId === null) {
      utils.wishlist.list.setData(undefined, { items: [] });
      void utils.wishlist.list.reset();
      setGuestFavorites([]);
      try {
        window.sessionStorage.removeItem(WISH_MERGE_SESSION_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, [currentUserId, setGuestFavorites, utils]);

  // Merge guest localStorage wishlist into server wishlist once per sign-in
  useEffect(() => {
    if (!isSignedIn || currentUserId === null) return;
    if (wishlistMergeInFlightRef.current) return;

    const userKey = String(currentUserId);
    let alreadyMerged = false;
    try {
      alreadyMerged =
        window.sessionStorage.getItem(WISH_MERGE_SESSION_KEY) === userKey;
    } catch {
      alreadyMerged = false;
    }

    if (alreadyMerged) return;

    if (guestFavorites.length === 0) {
      try {
        window.sessionStorage.setItem(WISH_MERGE_SESSION_KEY, userKey);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    wishlistMergeInFlightRef.current = true;
    try {
      window.sessionStorage.setItem(WISH_MERGE_SESSION_KEY, userKey);
    } catch {
      // Ignore storage errors
    }

    mergeWishlistMutation.mutate(
      { slugs: guestFavorites.slice(0, 100) },
      {
        onSuccess: (data) => {
          setGuestFavorites([]);
          utils.wishlist.list.setData(undefined, data);
        },
        onError: (error) => {
          toast(error.message || "Could not sync your wishlist", "info");
        },
        onSettled: () => {
          wishlistMergeInFlightRef.current = false;
          void utils.wishlist.list.invalidate();
        },
      }
    );
  }, [
    currentUserId,
    guestFavorites,
    isSignedIn,
    mergeWishlistMutation,
    setGuestFavorites,
    utils,
  ]);

  const toggleFavorite = (slug: string) => {
    const trimmedSlug = slug.trim();
    if (!trimmedSlug) return;

    if (!isSignedIn) {
      setGuestFavorites((current) =>
        current.includes(trimmedSlug)
          ? current.filter((item) => item !== trimmedSlug)
          : [...current, trimmedSlug]
      );
      return;
    }

    const previous = utils.wishlist.list.getData(undefined);
    const currentItems = previous?.items ?? [];
    const wasSaved = currentItems.some((item) => item.slug === trimmedSlug);

    if (wasSaved) {
      utils.wishlist.list.setData(undefined, {
        items: currentItems.filter((item) => item.slug !== trimmedSlug),
      });

      removeWishlistMutation.mutate(
        { slug: trimmedSlug },
        {
          onSuccess: (data) => {
            utils.wishlist.list.setData(undefined, data);
          },
          onError: (error) => {
            utils.wishlist.list.setData(undefined, previous);
            toast(error.message || "Could not remove from wishlist", "info");
          },
          onSettled: () => {
            void utils.wishlist.list.invalidate();
          },
        }
      );
      return;
    }

    const meta =
      catalogBySlug.get(trimmedSlug) ?? products.find((p) => p.id === trimmedSlug);
    const optimisticSizes = (meta?.sizeStocks ?? [])
      .map((row) => {
        const size = normalizeCartSize(row.size);
        return size ? { size, stock: row.stock, status: row.status } : null;
      })
      .filter((row): row is NonNullable<typeof row> => Boolean(row));
    const optimisticStockStatus: ProductStockStatus = optimisticSizes.some(
      (s) => s.status === "in_stock"
    )
      ? "in_stock"
      : optimisticSizes.some((s) => s.status === "low_stock")
      ? "low_stock"
      : "sold_out";

    utils.wishlist.list.setData(undefined, {
      items: [
        {
          slug: trimmedSlug,
          name: meta?.name ?? trimmedSlug,
          category: meta?.categorySlug ?? "shirt",
          color: meta?.color ?? "",
          imageUrl: meta?.image ?? null,
          pricePaise: Math.round((meta?.price ?? 0) * 100),
          stockStatus: optimisticStockStatus,
          sizes: optimisticSizes,
        },
        ...currentItems,
      ],
    });

    addWishlistMutation.mutate(
      { slug: trimmedSlug },
      {
        onSuccess: (data) => {
          utils.wishlist.list.setData(undefined, data);
        },
        onError: (error) => {
          utils.wishlist.list.setData(undefined, previous);
          toast(error.message || "Could not save to wishlist", "info");
        },
        onSettled: () => {
          void utils.wishlist.list.invalidate();
        },
      }
    );
  };

  const value = useMemo(
    () => ({
      bag,
      addToBag,
      bagDrawerOpen,
      openBagDrawer: () => setBagDrawerOpen(true),
      closeBagDrawer: () => setBagDrawerOpen(false),
      setQuantity,
      removeFromBag,
      clearBag,
      checkoutAddress,
      setCheckoutAddress,
      selectedSizes,
      setSelectedSize,
      catalogProducts,
      catalogLoading: catalogQuery.isPending,
      catalogError: catalogQuery.isError,
      refetchCatalog: () => {
        void catalogQuery.refetch();
      },
      count,
      theme,
      toggleTheme: () => setTheme((current) => (current === "light" ? "dark" : "light")),
      favorites,
      wishlistItems,
      wishlistLoading: isSignedIn && wishlistQuery.isPending,
      toggleFavorite,
      toast,
    }),
    [
      bag,
      bagDrawerOpen,
      checkoutAddress,
      catalogProducts,
      catalogQuery.isPending,
      catalogQuery.isError,
      catalogQuery.refetch,
      count,
      theme,
      favorites,
      wishlistItems,
      wishlistQuery.isPending,
      selectedSizes,
      isSignedIn,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={`toast toast-${notice.kind}`}
            role="status"
          >
            <Check size={15} />
            <span>{notice.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </StoreContext.Provider>
  );
}

export function formatPrice(price: number) {
  return `₹${price.toLocaleString("en-IN")}`;
}

export function ProductCard({
  product,
  hideSpecs = false,
}: {
  product: Product;
  hideSpecs?: boolean;
}) {
  const [, navigate] = useLocation();
  const {
    bag,
    addToBag,
    favorites,
    toggleFavorite,
    toast,
    selectedSizes,
    catalogProducts,
  } = useStore();
  const isSaved = favorites.includes(product.id);
  const liveCatalogItem = catalogProducts.find((item) => item.id === product.id);
  const resolvedSizeStocks = product.sizeStocks ?? liveCatalogItem?.sizeStocks;

  const cardVariants = useMemo<ProductVariantDisplay[]>(() => {
    const source = product.variants ?? liveCatalogItem?.variants;
    if (source && source.length > 0) {
      return source;
    }
    const fallbackSizes: ProductSizeStock[] =
      resolvedSizeStocks ??
      product.sizes.map((s) => ({
        size: s,
        stock: 1,
        status: "in_stock" as const,
      }));
    return [
      {
        id: 0,
        color: product.color,
        colorHex: product.colorHex ?? null,
        sizes: fallbackSizes,
        anyInStock: fallbackSizes.some((s) => s.status !== "sold_out"),
      },
    ];
  }, [
    liveCatalogItem?.variants,
    product.color,
    product.colorHex,
    product.sizes,
    product.variants,
    resolvedSizeStocks,
  ]);

  const firstInStockVariant =
    cardVariants.find((v) => v.anyInStock) ?? cardVariants[0] ?? null;

  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    () => firstInStockVariant?.id ?? null
  );
  const [selectedCardSize, setSelectedCardSize] = useState<string>("");

  useEffect(() => {
    setSelectedVariantId((prev) => {
      if (prev !== null && cardVariants.some((v) => v.id === prev)) {
        return prev;
      }
      return (cardVariants.find((v) => v.anyInStock) ?? cardVariants[0])?.id ?? null;
    });
  }, [cardVariants]);

  const activeVariant =
    cardVariants.find((v) => v.id === selectedVariantId) ?? firstInStockVariant;
  const activeVariantSizes = activeVariant?.sizes ?? [];
  const selectableSizes = activeVariantSizes
    .filter((row) => row.status !== "sold_out")
    .map((row) => row.size);

  const isProductCompletelySoldOut =
    cardVariants.length > 0 && cardVariants.every((v) => !v.anyInStock);
  const hasNoSizes =
    activeVariantSizes.length === 0 &&
    cardVariants.every((v) => v.sizes.length === 0);
  const isSelectedColorSoldOut = Boolean(
    activeVariant && (!activeVariant.anyInStock || selectableSizes.length === 0)
  );
  const isUnavailable = hasNoSizes || isSelectedColorSoldOut;
  const unavailableReason = hasNoSizes
    ? "Size not available yet"
    : isSelectedColorSoldOut
    ? "Sold out in this colour"
    : "";

  const isAllSoldOut = isProductCompletelySoldOut;

  const savedSize =
    selectedSizes[product.id] && selectableSizes.includes(selectedSizes[product.id])
      ? selectedSizes[product.id]
      : "";
  const effectiveCardSize =
    selectedCardSize && selectableSizes.includes(selectedCardSize)
      ? selectedCardSize
      : savedSize || selectableSizes[0] || "";

  const [justAdded, setJustAdded] = useState(false);
  const [cardNotice, setCardNotice] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const addedTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const handleShare = async () => {
    const result = await shareProduct({
      name: product.name,
      slug: product.id,
    });
    if (!isMountedRef.current) return;
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
    if (result === "copied") {
      setShareStatus("Link copied");
      shareTimerRef.current = window.setTimeout(() => {
        setShareStatus("");
        shareTimerRef.current = null;
      }, 2000);
    } else if (result === "unavailable") {
      setShareStatus("Sharing is not supported here");
      shareTimerRef.current = window.setTimeout(() => {
        setShareStatus("");
        shareTimerRef.current = null;
      }, 2000);
    }
  };

  const inBagCount = bag
    .filter((line) => line.productId === product.id)
    .reduce((sum, line) => sum + line.quantity, 0);

  const unavailableReasonId = `card-unavailable-${product.id}`;

  const hasDiscount = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.price
  );
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.price) / product.compareAtPrice!) * 100
      )
    : 0;

  let badgeLabel: string | null = null;
  let badgeClass = "";
  if (isAllSoldOut) {
    badgeLabel = "Sold Out";
    badgeClass = "badge-sold-out";
  } else if (hasDiscount && discountPercent > 0) {
    badgeLabel = `Sale · -${discountPercent}%`;
    badgeClass = "badge-sale";
  } else if (
    product.tags?.includes("limited-edition") ||
    product.tag?.toLowerCase().includes("limited")
  ) {
    badgeLabel = "Limited Edition";
    badgeClass = "badge-limited";
  } else if (
    product.tags?.includes("new-drop") ||
    product.tag?.toLowerCase() === "new arrival"
  ) {
    badgeLabel = "New Arrival";
    badgeClass = "badge-new";
  }

  const secondaryImage =
    product.images && product.images.length > 1 ? product.images[1] : undefined;

  return (
    <article className="product-card group">
      <div className="product-image-wrap">
        <Link
          href={`/product/${product.id}`}
          className="product-image-link"
          aria-label={`View ${product.name}`}
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`primary-photo ${
              secondaryImage ? "group-hover:opacity-0" : ""
            }`}
          />
          {secondaryImage && (
            <img
              src={secondaryImage.url}
              alt={secondaryImage.alt || product.name}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
          )}
        </Link>
        <div className="product-card-corner-stack">
          <div className="product-card-corner-actions">
            <motion.button
              whileTap={{ scale: 0.86 }}
              className={`favorite-button z-20 ${shareStatus ? "is-share-active" : ""} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]`}
              type="button"
              aria-label={`Share ${product.name}`}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                void handleShare();
              }}
            >
              <Share2 size={16} aria-hidden="true" />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.86 }}
              className={`favorite-button z-20 ${isSaved ? "is-favorite" : ""}`}
              type="button"
              aria-pressed={isSaved}
              aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                toggleFavorite(product.id);
                toast(
                  isSaved ? "Removed from wishlist" : "Saved to wishlist",
                  "info"
                );
              }}
            >
              <Heart size={16} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
            </motion.button>
          </div>
          {shareStatus && (
            <span
              role="status"
              aria-live="polite"
              className="share-status-badge"
            >
              {shareStatus}
            </span>
          )}
        </div>
      </div>

      {badgeLabel && (
        <span className={`product-badge ${badgeClass}`}>{badgeLabel}</span>
      )}

      <div className="product-info">
        <div className="min-w-0">
          <Link
            href={`/product/${product.id}`}
            className="product-name group-hover:text-[var(--blue)] transition-colors"
          >
            {product.name}
          </Link>
          <span className="product-category">{product.category}</span>
        </div>
        <div className="text-right shrink-0">
          <strong>{formatPrice(product.price)}</strong>
          {hasDiscount && (
            <span className="block text-[13px] line-through text-[var(--muted)] tabular-nums">
              {formatPrice(product.compareAtPrice!)}
            </span>
          )}
        </div>
      </div>

      {!hideSpecs && (
        <div
          className="mt-auto flex flex-col pt-1 gap-2"
          onClick={(event) => event.stopPropagation()}
        >
          {cardVariants.length > 0 && (
            <div className="space-y-1">
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label={`Colours for ${product.name}`}
              >
                {cardVariants.map((variant) => {
                  const isSelected = activeVariant?.id === variant.id;
                  const isDisabled = !variant.anyInStock;
                  return (
                    <button
                      key={variant.id || variant.color}
                      type="button"
                      disabled={isDisabled}
                      aria-disabled={isDisabled}
                      aria-pressed={isSelected}
                      aria-label={
                        isDisabled
                          ? `${variant.color}, Sold out`
                          : `Select colour ${variant.color}`
                      }
                      title={
                        isDisabled
                          ? `${variant.color} (Sold out)`
                          : variant.color
                      }
                      onClick={() => {
                        if (isDisabled) return;
                        setSelectedVariantId(variant.id);
                        const firstSize =
                          variant.sizes.find((s) => s.status !== "sold_out")?.size ??
                          "";
                        setSelectedCardSize(firstSize);
                        setCardNotice("");
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-normal transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)] ${
                        isDisabled
                          ? "border-[var(--line)] opacity-45 cursor-not-allowed line-through text-[var(--muted)]"
                          : isSelected
                          ? "border-[var(--blue)] bg-[var(--surface-2)] text-[var(--text)] cursor-pointer"
                          : "border-[var(--line)] text-[var(--muted)] hover:border-[var(--blue)] hover:text-[var(--text)] cursor-pointer"
                      }`}
                    >
                      <span
                        className="color-swatch shrink-0"
                        style={{ backgroundColor: variant.colorHex || "#0057ff" }}
                        aria-hidden="true"
                      />
                      <span className="truncate max-w-[92px]">{variant.color}</span>
                    </button>
                  );
                })}
              </div>

              {activeVariant && activeVariantSizes.length > 0 && (
                <div
                  className="flex flex-wrap items-center gap-1 pt-0.5"
                  role="group"
                  aria-label={`Sizes for ${product.name} in ${activeVariant.color}`}
                >
                  {activeVariantSizes.map((row) => {
                    const isSizeSoldOut = row.status === "sold_out";
                    const isSizeSelected =
                      !isSizeSoldOut && effectiveCardSize === row.size;
                    return (
                      <button
                        key={row.size}
                        type="button"
                        disabled={isSizeSoldOut}
                        aria-disabled={isSizeSoldOut}
                        aria-pressed={isSizeSelected}
                        onClick={() => {
                          if (isSizeSoldOut) return;
                          setSelectedCardSize(row.size);
                          setCardNotice("");
                        }}
                        className={`min-w-7 h-6 px-1.5 rounded border text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)] ${
                          isSizeSoldOut
                            ? "font-medium border-[var(--line)] text-[var(--muted)] opacity-45 line-through cursor-not-allowed"
                            : isSizeSelected
                            ? "font-semibold border-[var(--blue)] bg-[var(--blue)] text-white cursor-pointer"
                            : "font-medium border-[var(--line)] text-[var(--text)] hover:border-[var(--blue)] cursor-pointer"
                        }`}
                      >
                        {formatSizeLabel(row.size)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {isUnavailable ? (
            <div className="mt-1">
              <button
                type="button"
                disabled
                aria-disabled="true"
                aria-describedby={unavailableReasonId}
                className="quick-add w-full"
              >
                <span>{unavailableReason}</span>
              </button>
              <span id={unavailableReasonId} className="sr-only">
                {unavailableReason}
              </span>
            </div>
          ) : (
            <div className="product-card-actions">
              <button
                type="button"
                className="quick-add focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                aria-label={`Add ${product.name} to bag`}
                onClick={() => {
                  const chosenColor = activeVariant?.color?.trim() || "";
                  if (!chosenColor) {
                    setCardNotice("Please select a colour first");
                    return;
                  }
                  if (!effectiveCardSize) {
                    navigate(`/product/${product.id}?focus=size`);
                    return;
                  }
                  setCardNotice("");
                  addToBag(product.id, effectiveCardSize, 1, chosenColor, {
                    openDrawer: true,
                  });
                  setJustAdded(true);
                  if (addedTimerRef.current !== null) {
                    window.clearTimeout(addedTimerRef.current);
                  }
                  addedTimerRef.current = window.setTimeout(() => {
                    setJustAdded(false);
                    addedTimerRef.current = null;
                  }, 1200);
                }}
              >
                <span className="truncate">
                  {justAdded
                    ? "Added"
                    : inBagCount > 0
                    ? `Add to bag (${inBagCount})`
                    : "Add to bag"}
                </span>
                {justAdded && <Check size={15} className="shrink-0" aria-hidden="true" />}
              </button>
              <button
                type="button"
                className="buy-now focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                aria-label={`Buy ${product.name} now`}
                onClick={() => {
                  const chosenColor = activeVariant?.color?.trim() || "";
                  if (!chosenColor) {
                    setCardNotice("Please select a colour first");
                    return;
                  }
                  if (!effectiveCardSize) {
                    navigate(`/product/${product.id}?focus=size`);
                    return;
                  }
                  addToBag(product.id, effectiveCardSize, 1, chosenColor);
                  navigate("/address");
                }}
              >
                Buy now
              </button>
            </div>
          )}

          {cardNotice && (
            <p
              role="status"
              className="mt-1.5 text-[12px] font-normal text-[var(--muted)]"
            >
              {cardNotice}
            </p>
          )}
        </div>
      )}
    </article>
  );
}

export function ProductRail({
  items,
  title = "New arrivals",
  eyebrow,
  href = "/collections",
  id = "new-arrivals",
  hideSpecs = false,
  hideHeading = false,
}: {
  items?: Product[];
  title?: string;
  eyebrow?: string;
  href?: string;
  id?: string;
  hideSpecs?: boolean;
  hideHeading?: boolean;
}) {
  const { catalogProducts } = useStore();
  const displayItems =
    items ??
    (catalogProducts.length > 0 ? catalogProducts : products).slice(0, 4);

  const gridClass =
    displayItems.length <= 3
      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
      : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6";

  return (
    <section
      className="section-shell arrivals-section"
      id={id}
      aria-label={hideHeading ? title : undefined}
    >
      {!hideHeading && (
        <ScrollReveal>
          <div className="section-heading">
            <div>
              {eyebrow && <span className="eyebrow">{eyebrow}</span>}
              <h2>{title}</h2>
            </div>
            <Link href={href} className="text-link group">
              <span>Shop all</span>
              <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </ScrollReveal>
      )}
      <StaggerGrid className={gridClass}>
        {displayItems.map((product) => (
          <StaggerItem key={product.id}>
            <ProductCard product={product} hideSpecs={hideSpecs} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </section>
  );
}

export function Footer({
  extraBottomPadding = false,
}: {
  extraBottomPadding?: boolean;
}) {
  const scrollToTop = () => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <footer
      className={`site-footer-electric normal-case relative z-[1] w-full bg-[#0057ff] text-white px-4 sm:px-8 lg:px-16 pt-12 sm:pt-14 ${
        extraBottomPadding
          ? "pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-24"
          : "pb-8"
      }`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-10">
          {/* Brand & Direct Contact */}
          <div className="md:col-span-5 space-y-4">
            <Link
              href="/"
              className="brand-logo-link footer-brand-logo inline-flex flex-col !items-start gap-1.5"
              aria-label="主人公 文化 — main character cultr Home"
            >
              <span className="brand-wordmark brand-ja text-white" lang="ja">
                主人公 文化
              </span>
              <span className="shop-name-en block text-[10px] sm:text-xs leading-none tracking-[0.05em] text-white/95 whitespace-nowrap">
                main character cultr
              </span>
            </Link>
            <p className="text-sm text-white/90 max-w-sm leading-relaxed m-0 font-normal">
              Wear the point of view. Considered silhouettes, heavyweight fabrics, and everyday essentials from Coimbatore.
            </p>
            <div className="flex flex-col gap-2 pt-1 text-sm text-white">
              <a
                href="mailto:maincharacterculture@gmail.com"
                className="inline-flex items-center gap-2 text-white hover:opacity-80 underline-offset-4 hover:underline w-fit transition-opacity"
              >
                <Mail size={15} aria-hidden="true" className="shrink-0 text-white" />
                <span>maincharacterculture@gmail.com</span>
              </a>
              <a
                href="tel:+919597659446"
                className="inline-flex items-center gap-2 text-white hover:opacity-80 underline-offset-4 hover:underline w-fit transition-opacity"
              >
                <Phone size={15} aria-hidden="true" className="shrink-0 text-white" />
                <span>+91 95976 59446</span>
              </a>
            </div>
          </div>

          {/* Shop Navigation */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-white m-0">
              Shop
            </h3>
            <ul className="m-0 p-0 list-none space-y-2.5 text-sm font-normal text-white/95">
              <li>
                <Link href="/" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/collections" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Shop all
                </Link>
              </li>
              <li>
                <Link href="/account" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Account
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link href="/contacts" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Info & Legal */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-white m-0">
              Info &amp; Legal
            </h3>
            <ul className="m-0 p-0 list-none space-y-2.5 text-sm font-normal text-white/95">
              <li>
                <Link href="/shipping-policy" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Shipping policy
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Refund and replacement policy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Privacy policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Terms and conditions
                </Link>
              </li>
            </ul>
          </div>

          {/* Connect */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-white m-0">
              Connect
            </h3>
            <ul className="m-0 p-0 list-none space-y-2.5 text-sm font-normal text-white/95">
              <li>
                <a
                  href="https://wa.me/919597659446"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity"
                >
                  WhatsApp
                </a>
              </li>
              <li>
                <Link href="/contacts" className="text-white hover:opacity-80 hover:underline underline-offset-4 transition-opacity">
                  Coimbatore Studio
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/25 pt-5 flex flex-wrap items-center justify-between gap-3 text-xs text-white/90">
          <span>
            © 2026 <span className="brand-ja" lang="ja">主人公 文化</span> ·{" "}
            <span className="shop-name-en">main character cultr</span>
          </span>
          <button
            type="button"
            onClick={scrollToTop}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:opacity-80 bg-transparent border-0 p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded transition-opacity"
          >
            <span>Back to top</span>
            <ArrowUp size={14} aria-hidden="true" className="text-white" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export function StoreLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const cleanPath = location.replace(/\/$/, "") || "/";
  const isContactsPage = cleanPath === "/contacts";
  const {
    bag,
    bagDrawerOpen,
    closeBagDrawer,
    catalogProducts,
    setQuantity,
    removeFromBag,
  } = useStore();

  useEffect(() => {
    const clean = location.replace(/\/$/, "") || "/";
    if (clean === "/") {
      document.title = "main character cultr | Clothing store in Coimbatore";
    } else if (clean === "/collections") {
      document.title = "Collections — main character cultr";
    } else if (clean === "/bag") {
      document.title = "Your Bag — main character cultr";
    } else if (clean === "/wishlist") {
      document.title = "Wishlist — main character cultr";
    } else if (clean === "/account") {
      document.title = "Account — main character cultr";
    } else if (clean === "/contacts") {
      document.title = "Contact us | main character cultr";
    } else if (clean === "/address") {
      document.title = "Delivery Address — main character cultr";
    } else if (clean === "/confirm") {
      document.title = "Confirm Order — main character cultr";
    } else if (clean === "/payments") {
      document.title = "Payment — main character cultr";
    } else if (!clean.startsWith("/product/") && !clean.startsWith("/shop/") && !clean.startsWith("/limited/")) {
      document.title = "主人公 文化 — main character cultr";
    }
  }, [location]);

  useEffect(() => {
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);

  return (
    <div className="store-layout-shell relative min-h-screen flex flex-col">
      <ScrollProgressBar />
      <Navbar />
      <main className="relative z-[1] page-enter flex-1">{children}</main>
      <Footer extraBottomPadding={isContactsPage} />
      <BagDrawer
        isOpen={bagDrawerOpen}
        onClose={closeBagDrawer}
        bag={bag}
        catalogProducts={catalogProducts}
        fallbackProducts={products}
        maxQuantity={MAX_BAG_QUANTITY}
        onUpdateQuantity={setQuantity}
        onRemove={removeFromBag}
      />
      {isContactsPage && <FloatingWhatsAppButton />}
      <MobileBottomNav />
    </div>
  );
}
