import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Link, useLocation, useParams, useSearch } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import {
  formatSizeLabel,
  mapCatalogListItemToProduct,
  ProductCard,
  useStore,
  type CatalogCategorySlug,
  type CatalogTagSlug,
  type Product,
} from "@/store/Storefront";
import {
  availabilityOptions,
  categories as defaultCategories,
  colors as defaultColors,
  FilterPanel,
  PRICE_MAX,
  sizes as defaultSizes,
  sortOptions,
  type AvailabilityFilter,
} from "@/components/FilterPanel";
import { ScrollReveal, StaggerGrid, StaggerItem } from "@/components/MotionPrimitives";

const CATEGORY_BAR_LINKS = [
  { label: "All", href: "/collections", slug: "" },
  { label: "Shirts", href: "/shop/shirts", slug: "shirts" },
  { label: "Shackets", href: "/shop/shackets", slug: "shackets" },
  { label: "T-Shirts", href: "/shop/t-shirts", slug: "t-shirts" },
  { label: "Jerseys", href: "/shop/jerseys", slug: "jerseys" },
  { label: "Denim", href: "/shop/denim", slug: "denim" },
  { label: "Trousers", href: "/shop/trousers", slug: "trousers" },
  { label: "Outerwear", href: "/shop/outerwear", slug: "outerwear" },
  { label: "Hoodies", href: "/shop/hoodies", slug: "hoodies" },
  { label: "Accessories", href: "/shop/accessories", slug: "accessories" },
];

function routeSlugToCatalogCategory(slug?: string): CatalogCategorySlug | undefined {
  if (!slug) return undefined;
  switch (slug.toLowerCase()) {
    case "jeans":
    case "denim":
      return "jeans";
    case "other-bottoms":
    case "trousers":
      return "other-bottoms";
    case "shirts":
    case "shirt":
      return "shirt";
    case "t-shirts":
    case "tshirts":
    case "tees":
    case "t-shirt":
      return "t-shirt";
    case "jerseys":
    case "jersey":
      return "jersey";
    case "jackets":
    case "jacket":
    case "outerwear":
      return "jacket";
    case "shacket":
    case "shackets":
      return "shacket";
    case "knitwear":
    case "hoodies":
    case "hoodie":
      return "knitwear";
    case "accessories":
      return "accessories";
    default:
      return undefined;
  }
}

function routeSlugToCatalogTag(slug?: string): CatalogTagSlug | undefined {
  if (!slug) return undefined;
  switch (slug.toLowerCase()) {
    case "new-drops":
    case "new-drop":
      return "new-drop";
    case "editions":
    case "limited-edition":
      return "limited-edition";
    case "flash-sale":
      return "flash-sale";
    case "bestseller":
      return "bestseller";
    default:
      return undefined;
  }
}

function matchCategorySlug(slug: string, product: Product): boolean {
  const s = slug.toLowerCase();
  switch (s) {
    case "jeans":
    case "denim":
      return (
        product.categorySlug === "jeans" ||
        product.category.toLowerCase() === "denim" ||
        (product.category.toLowerCase() === "bottoms" && /denim|jean/i.test(product.name))
      );
    case "other-bottoms":
    case "trousers":
      return (
        product.categorySlug === "other-bottoms" ||
        product.category.toLowerCase() === "trousers" ||
        (product.category.toLowerCase() === "bottoms" && !/denim|jean/i.test(product.name))
      );
    case "bottoms":
      return (
        product.category.toLowerCase() === "bottoms" ||
        product.category.toLowerCase() === "denim" ||
        product.category.toLowerCase() === "trousers"
      );
    case "shirts":
      return product.category.toLowerCase() === "shirts";
    case "t-shirts":
    case "tshirts":
    case "tees":
      return product.category.toLowerCase() === "t-shirts";
    case "jerseys":
      return /jersey/i.test(product.name) || /jersey/i.test(product.category);
    case "jackets":
    case "outerwear":
      return product.category.toLowerCase() === "outerwear";
    case "shacket":
    case "shackets":
      return (
        product.categorySlug === "shacket" ||
        product.category.toLowerCase() === "shackets"
      );
    case "accessories":
      return product.category.toLowerCase() === "accessories";
    case "knitwear":
    case "hoodies":
    case "hoodie":
      return (
        product.categorySlug === "knitwear" ||
        product.category.toLowerCase() === "hoodies" ||
        product.category.toLowerCase() === "knitwear"
      );
    default:
      return product.category.toLowerCase() === s;
  }
}

