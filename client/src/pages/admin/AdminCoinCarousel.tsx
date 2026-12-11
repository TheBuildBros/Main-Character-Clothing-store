import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  Disc,
  Eye,
  EyeOff,
  Link as LinkIcon,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

type AllowedCarouselMime = "image/jpeg" | "image/png" | "image/webp";

const ACCEPTED_MIME_TYPES = new Set<string>([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_RAW_UPLOAD_BYTES = 20 * 1024 * 1024;
const MAX_SERVER_UPLOAD_BYTES = 5 * 1024 * 1024;
const RECOMPRESS_BASE64_THRESHOLD = 620_000;
const AUTO_REHOST_BYTES_THRESHOLD = 250 * 1024;

function resolveAllowedMime(file: File): AllowedCarouselMime | null {
  if (
    file.type === "image/jpeg" ||
    file.type === "image/png" ||
    file.type === "image/webp"
  ) {
    return file.type;
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return null;
}

function normalizeAllowedMime(mime: string): AllowedCarouselMime {
  if (mime === "image/png" || mime === "image/webp") return mime;
  return "image/jpeg";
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

function encodeResizedCanvas(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): {
  mimeType: AllowedCarouselMime;
  dataBase64: string;
  scaled: boolean;
} | null {
  const scale = Math.min(
    maxDimension / img.naturalWidth,
    maxDimension / img.naturalHeight,
    1
  );
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, width, height);

  let dataUrl = canvas.toDataURL("image/webp", quality);
  let outputMime: AllowedCarouselMime = "image/webp";
  if (!dataUrl.startsWith("data:image/webp")) {
    dataUrl = canvas.toDataURL("image/jpeg", Math.min(0.85, quality + 0.02));
    outputMime = "image/jpeg";
  }

  return { mimeType: outputMime, dataBase64: dataUrl, scaled: scale < 1 };
}

async function compressCarouselImage(
  source: Blob,
  fallbackMime?: string
): Promise<{
  mimeType: AllowedCarouselMime;
  dataBase64: string;
  byteSize: number;
}> {
  const rawBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read image data"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("File read failed"));
    reader.readAsDataURL(source);
  });

  const resolvedFallbackMime = normalizeAllowedMime(fallbackMime || source.type);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = rawBase64;
    });

    let encoded = encodeResizedCanvas(img, 1600, 0.8);
    if (encoded && encoded.dataBase64.length > RECOMPRESS_BASE64_THRESHOLD) {
      const smaller = encodeResizedCanvas(img, 1440, 0.72);
      if (smaller && smaller.dataBase64.length < encoded.dataBase64.length) {
        encoded = smaller;
      }
    }

    if (
      encoded &&
      (encoded.dataBase64.length < rawBase64.length ||
        encoded.scaled ||
        resolvedFallbackMime !== "image/webp")
    ) {
      return {
        mimeType: encoded.mimeType,
        dataBase64: encoded.dataBase64,
        byteSize: estimateBase64ByteSize(encoded.dataBase64),
      };
    }
  } catch {
    // Fall back to original bytes if canvas encoding is unavailable
  }

  return {
    mimeType: resolvedFallbackMime,
    dataBase64: rawBase64,
    byteSize: estimateBase64ByteSize(rawBase64),
  };
}

function optimizeExternalImageUrl(rawUrl: string): string {
  if (!/^https?:\/\//i.test(rawUrl)) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();

    if (host === "images.unsplash.com") {
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", "crop");
      parsed.searchParams.set("q", "80");
      const currentW = Number(parsed.searchParams.get("w") ?? "0");
      if (!Number.isFinite(currentW) || currentW <= 0 || currentW > 1600) {
        parsed.searchParams.set("w", "1600");
      }
      return parsed.toString();
    }

    if (host === "images.pexels.com") {
      parsed.searchParams.set("auto", "compress");
      parsed.searchParams.set("cs", "tinysrgb");
      const currentW = Number(parsed.searchParams.get("w") ?? "0");
      if (!Number.isFinite(currentW) || currentW <= 0 || currentW > 1600) {
        parsed.searchParams.set("w", "1600");
      }
      return parsed.toString();
    }
  } catch {
    return rawUrl;
  }
  return rawUrl;
}

