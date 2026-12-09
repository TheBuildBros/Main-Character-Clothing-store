import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ImagePlus,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useLocation, useRoute } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DEFAULT_CARE_INSTRUCTIONS,
  DEFAULT_REPLACEMENT_POLICY,
  DEFAULT_RETURN_POLICY,
} from "@/store/policies";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import {
  CATEGORY_LABELS,
  sizesForCategory,
  type ProductSizeCode,
} from "@shared/product-config";

type ActiveCategoryValue =
  | "jeans"
  | "other-bottoms"
  | "shirt"
  | "t-shirt"
  | "jacket"
  | "accessories"
  | "knitwear";

type CategoryValue = ActiveCategoryValue | "jersey";

type SizeValue = ProductSizeCode;
type TagValue = "new-drop" | "flash-sale" | "limited-edition" | "bestseller";
type AllowedMime = "image/jpeg" | "image/png" | "image/webp";

const CATEGORY_OPTIONS: { value: ActiveCategoryValue; label: string }[] = [
  { value: "jeans", label: CATEGORY_LABELS.jeans },
  { value: "other-bottoms", label: CATEGORY_LABELS["other-bottoms"] },
  { value: "shirt", label: CATEGORY_LABELS.shirt },
  { value: "t-shirt", label: CATEGORY_LABELS["t-shirt"] },
  { value: "jacket", label: CATEGORY_LABELS.jacket },
  { value: "accessories", label: CATEGORY_LABELS.accessories },
  { value: "knitwear", label: CATEGORY_LABELS.knitwear },
];

const TAG_OPTIONS: { value: TagValue; label: string }[] = [
  { value: "new-drop", label: "New drop" },
  { value: "flash-sale", label: "Flash sale" },
  { value: "limited-edition", label: "Limited edition" },
  { value: "bestseller", label: "Bestseller" },
];

const ALLOWED_MIMES: readonly AllowedMime[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
];
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

type SizeFormRow = {
  size: SizeValue;
  stock: string;
  lowStockThreshold: string;
};

type VariantFormRow = {
  clientKey: string;
  id?: number;
  color: string;
  colorHex: string;
  sizes: SizeFormRow[];
};

type FormState = {
  name: string;
  slug: string;
  category: CategoryValue;
  variants: VariantFormRow[];
  description: string;
  isPublished: boolean;
  priceRupees: string;
  compareAtPriceRupees: string;
  careText: string;
  replacementPolicy: string;
  returnPolicy: string;
  sizeGuide: string;
  tags: TagValue[];
};

type TabKey = "details" | "pricing" | "stock" | "images" | "policies" | "tags";

const TAB_ORDER: readonly TabKey[] = [
  "details",
  "pricing",
  "stock",
  "images",
  "policies",
  "tags",
] as const;

const TAB_LABELS: Record<TabKey, string> = {
  details: "Details",
  pricing: "Pricing",
  stock: "Colours & stock",
  images: "Images",
  policies: "Policies and care",
  tags: "Tags",
};

const FIELD_TO_TAB: Record<string, TabKey> = {
  name: "details",
  slug: "details",
  category: "details",
  variants: "details",
  color: "details",
  colorHex: "details",
  description: "details",
  isPublished: "details",
  priceRupees: "pricing",
  compareAtPriceRupees: "pricing",
  sizes: "stock",
  careInstructions: "policies",
  replacementPolicy: "policies",
  returnPolicy: "policies",
  sizeGuide: "policies",
  tags: "tags",
};

const FIELD_TO_INPUT_ID: Record<string, string> = {
  name: "product-name",
  slug: "product-slug",
  category: "product-category",
  variants: "variant-color-0",
  color: "variant-color-0",
  colorHex: "variant-hex-0",
  description: "product-description",
  priceRupees: "product-price",
  compareAtPriceRupees: "product-compare-price",
  sizes: "variant-0-size-stock-XS",
  careInstructions: "product-care",
  replacementPolicy: "product-replacement-policy",
  returnPolicy: "product-return-policy",
  sizeGuide: "product-size-guide",
  tags: "product-tag-new-drop",
};

type StepValidationResult = {
  errors: Record<string, string>;
  firstInvalidInputId: string | null;
};

let nextVariantClientSeq = 1;

function buildSizeRowsForCategory(
  category: CategoryValue,
  existing?: Array<{ size: string; stock: string; lowStockThreshold: string }>
): SizeFormRow[] {
  const existingBySize = new Map(
    (existing ?? []).map((row) => [row.size, row])
  );
  return sizesForCategory(category).map((size) => {
    const prev = existingBySize.get(size);
    return {
      size,
      stock: prev ? prev.stock : "",
      lowStockThreshold: prev ? prev.lowStockThreshold : "5",
    };
  });
}

function makeEmptyVariant(category: CategoryValue): VariantFormRow {
  return {
    clientKey: `new-${nextVariantClientSeq++}`,
    color: "",
    colorHex: "",
    sizes: buildSizeRowsForCategory(category),
  };
}

function makeEmptyForm(): FormState {
  const defaultCategory: ActiveCategoryValue = "t-shirt";
  return {
    name: "",
    slug: "",
    category: defaultCategory,
    variants: [makeEmptyVariant(defaultCategory)],
    description: "",
    isPublished: false,
    priceRupees: "",
    compareAtPriceRupees: "",
    careText: "",
    replacementPolicy: "",
    returnPolicy: "",
    sizeGuide: "",
    tags: [],
  };
}

function summarizeVariant(variant: VariantFormRow): {
  totalStock: number;
  sizesInStock: string[];
} {
  let totalStock = 0;
  const sizesInStock: string[] = [];
  for (const row of variant.sizes) {
    const trimmed = row.stock.trim();
    if (!trimmed) continue;
    const n = Number(trimmed);
    if (Number.isFinite(n) && n > 0) {
      totalStock += n;
      sizesInStock.push(row.size);
    }
  }
  return { totalStock, sizesInStock };
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

function extractServerFieldErrors(err: unknown): Record<string, string> {
  const mapped: Record<string, string> = {};
  if (!err || typeof err !== "object") return mapped;

  const maybeData = (
    err as { data?: { zodError?: { fieldErrors?: Record<string, string[]> } } }
  ).data;
  if (maybeData?.zodError?.fieldErrors) {
    for (const [k, msgs] of Object.entries(maybeData.zodError.fieldErrors)) {
      if (Array.isArray(msgs) && msgs.length > 0 && typeof msgs[0] === "string") {
        mapped[k] = msgs[0];
      }
    }
    return mapped;
  }

  const msg = (err as { message?: unknown }).message;
  if (typeof msg === "string" && msg.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(msg) as Array<{
        path?: Array<string | number>;
        message?: string;
      }>;
      if (Array.isArray(parsed)) {
        for (const issue of parsed) {
          const field = issue.path?.[0];
          if (typeof field === "string" && issue.message && !mapped[field]) {
            mapped[field] = issue.message;
          }
        }
      }
    } catch {
      // Ignore non-JSON error message
    }
  }
  return mapped;
}

function estimateBase64ByteSize(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(",");
  const b64 = commaIdx === -1 ? dataUrl : dataUrl.slice(commaIdx + 1);
  if (!b64) return 0;
  let padding = 0;
  if (b64.endsWith("==")) padding = 2;
  else if (b64.endsWith("=")) padding = 1;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

async function compressProductImage(file: File): Promise<{
  mimeType: AllowedMime;
  base64: string;
  byteSize: number;
}> {
  const rawBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });

  const fallbackMime = file.type as AllowedMime;

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed."));
      el.src = rawBase64;
    });

    const scale = Math.min(1600 / img.naturalWidth, 1600 / img.naturalHeight, 1);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(img, 0, 0, width, height);
      let dataUrl = canvas.toDataURL("image/webp", 0.82);
      let outputMime: AllowedMime = "image/webp";
      if (!dataUrl.startsWith("data:image/webp")) {
        dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        outputMime = "image/jpeg";
      }
      if (
        dataUrl.length < rawBase64.length ||
        scale < 1 ||
        fallbackMime !== "image/webp"
      ) {
        return {
          mimeType: outputMime,
          base64: dataUrl,
          byteSize: estimateBase64ByteSize(dataUrl),
        };
      }
    }
  } catch {
    // Fall back to original bytes when canvas optimization is unavailable
  }

  return {
    mimeType: fallbackMime,
    base64: rawBase64,
    byteSize: estimateBase64ByteSize(rawBase64),
  };
}