function matchTagSlug(tagSlug: string, product: Product): boolean {
  const s = tagSlug.toLowerCase();
  switch (s) {
    case "all":
      return true;
    case "new-drops":
      return (
        Boolean(product.tags?.includes("new-drop")) ||
        product.tag?.toLowerCase() === "new arrival"
      );
    case "editions":
      return (
        Boolean(product.tags?.includes("limited-edition")) ||
        product.tag?.toLowerCase() === "limited"
      );
    case "flash-sale":
      return (
        Boolean(product.tags?.includes("flash-sale")) ||
        product.tag?.toLowerCase() === "flash sale" ||
        Boolean(product.compareAtPrice && product.compareAtPrice > product.price)
      );
    default:
      return product.tag?.toLowerCase() === s;
  }
}

function isProductSoldOut(product: Product): boolean {
  if (product.sizeStocks && product.sizeStocks.length > 0) {
    return product.sizeStocks.every((row) => row.status === "sold_out");
  }
  return product.sizes.length === 0;
}

function normalizeAvailabilityParam(raw: string | null): AvailabilityFilter {
  if (raw === "in-stock" || raw === "sold-out") return raw;
  return "all";
}

function normalizeColorParam(raw: string | null): string {
  if (!raw) return "";
  return raw.toLowerCase() === "electric" ? "Electric blue" : raw;
}

