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
import { ArrowRight, Check, Heart } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import TiltedCard from "@/components/TiltedCard";
import { ScrollProgressBar, ScrollReveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";
import { Navbar } from "@/components/layout/Navbar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { trpc } from "@/lib/trpc";
import { devProducts } from "./devProducts";
import {
  DEFAULT_CARE_INSTRUCTIONS,
  DEFAULT_REPLACEMENT_POLICY,
  DEFAULT_RETURN_POLICY,
} from "./policies";

export type ProductStockStatus = "in_stock" | "low_stock" | "sold_out";

export type ProductSizeStock = {
  size: string;
  stock: number;
  status: ProductStockStatus;
};

export type CatalogCategorySlug =
  | "jeans"
  | "other-bottoms"
  | "shirt"
  | "t-shirt"
  | "jersey"
  | "jacket"
  | "accessories"
  | "knitwear";

export type CatalogTagSlug =
  | "new-drop"
  | "flash-sale"
  | "limited-edition"
  | "bestseller";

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
  image: string;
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

export function mapCatalogCategoryLabel(category: CatalogCategorySlug): string {
  switch (category) {
    case "jeans":
    case "other-bottoms":
      return "Bottoms";
    case "shirt":
      return "Shirts";
    case "t-shirt":
      return "T-shirts";
    case "jersey":
      return "Jerseys";
    case "jacket":
      return "Outerwear";
    case "knitwear":
      return "Knitwear";
    case "accessories":
      return "Accessories";
  }
}

export function mapCatalogTagLabel(tag?: CatalogTagSlug): string | undefined {
  switch (tag) {
    case "new-drop":
      return "New arrival";
    case "flash-sale":
      return "Flash sale";
    case "limited-edition":
      return "Limited";
    case "bestseller":
      return "Bestseller";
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
    image: primaryImage,
    tone: "#edf4ff",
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
  { id: "blue-hour-shirt", name: "Blue Hour Shirt", category: "Shirts", price: 3490, color: "Electric blue", colorHex: "#0057ff", sizes: ["XS", "S", "M", "L", "XL"], image: "/images/main-character-2.webp", tone: "#e8f0ff", tag: "New arrival", description: "A crisp, oversized cotton shirt with a relaxed line and a little more point of view." },
  { id: "after-hours-tee", name: "After Hours Tee", category: "T-shirts", price: 2190, color: "Ice white", colorHex: "#e6e9ee", sizes: ["XS", "S", "M", "L", "XL"], image: "/images/main-character-3.webp", tone: "#f2f3f4", tag: "Bestseller", description: "Heavyweight organic cotton, cut boxy and finished with a clean, considered silhouette." },
  { id: "still-frame-bomber", name: "Still Frame Bomber", category: "Outerwear", price: 8990, color: "Ink black", colorHex: "#0b0f1a", sizes: ["S", "M", "L", "XL"], image: "/images/main-character-4.webp", tone: "#e7e9ed", tag: "Limited", description: "A softly structured bomber with silver hardware and enough room for a second layer." },
  { id: "off-script-denim", name: "Off Script Denim", category: "Bottoms", price: 6290, color: "Washed blue", colorHex: "#7896c9", sizes: ["XS", "S", "M", "L", "XL"], image: "/images/denim.jpg", tone: "#eaf0f8", description: "Easy straight-leg denim with a lived-in wash and a clean, modern finish." },
  { id: "soft-focus-knit", name: "Soft Focus Knit", category: "Knitwear", price: 5490, compareAtPrice: 6490, color: "Platinum", colorHex: "#c9ced6", sizes: ["XS", "S", "M", "L"], image: "/images/knit.jpg", tone: "#eceff3", tag: "Flash sale", description: "A relaxed knit with a soft hand-feel, made for the days that run into evenings." },
  { id: "main-character-cap", name: "主人公 キャップ", category: "Accessories", price: 1890, color: "Deep blue", colorHex: "#0033b3", sizes: ["One size"], image: "/images/cap.jpg", tone: "#e8efff", description: "A low-profile cotton cap with an easy curve and an adjustable back." },
  { id: "daylight-layer", name: "Daylight Layer", category: "T-shirts", price: 2590, compareAtPrice: 3290, color: "Sky glow", colorHex: "#00aeff", sizes: ["XS", "S", "M", "L", "XL"], image: "/images/tee.jpg", tone: "#e8f4ff", tag: "Flash sale", description: "A lighter-weight everyday layer in a quietly vivid shade of blue." },
  { id: "city-lights-jacket", name: "City Lights Jacket", category: "Outerwear", price: 10990, color: "Steel", colorHex: "#8a93a0", sizes: ["S", "M", "L", "XL"], image: "/images/jacket.jpg", tone: "#e8eaed", tag: "New arrival", description: "A clean, city-ready layer with a generous cut and thoughtful utility details." },
];

export const products: Product[] = import.meta.env.DEV
  ? [...baseProducts, ...devProducts]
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

type CartSizeCode = "XS" | "S" | "M" | "L" | "XL" | "XXL" | "ONE";

function normalizeCartSize(size: string): CartSizeCode | null {
  const trimmed = size.trim();
  if (!trimmed) return null;
  const normalized =
    trimmed.toLowerCase() === "one size" ? "ONE" : trimmed.toUpperCase();
  if (
    normalized === "XS" ||
    normalized === "S" ||
    normalized === "M" ||
    normalized === "L" ||
    normalized === "XL" ||
    normalized === "XXL" ||
    normalized === "ONE"
  ) {
    return normalized;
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

type StoreContextValue = {
  bag: BagLine[];
  addToBag: (id: string, size: string, quantity?: number, color?: string) => void;
  setQuantity: (id: string, size: string, quantity: number, color?: string) => void;
  removeFromBag: (id: string, size: string, color?: string) => void;
  clearBag: () => void;
  checkoutAddress: CheckoutAddress | null;
  setCheckoutAddress: (address: CheckoutAddress | null) => void;
  selectedSizes: Record<string, string>;
  setSelectedSize: (id: string, size: string) => void;
  catalogProducts: Product[];
  catalogLoading: boolean;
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

  const addToBag = (productId: string, size: string, quantity = 1, color?: string) => {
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
      toast(
        hitLimit
          ? `Maximum quantity (${MAX_BAG_QUANTITY}) reached for this item`
          : "Added to your bag",
        hitLimit ? "info" : "success"
      );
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
      (item) => item.productId === productId && item.size === sizeCode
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

    addItemMutation.mutate(
      { slug: productId, size: sizeCode, quantity: safeDelta },
      {
        onSuccess: (data) => {
          utils.cart.get.setData(undefined, data);
          toast(
            hitLimit
              ? `Maximum quantity (${MAX_BAG_QUANTITY}) reached for this item`
              : "Added to your bag",
            hitLimit ? "info" : "success"
          );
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

    const previous = utils.cart.get.getData(undefined);
    const currentItems = previous?.items ?? [];
    utils.cart.get.setData(undefined, {
      items: currentItems.map((item) =>
        item.productId === productId && item.size === sizeCode
          ? { ...item, quantity: nextQty }
          : item
      ),
    });

    updateQuantityMutation.mutate(
      { slug: productId, size: sizeCode, quantity: nextQty },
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

    const previous = utils.cart.get.getData(undefined);
    const currentItems = previous?.items ?? [];
    utils.cart.get.setData(undefined, {
      items: currentItems.filter(
        (item) => !(item.productId === productId && item.size === sizeCode)
      ),
    });

    removeItemMutation.mutate(
      { slug: productId, size: sizeCode },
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
      setQuantity,
      removeFromBag,
      clearBag,
      checkoutAddress,
      setCheckoutAddress,
      selectedSizes,
      setSelectedSize,
      catalogProducts,
      catalogLoading: catalogQuery.isPending,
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
      checkoutAddress,
      catalogProducts,
      catalogQuery.isPending,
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

export function ProductCard({ product }: { product: Product }) {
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

  const hasNoSizes = resolvedSizeStocks
    ? resolvedSizeStocks.length === 0
    : product.sizes.length === 0;
  const selectableSizes = resolvedSizeStocks
    ? resolvedSizeStocks
        .filter((row) => row.status !== "sold_out")
        .map((row) => row.size)
    : product.sizes;
  const isAllSoldOut = Boolean(
    resolvedSizeStocks && resolvedSizeStocks.length > 0 && selectableSizes.length === 0
  );
  const isUnavailable = hasNoSizes || isAllSoldOut;
  const unavailableReason = hasNoSizes
    ? "Size not available yet"
    : isAllSoldOut
    ? "This product is sold out"
    : "";

  const savedSize =
    selectedSizes[product.id] && selectableSizes.includes(selectedSizes[product.id])
      ? selectedSizes[product.id]
      : "";
  const quickSize =
    savedSize ||
    (selectableSizes.includes("M") ? "M" : selectableSizes[0] ?? "");
  const totalSizeCount = resolvedSizeStocks
    ? resolvedSizeStocks.length
    : product.sizes.length;
  const buyNowSize =
    savedSize ||
    (totalSizeCount === 1 && selectableSizes.length === 1
      ? selectableSizes[0]
      : "");

  const [justAdded, setJustAdded] = useState(false);
  const [cardNotice, setCardNotice] = useState("");
  const addedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  const inBagCount = bag
    .filter((line) => line.productId === product.id)
    .reduce((sum, line) => sum + line.quantity, 0);

  const unavailableReasonId = `card-unavailable-${product.id}`;

  return (
    <motion.article
      whileHover={{ y: -6 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="product-card group"
    >
      <div className="product-image-wrap">
        <Link
          href={`/product/${product.id}`}
          className="product-image-link z-0 isolate"
          aria-label={`View ${product.name}`}
        >
          <TiltedCard
            imageSrc={product.image}
            altText={product.name}
            containerWidth="100%"
            containerHeight="100%"
            imageWidth="100%"
            imageHeight="100%"
            radius={12}
            rotateAmplitude={5}
            glare={0.2}
            scaleOnHover={1.03}
            showTooltip={false}
            intro={false}
            gyroscope={false}
          />
        </Link>
        {isAllSoldOut ? (
          <span className="product-tag">Sold out</span>
        ) : product.tag ? (
          <span className="product-tag">{product.tag}</span>
        ) : null}
        <motion.button
          whileTap={{ scale: 0.82 }}
          className={`favorite-button z-20 ${isSaved ? "is-favorite" : ""}`}
          type="button"
          aria-pressed={isSaved}
          aria-label={isSaved ? "Remove from saved pieces" : "Save piece"}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            toggleFavorite(product.id);
            toast(
              isSaved ? "Removed from saved pieces" : "Saved for later",
              "info"
            );
          }}
        >
          <Heart size={16} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" />
        </motion.button>
      </div>
      <div className="product-info">
        <div className="min-w-0">
          <Link href={`/product/${product.id}`} className="product-name truncate group-hover:text-[#0057ff] dark:group-hover:text-[#6cb8ff] transition-colors">
            {product.name}
          </Link>
          <span className="product-category">{product.category}</span>
        </div>
        <div className="text-right shrink-0">
          <strong>{formatPrice(product.price)}</strong>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="block text-[10px] line-through text-[var(--muted)]">
              {formatPrice(product.compareAtPrice)}
            </span>
          )}
        </div>
      </div>
      <div className="swatch-line">
        <span className="color-swatch" style={{ backgroundColor: product.colorHex }} />
        <span className="truncate">{product.color}</span>
        <span className="product-sizes">
          {isAllSoldOut
            ? "Sold out"
            : hasNoSizes
            ? "No sizes"
            : selectableSizes.length === 1 && selectableSizes[0] === "ONE"
            ? "One size"
            : selectableSizes.map(formatSizeLabel).join(" · ")}
        </span>
      </div>
      <div
        className="product-card-actions"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          disabled={isUnavailable}
          aria-disabled={isUnavailable}
          aria-describedby={isUnavailable ? unavailableReasonId : undefined}
          className="quick-add focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          aria-label={
            isUnavailable
              ? `${product.name} — ${unavailableReason}`
              : `Add ${product.name} to bag`
          }
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (isUnavailable) return;
            if (!quickSize) {
              setCardNotice("Choose a size");
              return;
            }
            if (!product.color?.trim()) {
              setCardNotice("Choose a color");
              return;
            }
            setCardNotice("");
            addToBag(product.id, quickSize, 1, product.color);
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
            {isAllSoldOut
              ? "Sold out"
              : hasNoSizes
              ? "Unavailable"
              : justAdded
              ? "Added to bag"
              : inBagCount > 0
              ? `Add to bag · ${formatSizeLabel(quickSize)} (${inBagCount})`
              : quickSize
              ? `Add to bag · ${formatSizeLabel(quickSize)}`
              : "Add to bag"}
          </span>
          {!isUnavailable &&
            (justAdded ? (
              <Check size={14} className="shrink-0" aria-hidden="true" />
            ) : (
              <span className="quick-add-plus shrink-0" aria-hidden="true">+</span>
            ))}
        </button>
        <button
          type="button"
          disabled={isUnavailable}
          aria-disabled={isUnavailable}
          aria-describedby={isUnavailable ? unavailableReasonId : undefined}
          className="buy-now focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          aria-label={`Buy ${product.name} now`}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (isUnavailable) return;
            if (totalSizeCount > 0 && !buyNowSize) {
              navigate(`/product/${product.id}?focus=size`);
              return;
            }
            addToBag(product.id, buyNowSize || "ONE", 1, product.color);
            navigate("/address");
          }}
        >
          Buy now
        </button>
      </div>
      {(isUnavailable || cardNotice) && (
        <p
          id={isUnavailable ? unavailableReasonId : undefined}
          role="status"
          className="mt-1.5 px-1 text-[11px] font-medium text-[var(--muted)]"
        >
          {isUnavailable ? unavailableReason : cardNotice}
        </p>
      )}
      <div
        className="product-card-accordion"
        onClick={(event) => event.stopPropagation()}
      >
        <Accordion type="single" collapsible className="accordion w-full flex flex-col">
          <AccordionItem value="description">
            <AccordionTrigger>
              Product description
            </AccordionTrigger>
            <AccordionContent>
              <p className="m-0 break-words">
                {product.description || "Open the product page to view full description and fit details."}
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="care">
            <AccordionTrigger>
              Product care
            </AccordionTrigger>
            <AccordionContent>
              {product.careInstructions && product.careInstructions.length > 0 ? (
                <ul className="m-0 list-disc pl-4 space-y-0.5 break-words">
                  {product.careInstructions.map((instruction, index) => (
                    <li key={index}>{instruction}</li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 break-words">{DEFAULT_CARE_INSTRUCTIONS}</p>
              )}
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="replacement">
            <AccordionTrigger>
              Replacement policy
            </AccordionTrigger>
            <AccordionContent>
              <p className="m-0 break-words">
                {product.replacementPolicy || DEFAULT_REPLACEMENT_POLICY}
              </p>
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="return">
            <AccordionTrigger>
              Return policy
            </AccordionTrigger>
            <AccordionContent>
              <p className="m-0 break-words">
                {product.returnPolicy || DEFAULT_RETURN_POLICY}
              </p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </motion.article>
  );
}

export function ProductRail({
  items = products.slice(0, 4),
  title = "New arrivals",
  eyebrow = "JUST LANDED",
  href = "/collections",
}: {
  items?: Product[];
  title?: string;
  eyebrow?: string;
  href?: string;
}) {
  return (
    <section className="section-shell arrivals-section" id="new-arrivals">
      <ScrollReveal>
        <div className="section-heading">
          <div>
            <span className="eyebrow">{eyebrow}</span>
            <h2>{title}</h2>
          </div>
          <Link href={href} className="text-link group">
            <span>Shop all</span>
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </ScrollReveal>
      <StaggerGrid className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {items.map((product) => (
          <StaggerItem key={product.id}>
            <ProductCard product={product} />
          </StaggerItem>
        ))}
      </StaggerGrid>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-gradient-to-br from-[#002b99] via-[#0057ff] to-[#0094ff] text-white px-4 sm:px-8 lg:px-16 pt-12 pb-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/15 blur-3xl"
      />
      <div className="relative z-10 max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-8 pb-10">
          <div>
            <Link
              href="/"
              className="brand-logo-link footer-brand-logo inline-flex items-center gap-2.5"
              aria-label="主人公 ホーム"
            >
              <span className="brand-wordmark" lang="ja">主人公</span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-[0.2em] uppercase bg-white/15 backdrop-blur-md border border-white/25 text-white">
                STUDIO
              </span>
            </Link>
            <p className="text-xs sm:text-sm text-white/80 mt-3 font-medium">
              Wear the point of view.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-10 gap-y-3 text-xs sm:text-sm font-semibold text-white/90">
            <Link href="/collections" className="hover:text-white transition-colors">
              Shop all
            </Link>
            <Link href="/account" className="hover:text-white transition-colors">
              Your account
            </Link>
            <a href="/#flagship" className="hover:text-white transition-colors">
              Find us
            </a>
            <a href="mailto:hello@maincharacter.example" className="hover:text-white transition-colors">
              Get in touch
            </a>
          </div>
        </div>
        <div className="border-t border-white/20 pt-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-white/75 tracking-wide">
          <span>© 2026 主人公 Studio</span>
          <span>Made for your own plot.</span>
        </div>
      </div>
    </footer>
  );
}

export function StoreLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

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
    <div className="min-h-screen flex flex-col">
      <ScrollProgressBar />
      <Navbar />
      <main className="relative page-enter flex-1">{children}</main>
      <Footer />
    </div>
  );
}
