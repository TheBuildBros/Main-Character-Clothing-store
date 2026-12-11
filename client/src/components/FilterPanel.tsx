import { Check, X, ArrowDownUp } from "lucide-react";
import {
  APPAREL_SIZES,
  BOTTOM_SIZES,
  CATEGORY_LABELS,
  ORDERED_ACTIVE_CATEGORIES,
  sizesForCategory,
} from "@shared/product-config";

export const categories: string[] = ORDERED_ACTIVE_CATEGORIES.map(
  (key) => CATEGORY_LABELS[key]
);

export const sizes: string[] = [...APPAREL_SIZES, ...BOTTOM_SIZES, "One size"];

export function sizesForCategoryFilter(categoryLabelOrSlug?: string): string[] {
  if (!categoryLabelOrSlug) {
    return sizes;
  }
  const normalized = categoryLabelOrSlug.trim().toLowerCase();
  let key: string | null = null;
  if (normalized === "jeans" || normalized === "denim") {
    key = "jeans";
  } else if (
    normalized === "other-bottoms" ||
    normalized === "trousers" ||
    normalized === "bottoms"
  ) {
    key = "other-bottoms";
  } else if (normalized === "accessories") {
    key = "accessories";
  } else if (
    normalized === "shirt" ||
    normalized === "shirts" ||
    normalized === "t-shirt" ||
    normalized === "t-shirts" ||
    normalized === "tshirts" ||
    normalized === "tees" ||
    normalized === "drop shoulders" ||
    normalized === "drop-shoulders" ||
    normalized === "jacket" ||
    normalized === "jackets" ||
    normalized === "outerwear" ||
    normalized === "shacket" ||
    normalized === "shackets" ||
    normalized === "knitwear" ||
    normalized === "hoodie" ||
    normalized === "hoodies"
  ) {
    key = "shirt";
  }
  if (!key) {
    return sizes;
  }
  return sizesForCategory(key).map((size) =>
    size === "ONE" ? "One size" : size
  );
}

export const colors = [
  { name: "Electric blue", hex: "#0057ff" },
  { name: "Ice white", hex: "#e6e9ee" },
  { name: "Ink black", hex: "#0b0f1a" },
  { name: "Steel", hex: "#8a93a0" },
  { name: "Washed blue", hex: "#7896c9" },
  { name: "Sky glow", hex: "#4fa3ff" },
  { name: "Platinum", hex: "#c9ced6" },
  { name: "Deep blue", hex: "#0a3fcc" },
];

export const PRICE_MIN = 0;
export const PRICE_MAX = 12000;

export type AvailabilityFilter = "all" | "in-stock" | "sold-out";

export const availabilityOptions: Array<{
  value: AvailabilityFilter;
  label: string;
}> = [
  { value: "all", label: "All" },
  { value: "in-stock", label: "In stock" },
  { value: "sold-out", label: "Sold out" },
];