export default function Collections() {
  const [location, navigate] = useLocation();
  const searchString = useSearch();
  const routeParams = useParams<{ category?: string; tag?: string }>();
  const pathnameOnly = location.split("?")[0] ?? "";
  const routeCategorySlug =
    routeParams?.category ?? pathnameOnly.match(/^\/shop\/([^/?#]+)/)?.[1];
  const routeTagSlug =
    routeParams?.tag ?? pathnameOnly.match(/^\/limited\/([^/?#]+)/)?.[1];

  const utils = trpc.useUtils();
  const { catalogProducts: storeCatalogProducts } = useStore();
  const queryCategory = routeSlugToCatalogCategory(routeCategorySlug);
  const queryTag = routeSlugToCatalogTag(routeTagSlug);
  const catalogQuery = trpc.catalog.listProducts.useQuery(
    { category: queryCategory, tag: queryTag, limit: 100 },
    { retry: false, refetchOnWindowFocus: false, staleTime: 0 }
  );

  const products = useMemo(() => {
    if (catalogQuery.data) {
      return catalogQuery.data.map(mapCatalogListItemToProduct);
    }
    return storeCatalogProducts;
  }, [catalogQuery.data, storeCatalogProducts]);

  const priceCeiling = useMemo(
    () => Math.max(PRICE_MAX, ...products.map((p) => p.price)),
    [products]
  );

  const initialParams = new URLSearchParams(searchString || "");
  const [category, setCategory] = useState(initialParams.get("category") || "");
  const [size, setSize] = useState(initialParams.get("size") || "");
  const [color, setColor] = useState(normalizeColorParam(initialParams.get("color")));
  const [availability, setAvailability] = useState<AvailabilityFilter>(
    normalizeAvailabilityParam(initialParams.get("availability"))
  );
  const [maxPrice, setMaxPrice] = useState(
    initialParams.get("price") ? Number(initialParams.get("price")) : PRICE_MAX
  );
  const [query, setQuery] = useState(initialParams.get("q") || "");
  const [sort, setSort] = useState(initialParams.get("sort") || "featured");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [isSwitchingCategory, setIsSwitchingCategory] = useState(false);
  const pendingTimer = useRef<number | null>(null);
  const switchTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pendingTimer.current !== null) window.clearTimeout(pendingTimer.current);
      if (switchTimer.current !== null) window.clearTimeout(switchTimer.current);
    };
  }, []);

  const triggerCategoryReload = () => {
    if (switchTimer.current !== null) window.clearTimeout(switchTimer.current);
    setIsSwitchingCategory(true);
    switchTimer.current = window.setTimeout(() => {
      setIsSwitchingCategory(false);
      switchTimer.current = null;
    }, 220);
  };

  // Sync filter state and automatically refetch category products whenever route changes
  useEffect(() => {
    const currentParams = new URLSearchParams(searchString || "");
    setCategory(routeCategorySlug ? "" : currentParams.get("category") || "");
    setSize(currentParams.get("size") || "");
    setColor(normalizeColorParam(currentParams.get("color")));
    setAvailability(normalizeAvailabilityParam(currentParams.get("availability")));
    setMaxPrice(
      currentParams.get("price") ? Number(currentParams.get("price")) : priceCeiling
    );
    setQuery(currentParams.get("q") || "");
    setSort(currentParams.get("sort") || "featured");
  }, [location, searchString, routeCategorySlug, routeTagSlug, priceCeiling]);

  useEffect(() => {
    triggerCategoryReload();
    void catalogQuery.refetch();
    // Refetch automatically whenever route category or tag changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeCategorySlug, routeTagSlug]);

  const showLoadingBriefly = () => {
    if (pendingTimer.current !== null) window.clearTimeout(pendingTimer.current);
    setPending(true);
    pendingTimer.current = window.setTimeout(() => {
      setPending(false);
      pendingTimer.current = null;
    }, 150);
  };

  const changed = (setter: (value: string) => void, value: string) => {
    setter(value);
    showLoadingBriefly();
  };

  // Scope products by route slug + category first so filters adapt dynamically
  const categoryScopedProducts = useMemo(() => {
    return products.filter((product) => {
      if (routeCategorySlug && !matchCategorySlug(routeCategorySlug, product)) {
        return false;
      }
      if (routeTagSlug && !matchTagSlug(routeTagSlug, product)) {
        return false;
      }
      if (!routeCategorySlug && category && product.category.toLowerCase() !== category.toLowerCase()) {
        return false;
      }
      return true;
    });
  }, [products, routeCategorySlug, routeTagSlug, category]);

  // Dynamic context-aware options derived from active category/collection
  const availableCategories = useMemo(() => {
    const scope = products.filter((p) => {
      if (routeTagSlug && !matchTagSlug(routeTagSlug, p)) return false;
      return true;
    });
    const present = new Set(scope.map((p) => p.category));
    const ordered = defaultCategories.filter((c) => present.has(c));
    return ordered.length ? ordered : defaultCategories;
  }, [products, routeTagSlug]);

  const availableSizes = useMemo(() => {
    const present = new Set<string>();
    categoryScopedProducts.forEach((p) =>
      p.sizes.forEach((s) => present.add(formatSizeLabel(s)))
    );
    const ordered = defaultSizes.filter((s) => present.has(s));
    return ordered.length ? ordered : defaultSizes;
  }, [categoryScopedProducts]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    categoryScopedProducts.forEach((p) => {
      if (!map.has(p.color)) map.set(p.color, p.colorHex);
    });
    if (!map.size) return defaultColors;
    const fromDefaults = defaultColors.filter((c) => map.has(c.name));
    const extras = Array.from(map.entries())
      .filter(([name]) => !defaultColors.some((d) => d.name === name))
      .map(([name, hex]) => ({ name, hex }));
    return [...fromDefaults, ...extras];
  }, [categoryScopedProducts]);

  // Reset incompatible size/color when category scope changes (never while loading)
  useEffect(() => {
    if (catalogQuery.isPending || products.length === 0) return;
    if (size && !availableSizes.includes(size)) {
      setSize("");
    }
    if (
      color &&
      !availableColors.some((c) => c.name.toLowerCase() === color.toLowerCase())
    ) {
      setColor("");
    }
  }, [catalogQuery.isPending, products.length, availableSizes, availableColors, size, color]);

  const filtered = useMemo(() => {
    let list = categoryScopedProducts.filter((product) => {
      if (
        size &&
        !product.sizes.some((s) => s === size || formatSizeLabel(s) === size)
      ) {
        return false;
      }
      if (color && product.color.toLowerCase() !== color.toLowerCase()) {
        return false;
      }
      if (availability === "in-stock" && isProductSoldOut(product)) {
        return false;
      }
      if (availability === "sold-out" && !isProductSoldOut(product)) {
        return false;
      }
      if (product.price > maxPrice) {
        return false;
      }
      if (
        query &&
        !`${product.name} ${product.category} ${product.color}`
          .toLowerCase()
          .includes(query.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    if (sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "new")
      list = [...list].sort((a, b) => {
        const aNew = Number(
          Boolean(a.tags?.includes("new-drop") || a.tag?.toLowerCase() === "new arrival")
        );
        const bNew = Number(
          Boolean(b.tags?.includes("new-drop") || b.tag?.toLowerCase() === "new arrival")
        );
        return bNew - aNew;
      });
    return list;
  }, [categoryScopedProducts, size, color, availability, maxPrice, query, sort]);

  const clear = () => {
    if (pendingTimer.current !== null) window.clearTimeout(pendingTimer.current);
    setPending(false);
    setCategory("");
    setSize("");
    setColor("");
    setAvailability("all");
    setMaxPrice(priceCeiling);
    setQuery("");
    setSort("featured");
    if (routeCategorySlug || routeTagSlug) {
      navigate(location.split("?")[0] || "/collections");
    } else {
      navigate("/collections");
    }
  };

  const activeCount =
    Number(Boolean(category)) +
    Number(Boolean(size)) +
    Number(Boolean(color)) +
    Number(availability !== "all") +
    Number(maxPrice < priceCeiling) +
    Number(sort !== "featured");

  const getIntroDetails = () => {
    if (routeCategorySlug) {
      const slugLower = routeCategorySlug.toLowerCase();
      let formatted = routeCategorySlug.replace(/-/g, " ");
      if (slugLower === "jeans" || slugLower === "denim") {
        formatted = "Denim";
      } else if (slugLower === "other-bottoms" || slugLower === "trousers") {
        formatted = "Trousers";
      } else if (
        slugLower === "knitwear" ||
        slugLower === "hoodies" ||
        slugLower === "hoodie"
      ) {
        formatted = "Hoodies";
      } else {
        formatted = formatted.charAt(0).toUpperCase() + formatted.slice(1);
      }
      return {
        breadcrumbs: `HOME / SHOP / ${formatted.toUpperCase()}`,
        heading: formatted,
        sub: `Browse ${formatted.toLowerCase()} in our current collection.`,
      };
    }
    if (routeTagSlug) {
      const lower = routeTagSlug.toLowerCase();
      if (lower === "editions") {
        return {
          breadcrumbs: "HOME / LIMITED / EDITIONS",
          heading: "Limited editions",
          sub: "Small-batch garments released in numbered quantities.",
        };
      }
      if (lower === "new-drops") {
        return {
          breadcrumbs: "HOME / LIMITED / NEW DROPS",
          heading: "New drops",
          sub: "Latest arrivals across apparel and accessories.",
        };
      }
      if (lower === "flash-sale") {
        return {
          breadcrumbs: "HOME / LIMITED / FLASH SALE",
          heading: "Flash sale",
          sub: "Selected pieces offered at limited-time markdowns.",
        };
      }
      const title = routeTagSlug.replace(/-/g, " ");
      return {
        breadcrumbs: `HOME / LIMITED / ${title.toUpperCase()}`,
        heading: title.charAt(0).toUpperCase() + title.slice(1),
        sub: `Explore pieces from the ${title} selection.`,
      };
    }
    return {
      breadcrumbs: "HOME / COLLECTIONS",
      heading: "All collections",
      sub: "Tailored silhouettes, heavyweight fabrics, and everyday essentials.",
    };
  };

  const intro = getIntroDetails();

  const metaHeading = routeCategorySlug
    ? CATEGORY_BAR_LINKS.find((link) => link.slug === routeCategorySlug)
        ?.label ?? intro.heading
    : intro.heading;

  useMeta({
    title:
      routeCategorySlug || routeTagSlug
        ? `${metaHeading} | MainCharacterCulture`
        : "Shop all pieces | MainCharacterCulture",
    description:
      "Browse every shirt, t-shirt, denim, trouser, jersey, jacket, shacket and hoodie piece. Find the one that fits your story. Delivery across India.",
  });

  return (
    <div className="catalog-page max-w-7xl mx-auto">
      <ScrollReveal>
        <div className="catalog-intro">
          <div className="breadcrumbs">
            <Link href="/" className="hover:text-[var(--blue)] transition-colors">
              HOME
            </Link>{" "}
            <span>/</span>{" "}
            {intro.breadcrumbs.replace(/^HOME\s*\/\s*/, "")}
          </div>
          <h1>{intro.heading}</h1>
          <p>{intro.sub}</p>
        </div>
      </ScrollReveal>

      {/* Quick Category Switcher */}
      <nav
        aria-label="Collection categories"
        className="category-nav-bar no-scrollbar"
      >
        {CATEGORY_BAR_LINKS.map((item) => {
          const isAll =
            !item.slug &&
            !routeCategorySlug &&
            (!routeTagSlug || routeTagSlug.toLowerCase() === "all") &&
            !category;
          const matchesRoute =
            Boolean(item.slug) &&
            (routeCategorySlug?.toLowerCase() === item.slug ||
              (item.slug === "outerwear" && routeCategorySlug?.toLowerCase() === "jackets") ||
              (item.slug === "denim" && routeCategorySlug?.toLowerCase() === "jeans") ||
              (item.slug === "trousers" && routeCategorySlug?.toLowerCase() === "other-bottoms") ||
              (item.slug === "hoodies" && routeCategorySlug?.toLowerCase() === "knitwear"));
          const isActive =
            isAll ||
            matchesRoute ||
            (Boolean(item.slug) &&
              !routeCategorySlug &&
              category.toLowerCase() === item.label.toLowerCase());

          return (
            <button
              key={item.label}
              type="button"
              aria-pressed={isActive}
              aria-current={isActive ? "page" : undefined}
              onClick={() => {
                setCategory("");
                triggerCategoryReload();
                void utils.catalog.listProducts.invalidate();
                if (pathnameOnly === item.href) {
                  void catalogQuery.refetch();
                } else {
                  navigate(item.href);
                }
              }}
              className={`category-nav-btn${isActive ? " is-active" : ""}`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="catalog-toolbar">
        <button
          type="button"
          className={`filter-trigger ${filtersOpen ? "active" : ""}`}
          onClick={() => setFiltersOpen((value) => !value)}
          aria-expanded={filtersOpen}
        >
          <SlidersHorizontal size={16} /> Filters{" "}
          {activeCount > 0 && <span className="filter-count">{activeCount}</span>}
          <ChevronDown
            size={15}
            className={`transition-transform duration-200 ${filtersOpen ? "rotate-180" : ""}`}
          />
        </button>
        <span className="catalog-count ml-auto">
          {filtered.length} {filtered.length === 1 ? "product" : "products"}
        </span>
      </div>

      <AnimatePresence>
        {filtersOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <FilterPanel
              category={category}
              size={size}
              color={color}
              maxPrice={maxPrice}
              maxPriceLimit={priceCeiling}
              availability={availability}
              sort={sort}
              availableCategories={availableCategories}
              availableSizes={availableSizes}
              availableColors={availableColors}
              hideCategoryFilter={Boolean(routeCategorySlug)}
              onCategoryChange={(val) => changed(setCategory, val)}
              onSizeChange={(val) => changed(setSize, val)}
              onColorChange={(val) => changed(setColor, val)}
              onPriceChange={(val) => {
                setMaxPrice(val);
                showLoadingBriefly();
              }}
              onAvailabilityChange={(val) => {
                setAvailability(val);
                showLoadingBriefly();
              }}
              onSortChange={(val) => changed(setSort, val)}
              onClear={clear}
              onClose={() => setFiltersOpen(false)}
              totalPieces={filtered.length}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {(activeCount > 0 || Boolean(query)) && (
        <div className="active-filters">
          {sort && sort !== "featured" && (
            <button type="button" onClick={() => changed(setSort, "featured")}>
              Sort: {sortOptions.find((s) => s.value === sort)?.label || sort}
              <X size={13} />
            </button>
          )}
          {category && (
            <button type="button" onClick={() => setCategory("")}>
              {category}
              <X size={13} />
            </button>
          )}
          {size && (
            <button type="button" onClick={() => setSize("")}>
              Size {size}
              <X size={13} />
            </button>
          )}
          {color && (
            <button type="button" onClick={() => setColor("")}>
              {color}
              <X size={13} />
            </button>
          )}
          {availability !== "all" && (
            <button type="button" onClick={() => setAvailability("all")}>
              {availabilityOptions.find((a) => a.value === availability)?.label}
              <X size={13} />
            </button>
          )}
          {maxPrice < priceCeiling && (
            <button type="button" onClick={() => setMaxPrice(priceCeiling)}>
              Up to ₹{maxPrice.toLocaleString("en-IN")}
              <X size={13} />
            </button>
          )}
          {query && (
            <button type="button" onClick={() => setQuery("")}>
              Search: &ldquo;{query}&rdquo;
              <X size={13} />
            </button>
          )}
          <button type="button" className="clear-filters" onClick={clear}>
            Clear all
          </button>
        </div>
      )}

      {catalogQuery.isPending || catalogQuery.isFetching || isSwitchingCategory || pending ? (
        <div
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-5"
          aria-live="polite"
          aria-busy="true"
        >
          {Array.from({ length: 4 }).map((_, index) => (
            <div className="flex flex-col gap-3" key={index}>
              <div className="w-full aspect-[3/4] rounded-lg skeleton-image" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded skeleton-line !mt-0" />
                  <div className="h-3.5 w-1/3 rounded skeleton-line !mt-0" />
                </div>
                <div className="h-4 w-14 rounded skeleton-line !mt-0 shrink-0" />
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="h-10 rounded-lg skeleton-line !mt-0 !w-full" />
                <div className="h-10 rounded-lg skeleton-line !mt-0 !w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length ? (
        <StaggerGrid
          immediate
          key={`${routeCategorySlug ?? "all"}-${routeTagSlug ?? "none"}-${category}-${sort}-${filtered.map((p) => p.id).join(",")}`}
          className={
            filtered.length <= 3
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 pt-5"
              : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-5"
          }
        >
          {filtered.map((product) => (
            <StaggerItem key={product.id}>
              <ProductCard product={product} />
            </StaggerItem>
          ))}
        </StaggerGrid>
      ) : (
        <div className="empty-results mt-6">
          <h2>
            {activeCount > 0 || query
              ? "No matching products found."
              : routeCategorySlug || routeTagSlug
              ? "No products in this collection yet."
              : "No products found."}
          </h2>
          <p>
            {activeCount > 0 || query
              ? "Try adjusting or clearing your active filters to see more products."
              : "Check back soon for new additions to this collection."}
          </p>
          {activeCount > 0 || query ? (
            <button type="button" className="button-primary" onClick={clear}>
              Clear filters
            </button>
          ) : (
            <Link href="/collections" className="button-primary inline-flex items-center gap-2">
              View all products
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