export default function AdminCoinCarousel() {
  useMeta({
    title: "Admin | main character cultr — Coin carousel",
    robots: "noindex, nofollow",
  });

  const utils = trpc.useUtils();
  const slidesQuery = trpc.adminCoinCarousel.list.useQuery();
  const catalogQuery = trpc.catalog.listProducts.useQuery(
    { limit: 24 },
    { retry: false, refetchOnWindowFocus: false }
  );

  const uploadMutation = trpc.adminCoinCarousel.uploadImage.useMutation();
  const addUrlMutation = trpc.adminCoinCarousel.addImageUrl.useMutation();
  const updateAltMutation = trpc.adminCoinCarousel.updateAlt.useMutation();
  const reorderMutation = trpc.adminCoinCarousel.reorder.useMutation();
  const toggleMutation = trpc.adminCoinCarousel.toggleActive.useMutation();
  const deleteMutation = trpc.adminCoinCarousel.delete.useMutation();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [altDrafts, setAltDrafts] = useState<Record<number, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const slides = slidesQuery.data ?? [];
  const productChoices = (catalogQuery.data ?? []).filter((p) => {
    const url = p.images[0]?.url ?? p.imageUrl;
    if (!url) return false;
    const normalizedName = p.name.trim().toLowerCase();
    return !slides.some(
      (s) => s.url === url || s.alt.trim().toLowerCase() === normalizedName
    );
  });

  useEffect(() => {
    if (!slidesQuery.data) return;
    setAltDrafts((prev) => {
      const next: Record<number, string> = {};
      for (const slide of slidesQuery.data) {
        next[slide.id] =
          prev[slide.id] !== undefined ? prev[slide.id] : slide.alt;
      }
      return next;
    });
  }, [slidesQuery.data]);

  const refreshAll = async () => {
    await Promise.all([
      utils.adminCoinCarousel.list.invalidate(),
      utils.adminCoinCarousel.getActive.invalidate(),
    ]);
  };

  const addOptimizedUrlOrRehost = async (rawUrl: string, alt?: string) => {
    const normalizedUrl = optimizeExternalImageUrl(rawUrl);

    let uploadedOptimized = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    try {
      const res = await fetch(normalizedUrl, {
        mode: "cors",
        signal: controller.signal,
      });
      if (res.ok) {
        const blob = await res.blob();
        const blobMime = blob.type.toLowerCase();
        if (
          ACCEPTED_MIME_TYPES.has(blobMime) &&
          blob.size <= MAX_RAW_UPLOAD_BYTES &&
          (blobMime !== "image/webp" || blob.size > AUTO_REHOST_BYTES_THRESHOLD)
        ) {
          const optimized = await compressCarouselImage(blob, blobMime);
          if (
            optimized.byteSize > 0 &&
            optimized.byteSize <= MAX_SERVER_UPLOAD_BYTES
          ) {
            await uploadMutation.mutateAsync({
              mimeType: optimized.mimeType,
              dataBase64: optimized.dataBase64,
              alt,
            });
            uploadedOptimized = true;
          }
        }
      }
    } catch {
      // CORS/timeout fallback: store normalized URL directly below
    } finally {
      window.clearTimeout(timer);
    }

    if (!uploadedOptimized) {
      await addUrlMutation.mutateAsync({
        url: normalizedUrl,
        alt,
      });
    }
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;
    setError("");
    setNotice("");
    setIsOptimizing(true);

    try {
      let uploadedCount = 0;
      for (const file of files) {
        const mime = resolveAllowedMime(file);
        if (!mime) {
          throw new Error(
            `Unsupported image type: ${file.name}. Use JPG, PNG, or WEBP.`
          );
        }
        if (file.size > MAX_RAW_UPLOAD_BYTES) {
          throw new Error(`${file.name} exceeds the 20 MB source limit.`);
        }
        const optimized = await compressCarouselImage(file, mime);
        if (
          optimized.byteSize === 0 ||
          optimized.byteSize > MAX_SERVER_UPLOAD_BYTES
        ) {
          throw new Error(
            `${file.name} remains above 5 MB after optimization. Please choose a smaller image.`
          );
        }
        await uploadMutation.mutateAsync({
          mimeType: optimized.mimeType,
          dataBase64: optimized.dataBase64,
          alt: file.name.replace(/\.[^.]+$/, ""),
        });
        uploadedCount++;
      }
      await refreshAll();
      setNotice(
        `Added ${uploadedCount} optimized ${
          uploadedCount === 1 ? "photograph" : "photographs"
        } to the coin carousel.`
      );
    } catch (err: any) {
      setError(err?.message?.split("\n")[0] || "Upload failed.");
    } finally {
      setIsOptimizing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleAddUrl = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setNotice("");
    const trimmed = imageUrl.trim();
    if (!trimmed) {
      setError("Enter an image URL or /images/... path.");
      return;
    }

    setIsOptimizing(true);
    try {
      await addOptimizedUrlOrRehost(trimmed, imageAlt.trim() || undefined);
      setImageUrl("");
      setImageAlt("");
      await refreshAll();
      setNotice("Added photograph to the coin carousel.");
    } catch (err: any) {
      setError(err?.message?.split("\n")[0] || "Could not add image URL.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleQuickAddProductPhoto = async (url: string, name: string) => {
    setError("");
    setNotice("");
    setIsOptimizing(true);
    try {
      await addOptimizedUrlOrRehost(url, name);
      await refreshAll();
      setNotice(`Added "${name}" photo to the coin carousel.`);
    } catch (err: any) {
      setError(err?.message?.split("\n")[0] || "Could not add product photo.");
    } finally {
      setIsOptimizing(false);
    }
  };

  const handleSaveAlt = async (id: number) => {
    setError("");
    setNotice("");
    const nextAlt = (altDrafts[id] ?? "").trim();
    try {
      const updated = await updateAltMutation.mutateAsync({ id, alt: nextAlt });
      setAltDrafts((prev) => ({ ...prev, [id]: updated.alt }));
      await refreshAll();
      setNotice("Updated image alt text.");
    } catch (err: any) {
      setError(err?.message?.split("\n")[0] || "Could not update alt text.");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;
    setError("");
    const reordered = [...slides];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    try {
      await reorderMutation.mutateAsync({ ids: reordered.map((s) => s.id) });
      await refreshAll();
    } catch (err: any) {
      setError(err?.message?.split("\n")[0] || "Could not reorder slides.");
    }
  };

  const handleToggle = async (id: number, currentActive: boolean) => {
    setError("");
    try {
      await toggleMutation.mutateAsync({ id, isActive: !currentActive });
      await refreshAll();
    } catch (err: any) {
      setError(
        err?.message?.split("\n")[0] || "Could not update slide visibility."
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (confirmDeleteId === null) return;
    const targetId = confirmDeleteId;
    setError("");
    setNotice("");
    try {
      await deleteMutation.mutateAsync({ id: targetId });
      setConfirmDeleteId(null);
      await refreshAll();
      setNotice("Removed photograph from the coin carousel.");
    } catch (err: any) {
      setConfirmDeleteId(null);
      setError(err?.message?.split("\n")[0] || "Could not remove slide.");
    }
  };

  const busy =
    isOptimizing ||
    uploadMutation.isPending ||
    addUrlMutation.isPending ||
    updateAltMutation.isPending ||
    reorderMutation.isPending ||
    toggleMutation.isPending ||
    deleteMutation.isPending;

  const slidePendingDelete =
    confirmDeleteId !== null
      ? slides.find((s) => s.id === confirmDeleteId) ?? null
      : null;

  return (
    <div className="space-y-6">
      <div>
        <span className="eyebrow">STOREFRONT MEDIA</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Coin Carousel
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground m-0">
          Images play one after another on the coin. Only active images are shown.
        </p>
      </div>

      {(error || slidesQuery.isError) && (
        <div className="form-alert error" role="alert">
          {error ||
            slidesQuery.error?.message ||
            "Unable to load coin carousel images."}
        </div>
      )}
      {notice && (
        <div className="form-alert success" role="status">
          {notice}
        </div>
      )}

      {/* Upload & URL Add Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="glass-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center">
              <Upload size={17} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-base font-semibold m-0">
                Upload photographs
              </h3>
              <p className="text-xs text-muted-foreground m-0">
                JPG, PNG, or WEBP — auto-resized &amp; compressed to fast WebP on upload.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleFileUpload}
            className="hidden"
            id="coin-carousel-file-upload"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="button-primary w-full"
          >
            <Upload size={15} aria-hidden="true" />
            <span>
              {isOptimizing || uploadMutation.isPending
                ? "Optimizing & uploading..."
                : "Select photos to upload"}
            </span>
          </button>
        </section>

        <section className="glass-card p-5 sm:p-6">
          <form onSubmit={handleAddUrl} className="space-y-3" noValidate>
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-9 h-9 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center">
                <LinkIcon size={17} aria-hidden="true" />
              </div>
              <div>
                <h3 className="font-display text-base font-semibold m-0">
                  Add photo by URL
                </h3>
                <p className="text-xs text-muted-foreground m-0">
                  Paste an image URL or local /images/... path.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="coin-carousel-url" className="sr-only">
                  Image URL
                </label>
                <input
                  id="coin-carousel-url"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /images/main-character-1.webp"
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="coin-carousel-alt" className="sr-only">
                  Alt description
                </label>
                <input
                  id="coin-carousel-alt"
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="Alt description (optional)"
                  className="field-input"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="button-primary w-full"
            >
              <Plus size={15} aria-hidden="true" />
              <span>
                {isOptimizing || addUrlMutation.isPending
                  ? "Optimizing & adding..."
                  : "Add image URL"}
              </span>
            </button>
          </form>
        </section>
      </div>

      {/* Quick Pick from Product Catalog */}
      {productChoices.length > 0 && (
        <section className="glass-card p-5 sm:p-6 space-y-3">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground m-0">
            Quick add from product photographs
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
            {productChoices.slice(0, 8).map((prod) => {
              const url = prod.images[0]?.url ?? prod.imageUrl ?? "";
              if (!url) return null;
              return (
                <button
                  key={prod.slug}
                  type="button"
                  disabled={busy}
                  onClick={() => handleQuickAddProductPhoto(url, prod.name)}
                  title={`Add ${prod.name} photograph`}
                  className="group relative aspect-[4/5] rounded-xl overflow-hidden border border-[var(--line)] hover:border-[#0057ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
                >
                  <img
                    src={url}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute inset-0 bg-[#0047ff]/0 group-hover:bg-[#0047ff]/40 transition-colors flex items-center justify-center text-white opacity-0 group-hover:opacity-100">
                    <Plus size={20} />
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Coin Carousel Slides List */}
      <section className="glass-card overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-[var(--line)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Disc size={18} className="text-[#0057ff]" aria-hidden="true" />
            <h3 className="font-display text-base font-bold m-0">
              Coin photographs ({slides.length})
            </h3>
          </div>
        </div>

        {slidesQuery.isLoading ? (
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="skeleton-image !aspect-[16/10]" />
            ))}
          </div>
        ) : slides.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-foreground m-0">
              No coin images yet. The coin shows its default image until you add one.
            </p>
            <p className="text-xs text-muted-foreground m-0">
              Upload photos above or quick-add from your products to customize the landing page coin carousel.
            </p>
          </div>
        ) : (
          <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {slides.map((slide, idx) => {
              const draftAlt = altDrafts[slide.id] ?? slide.alt;
              const altChanged = draftAlt.trim() !== slide.alt;

              return (
                <article
                  key={slide.id}
                  className="rounded-2xl overflow-hidden border border-[var(--line)] bg-white/60 dark:bg-white/5 flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-[var(--surface-2)] overflow-hidden">
                    <img
                      src={slide.url}
                      alt={slide.alt}
                      className={`w-full h-full object-cover transition-opacity ${
                        slide.isActive ? "opacity-100" : "opacity-45"
                      }`}
                    />
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-black/60 text-white">
                      #{idx + 1} · {slide.isActive ? "Visible" : "Hidden"}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="flex items-center gap-1.5">
                      <label htmlFor={`coin-slide-alt-${slide.id}`} className="sr-only">
                        Alt text for slide {idx + 1}
                      </label>
                      <input
                        id={`coin-slide-alt-${slide.id}`}
                        type="text"
                        maxLength={200}
                        value={draftAlt}
                        onChange={(e) =>
                          setAltDrafts((prev) => ({
                            ...prev,
                            [slide.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && altChanged) {
                            e.preventDefault();
                            void handleSaveAlt(slide.id);
                          }
                        }}
                        placeholder="Alt description"
                        className="field-input !py-1.5 !text-xs flex-1 min-w-0"
                      />
                      <button
                        type="button"
                        disabled={busy || !altChanged}
                        onClick={() => handleSaveAlt(slide.id)}
                        aria-label={`Save alt text for slide ${idx + 1}`}
                        className="w-8 h-8 rounded-full border border-[var(--line)] inline-flex items-center justify-center shrink-0 hover:border-[#0057ff] hover:text-[#0057ff] disabled:opacity-40"
                      >
                        <Check size={14} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy || idx === 0}
                          onClick={() => handleMove(idx, -1)}
                          aria-label={`Move slide ${idx + 1} earlier`}
                          className="w-8 h-8 rounded-full border border-[var(--line)] inline-flex items-center justify-center hover:border-[#0057ff] hover:text-[#0057ff] disabled:opacity-40"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={busy || idx === slides.length - 1}
                          onClick={() => handleMove(idx, 1)}
                          aria-label={`Move slide ${idx + 1} later`}
                          className="w-8 h-8 rounded-full border border-[var(--line)] inline-flex items-center justify-center hover:border-[#0057ff] hover:text-[#0057ff] disabled:opacity-40"
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggle(slide.id, slide.isActive)}
                          aria-label={
                            slide.isActive ? "Hide photograph" : "Show photograph"
                          }
                          className="px-2.5 h-8 rounded-full border border-[var(--line)] inline-flex items-center gap-1.5 text-[11px] font-semibold hover:border-[#0057ff] hover:text-[#0057ff]"
                        >
                          {slide.isActive ? (
                            <EyeOff size={13} />
                          ) : (
                            <Eye size={13} />
                          )}
                          <span>{slide.isActive ? "Hide" : "Show"}</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(slide.id)}
                          aria-label={`Delete slide ${idx + 1}`}
                          className="w-8 h-8 rounded-full border border-[var(--line)] inline-flex items-center justify-center text-red-500 hover:border-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={confirmDeleteId !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) {
            setConfirmDeleteId(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove coin photograph?</DialogTitle>
            <DialogDescription>
              This removes the photograph from the coin carousel.
              {slides.length === 1
                ? " The landing page coin will show its default image until you add another."
                : ""}
            </DialogDescription>
          </DialogHeader>

          {slidePendingDelete && (
            <div className="aspect-[16/10] w-full rounded-xl overflow-hidden border border-[var(--line)] bg-[var(--surface-2)]">
              <img
                src={slidePendingDelete.url}
                alt={slidePendingDelete.alt}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          <DialogFooter>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => setConfirmDeleteId(null)}
              className="px-4 h-10 rounded-full border border-[var(--line)] text-xs font-semibold hover:border-[#0057ff] hover:text-[#0057ff] disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={handleConfirmDelete}
              className="px-4 h-10 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50"
            >
              {deleteMutation.isPending ? "Removing..." : "Remove photograph"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