export default function AdminProductForm() {
  const [, setLocation] = useLocation();
  const [isNewRoute] = useRoute("/admin/products/new");
  const [isEditRoute, editParams] = useRoute("/admin/products/:id");

  useMeta({
    title: isNewRoute
      ? "Admin | MainCharacterCulture — New product"
      : "Admin | MainCharacterCulture — Edit product",
    robots: "noindex, nofollow",
  });

  const routeProductId =
    !isNewRoute && isEditRoute && editParams?.id
      ? Number(editParams.id)
      : null;
  const validRouteProductId =
    routeProductId !== null &&
    Number.isInteger(routeProductId) &&
    routeProductId > 0
      ? routeProductId
      : null;
  const routeKey = isNewRoute
    ? "new"
    : validRouteProductId !== null
    ? String(validRouteProductId)
    : "invalid";

  const [productId, setProductId] = useState<number | null>(validRouteProductId);
  const isEditing = productId !== null;
  const hasInvalidEditId =
    !isNewRoute && isEditRoute && validRouteProductId === null && productId === null;

  const createdIdRef = useRef<number | null>(null);
  const hydratedProductIdRef = useRef<number | null>(null);
  const prevRouteKeyRef = useRef<string>(routeKey);
  const savingRef = useRef(false);

  const utils = trpc.useUtils();
  const productQuery = trpc.adminProducts.get.useQuery(
    { id: productId ?? 0 },
    { enabled: isEditing }
  );

  const createMutation = trpc.adminProducts.create.useMutation();
  const updateMutation = trpc.adminProducts.update.useMutation();
  const deleteMutation = trpc.adminProducts.delete.useMutation();
  const uploadImageMutation = trpc.adminProducts.uploadImage.useMutation();
  const setImageAltMutation = trpc.adminProducts.setImageAlt.useMutation();
  const reorderImagesMutation = trpc.adminProducts.reorderImages.useMutation();
  const deleteImageMutation = trpc.adminProducts.deleteImage.useMutation();

  const [activeTab, setActiveTab] = useState<TabKey>("details");
  const [form, setForm] = useState<FormState>(() => makeEmptyForm());
  const [baselineJson, setBaselineJson] = useState(() =>
    JSON.stringify(makeEmptyForm())
  );
  const [slugEditedManually, setSlugEditedManually] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState("");

  const [imageError, setImageError] = useState("");
  const [imageAlts, setImageAlts] = useState<Record<number, string>>({});
  const [deleteImageTarget, setDeleteImageTarget] = useState<{
    id: number;
    url: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState("");
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [removeVariantTarget, setRemoveVariantTarget] = useState<{
    clientKey: string;
    label: string;
    isSaved: boolean;
  } | null>(null);

  // Sync route changes without resetting form after in-place create -> /admin/products/:id
  useEffect(() => {
    if (prevRouteKeyRef.current === routeKey) return;
    prevRouteKeyRef.current = routeKey;

    if (
      validRouteProductId !== null &&
      createdIdRef.current === validRouteProductId
    ) {
      return;
    }

    if (isNewRoute) {
      const fresh = makeEmptyForm();
      createdIdRef.current = null;
      hydratedProductIdRef.current = null;
      setProductId(null);
      setActiveTab("details");
      setForm(fresh);
      setBaselineJson(JSON.stringify(fresh));
      setSlugEditedManually(false);
      setFieldErrors({});
      setFormError("");
      setFormSuccess("");
      setImageError("");
      setImageAlts({});
      return;
    }

    if (validRouteProductId !== null) {
      createdIdRef.current = null;
      hydratedProductIdRef.current = null;
      setProductId(validRouteProductId);
      setActiveTab("details");
      setFieldErrors({});
      setFormError("");
      setFormSuccess("");
      setImageError("");
      setImageAlts({});
    }
  }, [isNewRoute, routeKey, validRouteProductId]);

  // Hydrate form once when opening an existing product; never overwrite in-session created form
  useEffect(() => {
    const data = productQuery.data;
    if (!data || productId === null || data.id !== productId) return;

    setImageAlts((prev) =>
      Object.fromEntries(
        data.images.map((img) => [img.id, prev[img.id] ?? img.alt])
      )
    );

    if (hydratedProductIdRef.current === data.id) {
      // Sync newly persisted variant IDs back into form without overwriting edits
      if (data.variants.length > 0) {
        const idByLowerColor = new Map(
          data.variants.map((v) => [v.color.trim().toLowerCase(), v.id])
        );
        setForm((prev) => {
          let changed = false;
          const nextVariants = prev.variants.map((v) => {
            if (v.id) return v;
            const matchedId = idByLowerColor.get(v.color.trim().toLowerCase());
            if (!matchedId) return v;
            changed = true;
            return { ...v, id: matchedId };
          });
          return changed ? { ...prev, variants: nextVariants } : prev;
        });
      }
      return;
    }

    const categorySizes = sizesForCategory(data.category);
    const hydratedVariants: VariantFormRow[] =
      data.variants.length > 0
        ? data.variants.map((variant) => ({
            clientKey: `v-${variant.id}`,
            id: variant.id,
            color: variant.color,
            colorHex: variant.colorHex ?? "",
            sizes: categorySizes.map((size) => {
              const found = variant.sizes.find((s) => s.size === size);
              return {
                size,
                stock: found && found.stock !== null ? String(found.stock) : "",
                lowStockThreshold: found ? String(found.lowStockThreshold) : "5",
              };
            }),
          }))
        : [
            {
              clientKey: `new-${nextVariantClientSeq++}`,
              color: data.color,
              colorHex: data.colorHex ?? "",
              sizes: categorySizes.map((size) => {
                const found = data.sizes.find((s) => s.size === size);
                return {
                  size,
                  stock: found && found.stock !== null ? String(found.stock) : "",
                  lowStockThreshold: found ? String(found.lowStockThreshold) : "5",
                };
              }),
            },
          ];

    const loaded: FormState = {
      name: data.name,
      slug: data.slug,
      category: data.category as CategoryValue,
      variants: hydratedVariants,
      description: data.description ?? "",
      isPublished: data.isPublished,
      priceRupees: String(data.priceRupees),
      compareAtPriceRupees:
        data.compareAtPriceRupees != null ? String(data.compareAtPriceRupees) : "",
      careText: data.careInstructions.join("\n"),
      replacementPolicy: data.replacementPolicy ?? "",
      returnPolicy: data.returnPolicy ?? "",
      sizeGuide: data.sizeGuide ?? "",
      tags: data.tags as TagValue[],
    };

    hydratedProductIdRef.current = data.id;
    setForm(loaded);
    setBaselineJson(JSON.stringify(loaded));
    setSlugEditedManually(true);
  }, [productId, productQuery.data]);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== baselineJson,
    [form, baselineJson]
  );

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const navigateBack = () => {
    if (isDirty) {
      setShowLeaveDialog(true);
    } else {
      setLocation("/admin/products");
    }
  };

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const focusField = (inputId: string) => {
    window.requestAnimationFrame(() => {
      const el = document.getElementById(inputId);
      if (el instanceof HTMLElement) {
        el.focus();
      }
    });
  };

  const validateTab = (tab: TabKey): StepValidationResult => {
    const errors: Record<string, string> = {};
    let firstInvalidInputId: string | null = null;
    const recordError = (field: string, message: string, inputId?: string) => {
      if (!errors[field]) {
        errors[field] = message;
      }
      if (!firstInvalidInputId) {
        firstInvalidInputId = inputId ?? FIELD_TO_INPUT_ID[field] ?? null;
      }
    };

    const validateVariantsMeta = () => {
      if (form.variants.length === 0) {
        recordError("variants", "Add at least one colour.");
        return;
      }
      const seenColors = new Set<string>();
      for (let idx = 0; idx < form.variants.length; idx++) {
        const v = form.variants[idx];
        const colorTrim = v.color.trim();
        const hexTrim = v.colorHex.trim();
        if (colorTrim.length < 1 || colorTrim.length > 60) {
          recordError(
            "variants",
            `Colour #${idx + 1} name is required (1–60 characters).`,
            `variant-color-${idx}`
          );
          break;
        }
        const key = colorTrim.toLowerCase();
        if (seenColors.has(key)) {
          recordError(
            "variants",
            `Duplicate colour name: "${colorTrim}". Each colour must be unique.`,
            `variant-color-${idx}`
          );
          break;
        }
        seenColors.add(key);
        if (hexTrim && !/^#[0-9a-fA-F]{6}$/.test(hexTrim)) {
          recordError(
            "variants",
            `Colour "${colorTrim}" hex must be #RRGGBB or blank.`,
            `variant-hex-${idx}`
          );
          break;
        }
      }
    };

    if (tab === "details") {
      const nameTrim = form.name.trim();
      const slugTrim = form.slug.trim().toLowerCase();

      if (nameTrim.length < 2 || nameTrim.length > 200) {
        recordError("name", "Name must be between 2 and 200 characters.");
      }
      if (!/^[a-z0-9-]{2,120}$/.test(slugTrim)) {
        recordError(
          "slug",
          "Slug must be 2–120 characters using lowercase letters, digits, and hyphens."
        );
      }
      if (
        form.category === "jersey" &&
        (!isEditing || productQuery.data?.category !== "jersey")
      ) {
        recordError("category", "Select an active category for this product.");
      }
      validateVariantsMeta();
      if (form.description.length > 2000) {
        recordError("description", "Description cannot exceed 2000 characters.");
      }
    } else if (tab === "pricing") {
      const priceNum = Number(form.priceRupees);
      if (
        !form.priceRupees.trim() ||
        Number.isNaN(priceNum) ||
        priceNum < 1 ||
        priceNum > 1_000_000
      ) {
        recordError("priceRupees", "Enter a price between ₹1 and ₹10,00,000.");
      } else if (Math.abs(priceNum * 100 - Math.round(priceNum * 100)) >= 1e-6) {
        recordError("priceRupees", "Price can have at most two decimal places.");
      }

      if (form.compareAtPriceRupees.trim()) {
        const compareNum = Number(form.compareAtPriceRupees);
        if (
          Number.isNaN(compareNum) ||
          compareNum < 1 ||
          compareNum > 1_000_000
        ) {
          recordError(
            "compareAtPriceRupees",
            "Compare-at price must be between ₹1 and ₹10,00,000."
          );
        } else if (
          Math.abs(compareNum * 100 - Math.round(compareNum * 100)) >= 1e-6
        ) {
          recordError(
            "compareAtPriceRupees",
            "Compare-at price can have at most two decimal places."
          );
        } else if (!Number.isNaN(priceNum) && compareNum <= priceNum) {
          recordError(
            "compareAtPriceRupees",
            "Compare-at price must be greater than price."
          );
        }
      }
    } else if (tab === "stock") {
      validateVariantsMeta();
      outer: for (let vIdx = 0; vIdx < form.variants.length; vIdx++) {
        const variant = form.variants[vIdx];
        const vLabel = variant.color.trim() || `Colour #${vIdx + 1}`;
        for (const row of variant.sizes) {
          if (row.stock.trim() !== "") {
            const n = Number(row.stock);
            if (!Number.isInteger(n) || n < 0 || n > 100_000) {
              recordError(
                "sizes",
                `Invalid stock for ${vLabel} size ${row.size} (0–100,000 whole number).`,
                `variant-${vIdx}-size-stock-${row.size}`
              );
              break outer;
            }
          }
          const th = Number(row.lowStockThreshold || "5");
          if (!Number.isInteger(th) || th < 0 || th > 1000) {
            recordError(
              "sizes",
              `Invalid threshold for ${vLabel} size ${row.size} (0–1,000 whole number).`,
              `variant-${vIdx}-size-threshold-${row.size}`
            );
            break outer;
          }
        }
      }
    } else if (tab === "policies") {
      const careLines = form.careText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (careLines.length > 10) {
        recordError("careInstructions", "Enter at most 10 care instruction lines.");
      } else if (careLines.some((l) => l.length > 200)) {
        recordError(
          "careInstructions",
          "Each care instruction line must be 200 characters or fewer."
        );
      }

      if (form.replacementPolicy.length > 1000) {
        recordError(
          "replacementPolicy",
          "Replacement policy cannot exceed 1000 characters."
        );
      }
      if (form.returnPolicy.length > 1000) {
        recordError("returnPolicy", "Return policy cannot exceed 1000 characters.");
      }
      if (form.sizeGuide.length > 2000) {
        recordError("sizeGuide", "Size guide cannot exceed 2000 characters.");
      }
    }

    return { errors, firstInvalidInputId };
  };

  const buildPayload = (currentTab: TabKey) => {
    const careInstructions = form.careText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    const parsedPrice = Number(form.priceRupees);
    const hasValidPrice =
      form.priceRupees.trim() !== "" &&
      !Number.isNaN(parsedPrice) &&
      parsedPrice >= 1 &&
      parsedPrice <= 1_000_000 &&
      Math.abs(parsedPrice * 100 - Math.round(parsedPrice * 100)) < 1e-6;

    const resolvedPriceRupees =
      currentTab === "pricing"
        ? parsedPrice
        : hasValidPrice
        ? parsedPrice
        : productQuery.data?.priceRupees ?? 1;

    const parsedCompare = form.compareAtPriceRupees.trim()
      ? Number(form.compareAtPriceRupees)
      : null;
    const hasValidCompare =
      parsedCompare !== null &&
      !Number.isNaN(parsedCompare) &&
      parsedCompare >= 1 &&
      parsedCompare <= 1_000_000 &&
      Math.abs(parsedCompare * 100 - Math.round(parsedCompare * 100)) < 1e-6 &&
      parsedCompare > resolvedPriceRupees;

    const resolvedCompareAtPriceRupees =
      currentTab === "pricing"
        ? parsedCompare
        : hasValidCompare
        ? parsedCompare
        : productQuery.data?.compareAtPriceRupees != null &&
          productQuery.data.compareAtPriceRupees > resolvedPriceRupees
        ? productQuery.data.compareAtPriceRupees
        : null;

    return {
      name: form.name.trim(),
      slug: form.slug.trim().toLowerCase(),
      category: form.category,
      variants: form.variants.map((variant) => ({
        ...(variant.id ? { id: variant.id } : {}),
        color: variant.color.trim(),
        colorHex: variant.colorHex.trim() || null,
        sizes: variant.sizes.map((row) => ({
          size: row.size,
          stock: row.stock.trim() === "" ? null : Number(row.stock),
          lowStockThreshold: Number(row.lowStockThreshold.trim() || "5"),
        })),
      })),
      description: form.description.trim() || null,
      careInstructions,
      replacementPolicy: form.replacementPolicy.trim() || null,
      returnPolicy: form.returnPolicy.trim() || null,
      sizeGuide: form.sizeGuide.trim() || null,
      priceRupees: resolvedPriceRupees,
      compareAtPriceRupees: resolvedCompareAtPriceRupees,
      isPublished: form.isPublished,
      tags: form.tags,
    };
  };

  const currentTabIndex = TAB_ORDER.indexOf(activeTab);
  const prevTab: TabKey | null =
    currentTabIndex > 0 ? TAB_ORDER[currentTabIndex - 1] : null;
  const nextTab: TabKey | null =
    currentTabIndex < TAB_ORDER.length - 1 ? TAB_ORDER[currentTabIndex + 1] : null;

  const performSave = async ({
    advanceOnSuccess,
  }: {
    advanceOnSuccess: boolean;
  }) => {
    if (savingRef.current) return;
    setFormError("");
    setFormSuccess("");

    const currentValidation = validateTab(activeTab);
    if (Object.keys(currentValidation.errors).length > 0) {
      setFieldErrors(currentValidation.errors);
      if (currentValidation.firstInvalidInputId) {
        focusField(currentValidation.firstInvalidInputId);
      }
      return;
    }

    if (productId === null && activeTab !== "details") {
      const detailsValidation = validateTab("details");
      if (Object.keys(detailsValidation.errors).length > 0) {
        setFieldErrors(detailsValidation.errors);
        setActiveTab("details");
        if (detailsValidation.firstInvalidInputId) {
          focusField(detailsValidation.firstInvalidInputId);
        }
        return;
      }
    }

    setFieldErrors({});
    const payload = buildPayload(activeTab);
    savingRef.current = true;

    try {
      if (productId !== null) {
        await updateMutation.mutateAsync({ id: productId, ...payload });
        setBaselineJson(JSON.stringify(form));
        if (advanceOnSuccess && nextTab) {
          setActiveTab(nextTab);
        }
        setFormSuccess("Saved");
        await Promise.all([
          utils.adminProducts.get.invalidate({ id: productId }),
          utils.adminProducts.list.invalidate(),
        ]);
      } else {
        const created = await createMutation.mutateAsync(payload);
        createdIdRef.current = created.id;
        hydratedProductIdRef.current = created.id;
        setProductId(created.id);
        setBaselineJson(JSON.stringify(form));
        const targetNextTab: TabKey =
          activeTab === "details" ? "pricing" : nextTab ?? activeTab;
        setActiveTab(targetNextTab);
        setFormSuccess(
          activeTab === "details"
            ? "Details saved. Continue with pricing."
            : "Saved"
        );
        setLocation(`/admin/products/${created.id}`, { replace: true });
        await utils.adminProducts.list.invalidate();
      }
    } catch (err: unknown) {
      const mapped = extractServerFieldErrors(err);
      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped);
        const firstServerField = Object.keys(mapped)[0];
        const targetTab = FIELD_TO_TAB[firstServerField];
        if (targetTab) {
          setActiveTab(targetTab);
        }
        const targetInputId =
          firstServerField === "sizes"
            ? `variant-0-size-stock-${form.variants[0]?.sizes[0]?.size ?? "XS"}`
            : FIELD_TO_INPUT_ID[firstServerField];
        if (targetInputId) {
          focusField(targetInputId);
        }
      } else {
        const msg =
          err &&
          typeof err === "object" &&
          "message" in err &&
          typeof (err as { message?: unknown }).message === "string"
            ? (err as { message: string }).message
            : "Unable to save product.";
        setFormError(msg);
      }
    } finally {
      savingRef.current = false;
    }
  };

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void performSave({ advanceOnSuccess: false });
  };

  const handleBackStep = () => {
    if (!prevTab) return;
    setFormError("");
    setFormSuccess("");
    setActiveTab(prevTab);
  };

  const handleTabChange = (nextValue: string) => {
    if ((TAB_ORDER as readonly string[]).includes(nextValue)) {
      setActiveTab(nextValue as TabKey);
    }
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (!file || !productId) return;

    setImageError("");
    const currentImages = productQuery.data?.images ?? [];
    if (currentImages.length >= MAX_IMAGES) {
      setImageError(`You can upload up to ${MAX_IMAGES} images per product.`);
      return;
    }
    if (!(ALLOWED_MIMES as readonly string[]).includes(file.type)) {
      setImageError("Only JPEG, PNG, and WebP images are supported.");
      return;
    }
    if (file.size > MAX_RAW_IMAGE_BYTES) {
      setImageError("Source image must be 15MB or smaller.");
      return;
    }

    try {
      const optimized = await compressProductImage(file);
      if (optimized.byteSize === 0 || optimized.byteSize > MAX_IMAGE_BYTES) {
        setImageError("Image remains over 5MB after optimization. Please choose a smaller image.");
        return;
      }
      await uploadImageMutation.mutateAsync({
        productId,
        fileName: file.name,
        mimeType: optimized.mimeType,
        base64: optimized.base64,
      });
      await Promise.all([
        utils.adminProducts.get.invalidate({ id: productId }),
        utils.adminProducts.list.invalidate(),
      ]);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Image upload failed.";
      setImageError(msg);
    }
  };

  const handleSaveAlt = async (imageId: number) => {
    setImageError("");
    try {
      await setImageAltMutation.mutateAsync({
        imageId,
        alt: (imageAlts[imageId] ?? "").trim(),
      });
      if (productId) {
        await utils.adminProducts.get.invalidate({ id: productId });
      }
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to save alt text.";
      setImageError(msg);
    }
  };

  const handleReorder = async (nextIds: number[]) => {
    if (!productId) return;
    setImageError("");
    try {
      await reorderImagesMutation.mutateAsync({
        productId,
        imageIds: nextIds,
      });
      await Promise.all([
        utils.adminProducts.get.invalidate({ id: productId }),
        utils.adminProducts.list.invalidate(),
      ]);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to reorder images.";
      setImageError(msg);
    }
  };

  const handleDeleteImageConfirm = async () => {
    if (!deleteImageTarget || !productId) return;
    setImageError("");
    try {
      await deleteImageMutation.mutateAsync({ imageId: deleteImageTarget.id });
      setDeleteImageTarget(null);
      await Promise.all([
        utils.adminProducts.get.invalidate({ id: productId }),
        utils.adminProducts.list.invalidate(),
      ]);
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to delete image.";
      setImageError(msg);
    }
  };

  const handleDeleteProduct = async () => {
    if (
      !productId ||
      !productQuery.data ||
      deleteConfirmSlug.trim() !== productQuery.data.slug
    ) {
      return;
    }
    setFormError("");
    try {
      await deleteMutation.mutateAsync({
        id: productId,
        confirmSlug: deleteConfirmSlug.trim(),
      });
      setShowDeleteDialog(false);
      await utils.adminProducts.list.invalidate();
      setLocation("/admin/products");
    } catch (err: unknown) {
      const msg =
        err &&
        typeof err === "object" &&
        "message" in err &&
        typeof (err as { message?: unknown }).message === "string"
          ? (err as { message: string }).message
          : "Unable to delete product.";
      setFormError(msg);
    }
  };

  const isHydratingInitialEdit =
    isEditing &&
    createdIdRef.current !== productId &&
    hydratedProductIdRef.current !== productId;

  if (isHydratingInitialEdit && productQuery.isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading product">
        <div className="skeleton-line !h-8 !w-56 !mt-0" />
        <div className="glass-card p-6 space-y-4">
          <div className="skeleton-line !h-10 !w-full" />
          <div className="skeleton-line !h-32 !w-full" />
        </div>
      </div>
    );
  }

  if (
    hasInvalidEditId ||
    (isEditing &&
      createdIdRef.current !== productId &&
      (productQuery.isError || (!productQuery.isLoading && !productQuery.data)))
  ) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setLocation("/admin/products")}
          className="text-link inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to products</span>
        </button>
        <div className="form-alert error" role="alert">
          {productQuery.error?.message || "Product not found."}
        </div>
      </div>
    );
  }

  const images = productQuery.data?.images ?? [];
  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSave} className="space-y-6 pb-20" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <button
            type="button"
            onClick={navigateBack}
            className="text-link inline-flex items-center gap-1.5 text-xs font-display uppercase tracking-wider bg-transparent border-0 p-0 cursor-pointer"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to products</span>
          </button>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight m-0">
            {isEditing ? form.name || "Edit product" : "Add new product"}
          </h2>
        </div>

        {isEditing && productQuery.data && (
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmSlug("");
              setShowDeleteDialog(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--line)] bg-white/80 dark:bg-white/10 font-display text-xs font-bold uppercase tracking-wider text-muted-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            <Trash2 size={14} aria-hidden="true" />
            <span>Delete product</span>
          </button>
        )}
      </div>

      {formError && (
        <div className="form-alert error" role="alert">
          {formError}
        </div>
      )}

      {formSuccess && (
        <div className="form-alert success" role="status">
          {formSuccess}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-5">
        <TabsList
          aria-label="Product form sections"
          className="w-full justify-start overflow-x-auto h-auto flex-wrap gap-1 bg-[var(--surface-2)] p-1.5 rounded-xl border border-[var(--line)]"
        >
          <TabsTrigger value="details" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Details
          </TabsTrigger>
          <TabsTrigger value="pricing" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Pricing
          </TabsTrigger>
          <TabsTrigger value="stock" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Colours &amp; stock ({form.variants.length})
          </TabsTrigger>
          <TabsTrigger value="images" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Images ({images.length})
          </TabsTrigger>
          <TabsTrigger value="policies" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Policies and care
          </TabsTrigger>
          <TabsTrigger value="tags" className="px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider">
            Tags
          </TabsTrigger>
        </TabsList>

        {/* DETAILS TAB */}
        <TabsContent value="details">
          <div className="glass-card p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="product-name" className="field-label">
                  <span>Name</span>
                  <span className="text-[#1e6bff]" aria-label="Required">
                    *
                  </span>
                </label>
                <input
                  id="product-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    clearFieldError("name");
                    if (!slugEditedManually) clearFieldError("slug");
                    setForm((prev) => ({
                      ...prev,
                      name: nextName,
                      slug: slugEditedManually ? prev.slug : slugifyName(nextName),
                    }));
                  }}
                  maxLength={200}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "product-name-error" : undefined
                  }
                  className={`field-input ${fieldErrors.name ? "field-error" : ""}`}
                />
                {fieldErrors.name && (
                  <p id="product-name-error" role="alert" className="error-text">
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="product-slug" className="field-label">
                  <span>Slug</span>
                  <span className="text-[#1e6bff]" aria-label="Required">
                    *
                  </span>
                </label>
                <input
                  id="product-slug"
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugEditedManually(true);
                    clearFieldError("slug");
                    setForm((prev) => ({
                      ...prev,
                      slug: e.target.value.toLowerCase(),
                    }));
                  }}
                  maxLength={120}
                  aria-invalid={Boolean(fieldErrors.slug)}
                  aria-describedby={
                    fieldErrors.slug ? "product-slug-error" : "product-slug-preview"
                  }
                  className={`field-input ${fieldErrors.slug ? "field-error" : ""}`}
                />
                <p
                  id="product-slug-preview"
                  className="text-xs text-muted-foreground mt-1 mb-0"
                >
                  Preview: <code>/product/{form.slug || "your-slug"}</code>
                </p>
                {fieldErrors.slug && (
                  <p id="product-slug-error" role="alert" className="error-text">
                    {fieldErrors.slug}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="product-category" className="field-label">
                  <span>Category</span>
                  <span className="text-[#1e6bff]" aria-label="Required">
                    *
                  </span>
                  {isEditing &&
                    productQuery.data?.category === "jersey" &&
                    form.category === "jersey" && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-display font-bold uppercase tracking-wider bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        Hidden category
                      </span>
                    )}
                </label>
                <select
                  id="product-category"
                  value={form.category}
                  onChange={(e) => {
                    const nextCategory = e.target.value as ActiveCategoryValue;
                    clearFieldError("category");
                    clearFieldError("sizes");
                    setForm((prev) => ({
                      ...prev,
                      category: nextCategory,
                      variants: prev.variants.map((v) => ({
                        ...v,
                        sizes: buildSizeRowsForCategory(nextCategory, v.sizes),
                      })),
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.category)}
                  className="field-input"
                >
                  {isEditing &&
                    productQuery.data?.category === "jersey" &&
                    form.category === "jersey" && (
                      <option value="jersey" disabled>
                        Jersey (hidden category)
                      </option>
                    )}
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {isEditing &&
                  productQuery.data?.category === "jersey" &&
                  form.category === "jersey" && (
                    <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 mb-0">
                      This product is in a hidden category and is excluded from the storefront. Choose an active category to make it eligible again.
                    </p>
                  )}
                {fieldErrors.category && (
                  <p role="alert" className="error-text">
                    {fieldErrors.category}
                  </p>
                )}
              </div>

              <div className="flex items-end pb-1">
                <label
                  htmlFor="product-published"
                  className="inline-flex items-center gap-3 cursor-pointer select-none"
                >
                  <input
                    id="product-published"
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isPublished: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#0057ff] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                  />
                  <span className="text-sm font-semibold text-foreground">
                    Published (Live on storefront)
                  </span>
                </label>
              </div>
            </div>

            {/* COLOURS SECTION (Summary + Quick Colour Management) */}
            <div className="space-y-4 pt-2 border-t border-[var(--line)]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-foreground m-0">
                    Colours ({form.variants.length})
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                    Add one or more colours. Manage per-size stock below or in the Colours &amp; stock tab.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearFieldError("variants");
                    setForm((prev) => ({
                      ...prev,
                      variants: [
                        ...prev.variants,
                        makeEmptyVariant(prev.category),
                      ],
                    }));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#0057ff]/30 bg-[#0057ff]/8 text-xs font-display font-bold uppercase tracking-wider text-[#0057ff] dark:text-[#6cb8ff] hover:bg-[#0057ff]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Add colour</span>
                </button>
              </div>

              {fieldErrors.variants && (
                <p role="alert" className="form-alert error m-0">
                  {fieldErrors.variants}
                </p>
              )}

              <div className="space-y-3">
                {form.variants.map((variant, vIdx) => (
                  <div
                    key={variant.clientKey}
                    className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/30 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold uppercase tracking-wider text-muted-foreground">
                        Colour #{vIdx + 1}
                        {vIdx === 0 ? " (Primary)" : ""}
                      </span>
                      <button
                        type="button"
                        disabled={form.variants.length <= 1}
                        onClick={() =>
                          setRemoveVariantTarget({
                            clientKey: variant.clientKey,
                            label: variant.color.trim() || `Colour #${vIdx + 1}`,
                            isSaved: Boolean(variant.id),
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider text-muted-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <Trash2 size={12} aria-hidden="true" />
                        <span>Remove colour</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor={`variant-color-${vIdx}`}
                          className="field-label"
                        >
                          <span>Colour name</span>
                          <span className="text-[#1e6bff]" aria-label="Required">
                            *
                          </span>
                        </label>
                        <input
                          id={`variant-color-${vIdx}`}
                          type="text"
                          value={variant.color}
                          onChange={(e) => {
                            const val = e.target.value;
                            clearFieldError("variants");
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((item) =>
                                item.clientKey === variant.clientKey
                                  ? { ...item, color: val }
                                  : item
                              ),
                            }));
                          }}
                          placeholder="e.g. Electric Blue, Washed Black"
                          maxLength={60}
                          className="field-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`variant-hex-${vIdx}`}
                          className="field-label"
                        >
                          <span>Colour hex (optional)</span>
                        </label>
                        <div className="flex items-center gap-2.5">
                          <input
                            type="color"
                            aria-label={`Pick swatch colour for ${variant.color || `colour ${vIdx + 1}`}`}
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(variant.colorHex)
                                ? variant.colorHex
                                : "#0057ff"
                            }
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              clearFieldError("variants");
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((item) =>
                                  item.clientKey === variant.clientKey
                                    ? { ...item, colorHex: val }
                                    : item
                                ),
                              }));
                            }}
                            className="w-11 h-10 rounded-lg border border-[var(--line)] bg-transparent p-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                          />
                          <input
                            id={`variant-hex-${vIdx}`}
                            type="text"
                            value={variant.colorHex}
                            onChange={(e) => {
                              const val = e.target.value;
                              clearFieldError("variants");
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((item) =>
                                  item.clientKey === variant.clientKey
                                    ? { ...item, colorHex: val }
                                    : item
                                ),
                              }));
                            }}
                            placeholder="#0057FF"
                            maxLength={7}
                            className="field-input"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Summary table */}
              <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 font-display uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5 px-3">Colour</th>
                      <th className="py-2.5 px-3 text-right">Total stock</th>
                      <th className="py-2.5 px-3">Sizes in stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.variants.map((variant, vIdx) => {
                      const summary = summarizeVariant(variant);
                      return (
                        <tr
                          key={variant.clientKey}
                          className="border-b border-[var(--line)]/50 last:border-b-0"
                        >
                          <td className="py-2 px-3 font-semibold">
                            <span className="inline-flex items-center gap-2">
                              <span
                                className="w-3 h-3 rounded-full border border-black/15 inline-block shrink-0"
                                style={{
                                  backgroundColor:
                                    /^#[0-9a-fA-F]{6}$/.test(variant.colorHex)
                                      ? variant.colorHex
                                      : "#0057ff",
                                }}
                                aria-hidden="true"
                              />
                              <span>
                                {variant.color.trim() || `Colour #${vIdx + 1}`}
                              </span>
                            </span>
                          </td>
                          <td className="py-2 px-3 text-right font-semibold tabular-nums">
                            {summary.totalStock.toLocaleString("en-IN")}
                          </td>
                          <td className="py-2 px-3 text-muted-foreground">
                            {summary.sizesInStock.length > 0
                              ? summary.sizesInStock.join(", ")
                              : "None"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <label htmlFor="product-description" className="field-label">
                <span>Description</span>
              </label>
              <textarea
                id="product-description"
                rows={4}
                value={form.description}
                onChange={(e) => {
                  clearFieldError("description");
                  setForm((prev) => ({ ...prev, description: e.target.value }));
                }}
                maxLength={2000}
                placeholder="Fabric weight, silhouette, fit, and design notes..."
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={
                  fieldErrors.description
                    ? "product-description-error"
                    : "product-description-count"
                }
                className={`field-input min-h-[110px] ${
                  fieldErrors.description ? "field-error" : ""
                }`}
              />
              <p
                id="product-description-count"
                className="text-xs text-muted-foreground mt-1 mb-0 text-right"
              >
                {form.description.length}/2000
              </p>
              {fieldErrors.description && (
                <p
                  id="product-description-error"
                  role="alert"
                  className="error-text"
                >
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* PRICING TAB */}
        <TabsContent value="pricing">
          <div className="glass-card p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="product-price" className="field-label">
                <span>Price (₹)</span>
                <span className="text-[#1e6bff]" aria-label="Required">
                  *
                </span>
              </label>
              <input
                id="product-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="1"
                max="1000000"
                value={form.priceRupees}
                onChange={(e) => {
                  clearFieldError("priceRupees");
                  setForm((prev) => ({ ...prev, priceRupees: e.target.value }));
                }}
                placeholder="e.g. 2999"
                aria-invalid={Boolean(fieldErrors.priceRupees)}
                aria-describedby={
                  fieldErrors.priceRupees ? "product-price-error" : undefined
                }
                className={`field-input ${
                  fieldErrors.priceRupees ? "field-error" : ""
                }`}
              />
              {fieldErrors.priceRupees && (
                <p id="product-price-error" role="alert" className="error-text">
                  {fieldErrors.priceRupees}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="product-compare-price" className="field-label">
                <span>Compare-at price (₹, optional)</span>
              </label>
              <input
                id="product-compare-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="1"
                max="1000000"
                value={form.compareAtPriceRupees}
                onChange={(e) => {
                  clearFieldError("compareAtPriceRupees");
                  setForm((prev) => ({
                    ...prev,
                    compareAtPriceRupees: e.target.value,
                  }));
                }}
                placeholder="Must be greater than price"
                aria-invalid={Boolean(fieldErrors.compareAtPriceRupees)}
                aria-describedby={
                  fieldErrors.compareAtPriceRupees
                    ? "product-compare-price-error"
                    : undefined
                }
                className={`field-input ${
                  fieldErrors.compareAtPriceRupees ? "field-error" : ""
                }`}
              />
              {fieldErrors.compareAtPriceRupees && (
                <p
                  id="product-compare-price-error"
                  role="alert"
                  className="error-text"
                >
                  {fieldErrors.compareAtPriceRupees}
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* STOCK TAB */}
        <TabsContent value="stock">
          <div className="glass-card p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-foreground m-0">
                  Colours &amp; inventory by size
                </p>
                <p className="text-xs text-muted-foreground mt-1 mb-0">
                  Empty stock means not offered (existing sizes are set to 0, never
                  deleted). Enter 0 for sold out.
                </p>
                <p className="text-xs text-muted-foreground mt-1 mb-0">
                  Trousers and denim use waist sizes 28 to 36. XXL is no longer
                  offered for tops.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearFieldError("variants");
                  setForm((prev) => ({
                    ...prev,
                    variants: [
                      ...prev.variants,
                      makeEmptyVariant(prev.category),
                    ],
                  }));
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#0057ff]/30 bg-[#0057ff]/8 text-xs font-display font-bold uppercase tracking-wider text-[#0057ff] dark:text-[#6cb8ff] hover:bg-[#0057ff]/15 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              >
                <Plus size={14} aria-hidden="true" />
                <span>Add colour</span>
              </button>
            </div>

            {(fieldErrors.variants || fieldErrors.sizes) && (
              <p role="alert" className="form-alert error m-0">
                {fieldErrors.variants || fieldErrors.sizes}
              </p>
            )}

            {/* Summary table */}
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 font-display uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 px-3">Colour</th>
                    <th className="py-2.5 px-3 text-right">Total stock</th>
                    <th className="py-2.5 px-3">Sizes in stock</th>
                  </tr>
                </thead>
                <tbody>
                  {form.variants.map((variant, vIdx) => {
                    const summary = summarizeVariant(variant);
                    return (
                      <tr
                        key={variant.clientKey}
                        className="border-b border-[var(--line)]/50 last:border-b-0"
                      >
                        <td className="py-2 px-3 font-semibold">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-3 h-3 rounded-full border border-black/15 inline-block shrink-0"
                              style={{
                                backgroundColor:
                                  /^#[0-9a-fA-F]{6}$/.test(variant.colorHex)
                                    ? variant.colorHex
                                    : "#0057ff",
                              }}
                              aria-hidden="true"
                            />
                            <span>
                              {variant.color.trim() || `Colour #${vIdx + 1}`}
                            </span>
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-semibold tabular-nums">
                          {summary.totalStock.toLocaleString("en-IN")}
                        </td>
                        <td className="py-2 px-3 text-muted-foreground">
                          {summary.sizesInStock.length > 0
                            ? summary.sizesInStock.join(", ")
                            : "None"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-5">
              {form.variants.map((variant, vIdx) => (
                <div
                  key={variant.clientKey}
                  className="p-4 sm:p-5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/25 space-y-4"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 min-w-[240px]">
                      <div>
                        <label
                          htmlFor={`stock-variant-color-${vIdx}`}
                          className="field-label"
                        >
                          <span>Colour #{vIdx + 1}</span>
                          <span className="text-[#1e6bff]" aria-label="Required">
                            *
                          </span>
                        </label>
                        <input
                          id={`stock-variant-color-${vIdx}`}
                          type="text"
                          value={variant.color}
                          onChange={(e) => {
                            const val = e.target.value;
                            clearFieldError("variants");
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((item) =>
                                item.clientKey === variant.clientKey
                                  ? { ...item, color: val }
                                  : item
                              ),
                            }));
                          }}
                          placeholder="e.g. Electric Blue"
                          maxLength={60}
                          className="field-input"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor={`stock-variant-hex-${vIdx}`}
                          className="field-label"
                        >
                          <span>Hex (optional)</span>
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            aria-label={`Pick swatch for ${variant.color || `colour ${vIdx + 1}`}`}
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(variant.colorHex)
                                ? variant.colorHex
                                : "#0057ff"
                            }
                            onChange={(e) => {
                              const val = e.target.value.toUpperCase();
                              clearFieldError("variants");
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((item) =>
                                  item.clientKey === variant.clientKey
                                    ? { ...item, colorHex: val }
                                    : item
                                ),
                              }));
                            }}
                            className="w-11 h-10 rounded-lg border border-[var(--line)] bg-transparent p-1 cursor-pointer"
                          />
                          <input
                            id={`stock-variant-hex-${vIdx}`}
                            type="text"
                            value={variant.colorHex}
                            onChange={(e) => {
                              const val = e.target.value;
                              clearFieldError("variants");
                              setForm((prev) => ({
                                ...prev,
                                variants: prev.variants.map((item) =>
                                  item.clientKey === variant.clientKey
                                    ? { ...item, colorHex: val }
                                    : item
                                ),
                              }));
                            }}
                            placeholder="#0057FF"
                            maxLength={7}
                            className="field-input"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={form.variants.length <= 1}
                      onClick={() =>
                        setRemoveVariantTarget({
                          clientKey: variant.clientKey,
                          label: variant.color.trim() || `Colour #${vIdx + 1}`,
                          isSaved: Boolean(variant.id),
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider text-muted-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Remove colour</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-[var(--line)] text-xs font-display uppercase tracking-wider text-muted-foreground">
                          <th className="py-2 pr-4">Size</th>
                          <th className="py-2 pr-4">Stock</th>
                          <th className="py-2 pr-4">Low-stock threshold</th>
                          <th className="py-2">State</th>
                        </tr>
                      </thead>
                      <tbody>
                        {variant.sizes.map((row, sIdx) => {
                          const stockVal =
                            row.stock.trim() === "" ? null : Number(row.stock);
                          const threshVal = Number(row.lowStockThreshold || "5");
                          const stateLabel =
                            stockVal === null
                              ? "Not offered"
                              : stockVal === 0
                              ? "Sold out"
                              : stockVal <= threshVal
                              ? "Low stock"
                              : "In stock";

                          return (
                            <tr
                              key={row.size}
                              className="border-b border-[var(--line)]/60"
                            >
                              <td className="py-2 pr-4 font-display font-bold">
                                {row.size}
                              </td>
                              <td className="py-2 pr-4 max-w-[160px]">
                                <label
                                  htmlFor={`variant-${vIdx}-size-stock-${row.size}`}
                                  className="sr-only"
                                >
                                  Stock for {variant.color || `colour ${vIdx + 1}`} size{" "}
                                  {row.size}
                                </label>
                                <input
                                  id={`variant-${vIdx}-size-stock-${row.size}`}
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  max="100000"
                                  step="1"
                                  value={row.stock}
                                  placeholder="Not offered"
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    clearFieldError("sizes");
                                    setForm((prev) => ({
                                      ...prev,
                                      variants: prev.variants.map((item) =>
                                        item.clientKey === variant.clientKey
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map((s, i) =>
                                                i === sIdx ? { ...s, stock: val } : s
                                              ),
                                            }
                                          : item
                                      ),
                                    }));
                                  }}
                                  className="field-input"
                                />
                              </td>
                              <td className="py-2 pr-4 max-w-[160px]">
                                <label
                                  htmlFor={`variant-${vIdx}-size-threshold-${row.size}`}
                                  className="sr-only"
                                >
                                  Low-stock threshold for{" "}
                                  {variant.color || `colour ${vIdx + 1}`} size {row.size}
                                </label>
                                <input
                                  id={`variant-${vIdx}-size-threshold-${row.size}`}
                                  type="number"
                                  inputMode="numeric"
                                  min="0"
                                  max="1000"
                                  step="1"
                                  value={row.lowStockThreshold}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    clearFieldError("sizes");
                                    setForm((prev) => ({
                                      ...prev,
                                      variants: prev.variants.map((item) =>
                                        item.clientKey === variant.clientKey
                                          ? {
                                              ...item,
                                              sizes: item.sizes.map((s, i) =>
                                                i === sIdx
                                                  ? { ...s, lowStockThreshold: val }
                                                  : s
                                              ),
                                            }
                                          : item
                                      ),
                                    }));
                                  }}
                                  className="field-input"
                                />
                              </td>
                              <td className="py-2 text-xs font-medium text-muted-foreground whitespace-nowrap">
                                {stateLabel}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        {/* IMAGES TAB */}
        <TabsContent value="images">
          <div className="glass-card p-5 sm:p-6 space-y-5">
            {!isEditing ? (
              <div className="py-10 text-center border border-dashed border-[var(--line)] rounded-xl">
                <p className="font-display text-base font-bold text-foreground m-0">
                  Save the product first
                </p>
                <p className="text-xs text-muted-foreground mt-1 mb-0">
                  Once the product is saved, you can upload up to {MAX_IMAGES}{" "}
                  images (JPEG, PNG, or WebP, max 5MB each).
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-foreground m-0">
                      Product images ({images.length}/{MAX_IMAGES})
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                      JPEG, PNG, or WebP up to 5MB each. Position 1 is the main
                      storefront thumbnail.
                    </p>
                  </div>

                  <div>
                    <input
                      ref={fileInputRef}
                      id="product-image-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageFileChange}
                      disabled={
                        uploadImageMutation.isPending ||
                        images.length >= MAX_IMAGES
                      }
                      className="sr-only"
                    />
                    <label
                      htmlFor="product-image-upload"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      className={`button-primary inline-flex items-center gap-2 text-xs px-4 py-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2 ${
                        uploadImageMutation.isPending ||
                        images.length >= MAX_IMAGES
                          ? "opacity-50 pointer-events-none"
                          : ""
                      }`}
                    >
                      <ImagePlus size={15} aria-hidden="true" />
                      <span>
                        {uploadImageMutation.isPending
                          ? "Uploading..."
                          : "Upload image"}
                      </span>
                    </label>
                  </div>
                </div>

                {imageError && (
                  <p className="form-alert error m-0" role="alert">
                    {imageError}
                  </p>
                )}

                {images.length === 0 ? (
                  <div className="py-10 text-center border border-dashed border-[var(--line)] rounded-xl">
                    <p className="text-sm text-muted-foreground m-0">
                      No images uploaded yet.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {images.map((img, idx) => {
                      const isMain = idx === 0;
                      const busy =
                        reorderImagesMutation.isPending ||
                        deleteImageMutation.isPending ||
                        setImageAltMutation.isPending;

                      const move = (targetIndex: number) => {
                        const ids = images.map((i) => i.id);
                        const [picked] = ids.splice(idx, 1);
                        ids.splice(targetIndex, 0, picked);
                        void handleReorder(ids);
                      };

                      return (
                        <div
                          key={img.id}
                          className="rounded-xl border border-[var(--line)] bg-white/75 dark:bg-white/5 overflow-hidden flex flex-col"
                        >
                          <div className="relative aspect-[4/5] bg-[var(--surface-2)]">
                            <img
                              src={img.url}
                              alt={img.alt || form.name}
                              className="w-full h-full object-cover"
                            />
                            {isMain && (
                              <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-display font-bold uppercase tracking-wider bg-[#0057ff] text-white shadow">
                                Main
                              </span>
                            )}
                          </div>

                          <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                            <div>
                              <label
                                htmlFor={`image-alt-${img.id}`}
                                className="block text-[11px] font-display font-bold uppercase tracking-wider text-muted-foreground mb-1"
                              >
                                Alt text
                              </label>
                              <div className="flex gap-1.5">
                                <input
                                  id={`image-alt-${img.id}`}
                                  type="text"
                                  value={imageAlts[img.id] ?? ""}
                                  onChange={(e) =>
                                    setImageAlts((prev) => ({
                                      ...prev,
                                      [img.id]: e.target.value,
                                    }))
                                  }
                                  maxLength={200}
                                  className="field-input !py-1.5 !text-xs"
                                />
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void handleSaveAlt(img.id)}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#0057ff]/25 text-[11px] font-display font-bold uppercase tracking-wider hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                                >
                                  Save
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                disabled={busy || idx === 0}
                                onClick={() => move(idx - 1)}
                                aria-label={`Move image ${idx + 1} up`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--line)] text-[11px] font-display font-bold uppercase tracking-wider hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                              >
                                <ArrowUp size={12} aria-hidden="true" />
                                <span>Move up</span>
                              </button>

                              <button
                                type="button"
                                disabled={busy || idx === images.length - 1}
                                onClick={() => move(idx + 1)}
                                aria-label={`Move image ${idx + 1} down`}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--line)] text-[11px] font-display font-bold uppercase tracking-wider hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                              >
                                <ArrowDown size={12} aria-hidden="true" />
                                <span>Move down</span>
                              </button>

                              {!isMain && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => move(0)}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#0057ff]/25 text-[11px] font-display font-bold uppercase tracking-wider text-[#0057ff] hover:bg-[#0057ff]/10 cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                                >
                                  <Star size={12} aria-hidden="true" />
                                  <span>Set as main</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy}
                                aria-label={`Delete image ${idx + 1}`}
                                onClick={() =>
                                  setDeleteImageTarget({
                                    id: img.id,
                                    url: img.url,
                                  })
                                }
                                className="ml-auto inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--line)] text-muted-foreground hover:border-[#0057ff] hover:text-[#0057ff] cursor-pointer disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </TabsContent>

        {/* POLICIES AND CARE TAB */}
        <TabsContent value="policies">
          <div className="glass-card p-5 sm:p-6 space-y-5">
            <p className="text-xs text-muted-foreground m-0">
              Leave blank to use the default.
            </p>

            <div>
              <label htmlFor="product-care" className="field-label">
                <span>Care instructions (one item per line, max 10 lines)</span>
              </label>
              <textarea
                id="product-care"
                rows={4}
                value={form.careText}
                onChange={(e) => {
                  clearFieldError("careInstructions");
                  setForm((prev) => ({ ...prev, careText: e.target.value }));
                }}
                placeholder={DEFAULT_CARE_INSTRUCTIONS}
                aria-invalid={Boolean(fieldErrors.careInstructions)}
                className={`field-input min-h-[100px] ${
                  fieldErrors.careInstructions ? "field-error" : ""
                }`}
              />
              {fieldErrors.careInstructions && (
                <p role="alert" className="error-text">
                  {fieldErrors.careInstructions}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="product-replacement-policy" className="field-label">
                <span>Replacement policy</span>
              </label>
              <textarea
                id="product-replacement-policy"
                rows={3}
                value={form.replacementPolicy}
                onChange={(e) => {
                  clearFieldError("replacementPolicy");
                  setForm((prev) => ({
                    ...prev,
                    replacementPolicy: e.target.value,
                  }));
                }}
                maxLength={1000}
                placeholder={DEFAULT_REPLACEMENT_POLICY}
                aria-invalid={Boolean(fieldErrors.replacementPolicy)}
                className={`field-input min-h-[84px] ${
                  fieldErrors.replacementPolicy ? "field-error" : ""
                }`}
              />
              {fieldErrors.replacementPolicy && (
                <p role="alert" className="error-text">
                  {fieldErrors.replacementPolicy}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="product-return-policy" className="field-label">
                <span>Return policy</span>
              </label>
              <textarea
                id="product-return-policy"
                rows={3}
                value={form.returnPolicy}
                onChange={(e) => {
                  clearFieldError("returnPolicy");
                  setForm((prev) => ({ ...prev, returnPolicy: e.target.value }));
                }}
                maxLength={1000}
                placeholder={DEFAULT_RETURN_POLICY}
                aria-invalid={Boolean(fieldErrors.returnPolicy)}
                className={`field-input min-h-[84px] ${
                  fieldErrors.returnPolicy ? "field-error" : ""
                }`}
              />
              {fieldErrors.returnPolicy && (
                <p role="alert" className="error-text">
                  {fieldErrors.returnPolicy}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="product-size-guide" className="field-label">
                <span>Size guide</span>
              </label>
              <textarea
                id="product-size-guide"
                rows={4}
                value={form.sizeGuide}
                onChange={(e) => {
                  clearFieldError("sizeGuide");
                  setForm((prev) => ({ ...prev, sizeGuide: e.target.value }));
                }}
                maxLength={2000}
                placeholder="Optional fit and measurement details. Leave blank to use the default."
                aria-invalid={Boolean(fieldErrors.sizeGuide)}
                className={`field-input min-h-[100px] ${
                  fieldErrors.sizeGuide ? "field-error" : ""
                }`}
              />
              {fieldErrors.sizeGuide && (
                <p role="alert" className="error-text">
                  {fieldErrors.sizeGuide}
                </p>
              )}
            </div>
          </div>
        </TabsContent>

        {/* TAGS TAB */}
        <TabsContent value="tags">
          <div className="glass-card p-5 sm:p-6 space-y-4">
            <p className="text-sm font-semibold text-foreground m-0">
              Collection & merchandising tags
            </p>
            {fieldErrors.tags && (
              <p role="alert" className="error-text m-0">
                {fieldErrors.tags}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TAG_OPTIONS.map((opt) => {
                const checked = form.tags.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    htmlFor={`product-tag-${opt.value}`}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? "border-[#0057ff] bg-[#0057ff]/8"
                        : "border-[var(--line)] bg-white/70 dark:bg-white/5 hover:border-[#0057ff]/50"
                    }`}
                  >
                    <input
                      id={`product-tag-${opt.value}`}
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        const isChecked = e.target.checked;
                        setForm((prev) => ({
                          ...prev,
                          tags: isChecked
                            ? Array.from(new Set([...prev.tags, opt.value]))
                            : prev.tags.filter((t) => t !== opt.value),
                        }));
                      }}
                      className="w-4 h-4 accent-[#0057ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                    />
                    <span className="text-sm font-medium text-foreground">
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </TabsContent>

        {/* Step Navigation Controls (above sticky footer) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div>
            {prevTab && (
              <button
                type="button"
                onClick={handleBackStep}
                disabled={isSaving}
                aria-label={`Back to ${TAB_LABELS[prevTab].toLowerCase()}`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--line)] bg-white/80 dark:bg-white/10 font-display text-xs font-bold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={() =>
              void performSave({ advanceOnSuccess: nextTab !== null })
            }
            aria-label={
              nextTab
                ? `Save ${TAB_LABELS[activeTab].toLowerCase()} and continue to ${TAB_LABELS[nextTab].toLowerCase()}`
                : "Save product"
            }
            className="button-primary inline-flex items-center gap-1.5 text-xs px-5 py-2.5"
          >
            <span>
              {isSaving
                ? "Saving..."
                : nextTab
                ? "Save and continue"
                : "Save product"}
            </span>
            {nextTab && !isSaving && <ArrowRight size={14} aria-hidden="true" />}
          </button>
        </div>
      </Tabs>

      {/* Sticky Footer */}
      <div className="sticky bottom-3 z-20 glass-card px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 border border-[#0057ff]/20">
        <span className="text-xs text-muted-foreground">
          {isDirty ? "You have unsaved changes." : "All changes saved."}
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={navigateBack}
            className="px-4 py-2 rounded-full border border-[var(--line)] bg-white/80 dark:bg-white/10 font-display text-xs font-bold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="button-primary text-xs px-6 py-2.5"
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* Remove Colour Confirmation Dialog */}
      <Dialog
        open={removeVariantTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRemoveVariantTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove colour?</DialogTitle>
            <DialogDescription>
              {removeVariantTarget?.isSaved
                ? `Removing "${removeVariantTarget.label}" will unpublish this colour variant from the storefront when you save. Its size rows and stock history are kept and never deleted.`
                : `Remove "${removeVariantTarget?.label}" from this product form?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setRemoveVariantTarget(null)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!removeVariantTarget) return;
                clearFieldError("variants");
                clearFieldError("sizes");
                setForm((prev) => {
                  if (prev.variants.length <= 1) return prev;
                  return {
                    ...prev,
                    variants: prev.variants.filter(
                      (v) => v.clientKey !== removeVariantTarget.clientKey
                    ),
                  };
                });
                setRemoveVariantTarget(null);
              }}
              className="button-primary text-xs px-5 py-2"
            >
              {removeVariantTarget?.isSaved ? "Unpublish colour" : "Remove colour"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Image Confirmation Dialog */}
      <Dialog
        open={deleteImageTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteImageTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete image?</DialogTitle>
            <DialogDescription>
              This removes the image from the product and deletes it from storage.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setDeleteImageTarget(null)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteImageMutation.isPending}
              onClick={handleDeleteImageConfirm}
              className="button-primary text-xs px-5 py-2"
            >
              {deleteImageMutation.isPending ? "Deleting..." : "Delete image"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation Dialog */}
      <Dialog
        open={showDeleteDialog}
        onOpenChange={(open) => {
          setShowDeleteDialog(open);
          if (!open) setDeleteConfirmSlug("");
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this product?</DialogTitle>
            <DialogDescription>
              Type{" "}
              <code className="px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-foreground">
                {productQuery.data?.slug}
              </code>{" "}
              to permanently delete this product and its images.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <label
              htmlFor="form-delete-confirm-slug"
              className="block text-xs font-display font-bold uppercase tracking-wider text-muted-foreground"
            >
              Confirm slug
            </label>
            <input
              id="form-delete-confirm-slug"
              type="text"
              value={deleteConfirmSlug}
              onChange={(e) => setDeleteConfirmSlug(e.target.value)}
              placeholder={productQuery.data?.slug ?? ""}
              autoComplete="off"
              className="field-input"
            />
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setShowDeleteDialog(false)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                deleteMutation.isPending ||
                !productQuery.data ||
                deleteConfirmSlug.trim() !== productQuery.data.slug
              }
              onClick={handleDeleteProduct}
              className="button-primary text-xs px-5 py-2 disabled:opacity-40"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unsaved Changes Leave Confirmation Dialog */}
      <Dialog open={showLeaveDialog} onOpenChange={setShowLeaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Discard unsaved changes?</DialogTitle>
            <DialogDescription>
              You have unsaved edits on this product. Leaving now will discard
              them.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setShowLeaveDialog(false)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Stay on page
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLeaveDialog(false);
                setLocation("/admin/products");
              }}
              className="button-primary text-xs px-5 py-2"
            >
              Discard changes
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}