export const sortOptions = [
  { value: "featured", label: "Featured" },
  { value: "new", label: "New arrivals" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
];

export interface FilterPanelProps {
  category: string;
  size: string;
  color: string;
  maxPrice: number;
  maxPriceLimit?: number;
  availability?: AvailabilityFilter;
  sort?: string;
  availableCategories?: string[];
  availableSizes?: string[];
  availableColors?: { name: string; hex: string }[];
  hideCategoryFilter?: boolean;
  onCategoryChange: (category: string) => void;
  onSizeChange: (size: string) => void;
  onColorChange: (color: string) => void;
  onPriceChange: (maxPrice: number) => void;
  onAvailabilityChange?: (availability: AvailabilityFilter) => void;
  onSortChange?: (sort: string) => void;
  onClear: () => void;
  onClose?: () => void;
  onApply?: () => void;
  totalPieces?: number;
  isDrawer?: boolean;
}

export function buildFilterUrl(filters: {
  category?: string;
  size?: string;
  color?: string;
  maxPrice?: number;
  price?: number;
  availability?: AvailabilityFilter;
  q?: string;
  sort?: string;
}): string {
  const params = new URLSearchParams();
  const effectivePrice = filters.price ?? filters.maxPrice;

  if (filters.category) params.set("category", filters.category);
  if (filters.size) params.set("size", filters.size);
  if (filters.color) params.set("color", filters.color);
  if (effectivePrice && effectivePrice < PRICE_MAX) {
    params.set("price", String(effectivePrice));
  }
  if (filters.availability && filters.availability !== "all") {
    params.set("availability", filters.availability);
  }
  if (filters.q) params.set("q", filters.q);
  if (filters.sort && filters.sort !== "featured") {
    params.set("sort", filters.sort);
  }

  const qs = params.toString();
  return qs ? `/collections?${qs}` : "/collections";
}

export function FilterPanel({
  category,
  size,
  color,
  maxPrice,
  maxPriceLimit = PRICE_MAX,
  availability = "all",
  sort = "featured",
  availableCategories = categories,
  availableSizes,
  availableColors = colors,
  hideCategoryFilter = false,
  onCategoryChange,
  onSizeChange,
  onColorChange,
  onPriceChange,
  onAvailabilityChange,
  onSortChange,
  onClear,
  onClose,
  onApply,
  totalPieces,
  isDrawer = false,
}: FilterPanelProps) {
  const effectiveCeiling = Math.max(PRICE_MAX, maxPriceLimit);
  const clampedPrice = Math.min(maxPrice, effectiveCeiling);
  const resolvedSizes = availableSizes ?? sizesForCategoryFilter(category);

  if (isDrawer) {
    return (
      <div className="space-y-5 text-[13px]">
        {/* Sort */}
        <div className="filter-group space-y-2">
          <h3 className="text-[13px] font-semibold text-[var(--text)]">
            Sort by
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {sortOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`text-[13px] font-normal px-3 py-1.5 rounded-lg border transition-colors ${
                  sort === opt.value
                    ? "bg-[var(--blue)] border-[var(--blue)] text-white"
                    : "border-[var(--line)] text-[var(--text)] hover:border-[var(--blue)]"
                }`}
                onClick={() =>
                  onSortChange?.(
                    sort === opt.value && opt.value !== "featured"
                      ? "featured"
                      : opt.value
                  )
                }
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Category */}
        {!hideCategoryFilter && (
          <div className="filter-group space-y-2">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">
              Category
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {availableCategories.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`text-[13px] font-normal px-3 py-1.5 rounded-lg border transition-colors ${
                    category === item
                      ? "bg-[var(--blue)] border-[var(--blue)] text-white"
                      : "border-[var(--line)] text-[var(--text)] hover:border-[var(--blue)]"
                  }`}
                  onClick={() => onCategoryChange(category === item ? "" : item)}
                >
                  <span>{item}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size */}
        <div className="filter-group space-y-2">
          <h3 className="text-[13px] font-semibold text-[var(--text)]">
            Size
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {resolvedSizes.map((item) => (
              <button
                key={item}
                type="button"
                className={`min-w-9 h-8 text-[13px] px-2.5 flex items-center justify-center rounded-lg border transition-colors ${
                  size === item
                    ? "font-semibold bg-[var(--blue)] border-[var(--blue)] text-white"
                    : "font-medium border-[var(--line)] text-[var(--text)] hover:border-[var(--blue)]"
                }`}
                onClick={() => onSizeChange(size === item ? "" : item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Color */}
        <div className="filter-group space-y-2">
          <h3 className="text-[13px] font-semibold text-[var(--text)]">
            Color
          </h3>
          <div className="flex flex-wrap gap-2">
            {availableColors.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`color-filter w-8 h-8 rounded-full border flex items-center justify-center relative transition-all ${
                  color === item.name
                    ? "outline outline-2 outline-offset-1 outline-[var(--blue)] border-[var(--blue)]"
                    : "border-[var(--line)]"
                }`}
                onClick={() => onColorChange(color === item.name ? "" : item.name)}
                aria-label={item.name}
                title={item.name}
              >
                <i
                  className="w-5 h-5 rounded-full block border border-black/15"
                  style={{ backgroundColor: item.hex }}
                />
                {color === item.name && (
                  <Check
                    size={12}
                    className="absolute inset-0 m-auto text-[#0b1220] bg-white/90 rounded-full p-0.5"
                  />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Availability */}
        {onAvailabilityChange && (
          <div className="filter-group space-y-2">
            <h3 className="text-[13px] font-semibold text-[var(--text)]">
              Availability
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {availabilityOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`text-[13px] font-normal px-3 py-1.5 rounded-lg border transition-colors ${
                    availability === opt.value
                      ? "bg-[var(--blue)] border-[var(--blue)] text-white"
                      : "border-[var(--line)] text-[var(--text)] hover:border-[var(--blue)]"
                  }`}
                  onClick={() =>
                    onAvailabilityChange(
                      availability === opt.value && opt.value !== "all"
                        ? "all"
                        : opt.value
                    )
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price */}
        <div className="filter-group price-filter space-y-1.5">
          <div className="flex items-center justify-between text-[13px]">
            <h3 className="font-semibold text-[var(--text)]">Price</h3>
            <span className="font-medium text-[var(--text)]">
              Up to ₹{clampedPrice.toLocaleString("en-IN")}
            </span>
          </div>
          <input
            type="range"
            min={PRICE_MIN}
            max={effectiveCeiling}
            step="100"
            value={clampedPrice}
            onChange={(event) => onPriceChange(Number(event.target.value))}
            aria-label="Maximum price"
            className="w-full accent-[var(--blue)]"
          />
          <div className="flex justify-between text-[12px] text-[var(--muted)]">
            <span>₹0</span>
            <span>₹{effectiveCeiling.toLocaleString("en-IN")}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-[var(--line)]">
          <button
            type="button"
            className="text-[13px] font-medium text-[var(--muted)] hover:text-[var(--blue)] transition-colors"
            onClick={onClear}
          >
            Clear all
          </button>
          <button
            type="button"
            className="button-primary !min-h-[38px] !px-4 !text-[13px]"
            onClick={onApply}
          >
            <span>Apply filters</span>
            <ArrowDownUp size={14} />
          </button>
        </div>
      </div>
    );
  }

  // Desktop / Collections Page Panel
  return (
    <div className="filter-panel">
      <div className="filter-panel-heading">
        <h2>Filter &amp; sort</h2>
        {onClose && (
          <button
            type="button"
            className="icon-button rounded-full hover:bg-[var(--surface-2)]"
            onClick={onClose}
            aria-label="Close filters"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="filter-groups">
        {/* Sort */}
        <div className="filter-group">
          <h3>Sort by</h3>
          <div className="filter-options">
            {sortOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`filter-chip ${sort === opt.value ? "selected" : ""}`}
                onClick={() =>
                  onSortChange?.(
                    sort === opt.value && opt.value !== "featured"
                      ? "featured"
                      : opt.value
                  )
                }
              >
                {opt.label}
                {sort === opt.value && <Check size={14} />}
              </button>
            ))}
          </div>
        </div>

        {/* Category */}
        {!hideCategoryFilter && (
          <div className="filter-group">
            <h3>Category</h3>
            <div className="filter-options">
              {availableCategories.map((item) => (
                <button
                  key={item}
                  type="button"
                  className={`filter-chip ${category === item ? "selected" : ""}`}
                  onClick={() => onCategoryChange(category === item ? "" : item)}
                >
                  {item}
                  {category === item && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size */}
        <div className="filter-group">
          <h3>Size</h3>
          <div className="filter-options size-options">
            {resolvedSizes.map((item) => (
              <button
                key={item}
                type="button"
                className={`size-chip ${size === item ? "selected" : ""}`}
                onClick={() => onSizeChange(size === item ? "" : item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Color */}
        <div className="filter-group">
          <h3>Color</h3>
          <div className="filter-options color-options">
            {availableColors.map((item) => (
              <button
                key={item.name}
                type="button"
                className={`color-filter ${color === item.name ? "selected" : ""}`}
                onClick={() => onColorChange(color === item.name ? "" : item.name)}
                aria-label={item.name}
                title={item.name}
              >
                <i style={{ backgroundColor: item.hex }} />
                {color === item.name && <Check size={13} className="text-[#0b1220]" />}
              </button>
            ))}
          </div>
        </div>

        {/* Availability */}
        {onAvailabilityChange && (
          <div className="filter-group">
            <h3>Availability</h3>
            <div className="filter-options">
              {availabilityOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`filter-chip ${
                    availability === opt.value ? "selected" : ""
                  }`}
                  onClick={() =>
                    onAvailabilityChange(
                      availability === opt.value && opt.value !== "all"
                        ? "all"
                        : opt.value
                    )
                  }
                >
                  {opt.label}
                  {availability === opt.value && <Check size={14} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price */}
        <div className="filter-group price-filter">
          <div className="price-label">
            <h3>Price</h3>
            <span>Up to ₹{clampedPrice.toLocaleString("en-IN")}</span>
          </div>
          <input
            type="range"
            min={PRICE_MIN}
            max={effectiveCeiling}
            step="100"
            value={clampedPrice}
            onChange={(event) => onPriceChange(Number(event.target.value))}
            aria-label="Maximum price"
          />
          <div className="price-range-labels">
            <span>₹0</span>
            <span>₹{effectiveCeiling.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      <div className="filter-panel-footer">
        <button type="button" className="text-link" onClick={onClear}>
          Clear all
        </button>
        {onClose && (
          <button type="button" className="button-primary" onClick={onClose}>
            {totalPieces !== undefined
              ? `Show ${totalPieces} ${totalPieces === 1 ? "product" : "products"}`
              : "Apply"}
            <ArrowDownUp size={15} />
          </button>
        )}
      </div>
    </div>
  );
}
