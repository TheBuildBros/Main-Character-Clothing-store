import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Image as ImageIcon, RotateCcw, Upload } from "lucide-react";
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

const DEFAULT_COIN_IMAGE_URL = "/images/main-character-1.webp";
const MAX_COIN_IMAGE_BYTES = 5 * 1024 * 1024;

type AllowedCoinImageMime = "image/jpeg" | "image/png" | "image/webp";

function resolveAllowedMime(file: File): AllowedCoinImageMime | null {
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

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read selected file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (
    err &&
    typeof err === "object" &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string" &&
    (err as { message: string }).message.trim().length > 0
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

export default function AdminHomepage() {
  useMeta({
    title: "Admin | MainCharacterCulture — Homepage",
    robots: "noindex, nofollow",
  });

  const utils = trpc.useUtils();
  const coinImageQuery = trpc.adminHomepage.getCoinImage.useQuery();
  const uploadMutation = trpc.adminHomepage.uploadCoinImage.useMutation();
  const resetMutation = trpc.adminHomepage.resetCoinImage.useMutation();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedMime, setSelectedMime] = useState<AllowedCoinImageMime | null>(
    null
  );
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const currentUrl = coinImageQuery.data?.url ?? null;
  const activePreviewUrl =
    localPreviewUrl ?? currentUrl ?? DEFAULT_COIN_IMAGE_URL;
  const isBusy = uploadMutation.isPending || resetMutation.isPending;

  useEffect(() => {
    setPreviewBroken(false);
  }, [activePreviewUrl]);

  const clearSelection = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    setLocalPreviewUrl(null);
    setSelectedFile(null);
    setSelectedMime(null);
    setPreviewBroken(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setErrorMessage("");
    setStatusMessage("");

    const file = event.target.files?.[0];
    if (!file) {
      clearSelection();
      return;
    }

    const mime = resolveAllowedMime(file);
    if (!mime) {
      clearSelection();
      setErrorMessage("Only JPEG, PNG, and WebP images are supported.");
      return;
    }

    if (file.size === 0 || file.size > MAX_COIN_IMAGE_BYTES) {
      clearSelection();
      setErrorMessage("Image must be between 1 byte and 5 MB.");
      return;
    }

    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setSelectedMime(mime);
    setLocalPreviewUrl(objectUrl);
    setPreviewBroken(false);
  };

  const handleSave = async () => {
    if (!selectedFile || !selectedMime || isBusy) return;
    setErrorMessage("");
    setStatusMessage("");

    try {
      const base64 = await readFileAsDataUrl(selectedFile);
      await uploadMutation.mutateAsync({
        fileName: selectedFile.name,
        mimeType: selectedMime,
        base64,
      });
      await utils.adminHomepage.getCoinImage.invalidate();
      clearSelection();
      setStatusMessage("Coin image saved.");
    } catch (err: unknown) {
      setErrorMessage(
        extractErrorMessage(err, "Unable to upload coin image.")
      );
    }
  };

  const handleResetConfirm = async () => {
    if (isBusy) return;
    setErrorMessage("");
    setStatusMessage("");

    try {
      await resetMutation.mutateAsync();
      await utils.adminHomepage.getCoinImage.invalidate();
      clearSelection();
      setShowResetDialog(false);
      setStatusMessage("Reset to the default image.");
    } catch (err: unknown) {
      setShowResetDialog(false);
      setErrorMessage(
        extractErrorMessage(err, "Unable to reset coin image.")
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="eyebrow">STOREFRONT MEDIA</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Homepage
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground m-0">
          Manage the hero backdrop image displayed behind the rotating silver
          coin on the landing page.
        </p>
      </div>

      {(errorMessage || coinImageQuery.isError) && (
        <div className="form-alert error" role="alert">
          {errorMessage ||
            coinImageQuery.error?.message ||
            "Unable to load current coin image."}
        </div>
      )}

      {statusMessage && (
        <div className="form-alert success" role="status">
          {statusMessage}
        </div>
      )}

      <section className="glass-card p-5 sm:p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--line)] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center shrink-0">
              <ImageIcon size={17} aria-hidden="true" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold m-0">
                Coin image
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 mb-0">
                Shown behind the rotating 3D coin in the landing page hero.
                JPEG, PNG, or WebP up to 5 MB.
              </p>
            </div>
          </div>

          {!coinImageQuery.isLoading && !currentUrl && (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-[var(--surface-2)] text-muted-foreground border border-[var(--line)]">
              Using the default image
            </span>
          )}
        </div>

        {/* Preview Box */}
        <div className="space-y-2">
          <p className="text-xs font-display font-bold uppercase tracking-wider text-muted-foreground m-0">
            {localPreviewUrl
              ? "New image preview (unsaved)"
              : currentUrl
              ? "Current custom image"
              : "Current preview — Using the default image"}
          </p>
          <div className="relative w-full max-w-2xl aspect-[16/9] rounded-xl overflow-hidden border border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-center">
            {coinImageQuery.isLoading && !localPreviewUrl ? (
              <div className="skeleton-image w-full h-full" />
            ) : previewBroken ? (
              <p className="text-xs text-muted-foreground px-4 text-center m-0">
                Preview could not be rendered for this file.
              </p>
            ) : (
              <img
                src={activePreviewUrl}
                alt="Coin image preview"
                width={1600}
                height={900}
                onError={() => setPreviewBroken(true)}
                className="w-full h-full object-cover object-center"
              />
            )}
          </div>
        </div>

        {/* Upload Input & Actions */}
        <div className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="coin-image-upload"
              className="block text-xs font-display font-bold uppercase tracking-wider text-foreground"
            >
              Choose a new image
            </label>
            <input
              ref={fileInputRef}
              id="coin-image-upload"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={isBusy}
              className="block w-full max-w-md text-xs text-muted-foreground file:mr-3 file:py-2 file:px-4 file:rounded-full file:border file:border-[#0057ff]/30 file:bg-[#0057ff]/8 file:text-[#0057ff] dark:file:text-[#7fb0ff] file:font-display file:text-xs file:font-bold file:uppercase file:tracking-wider hover:file:bg-[#0057ff]/15 file:cursor-pointer cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded-lg"
            />
            {selectedFile && (
              <p className="text-xs text-muted-foreground m-0">
                Selected: <span className="font-medium text-foreground">{selectedFile.name}</span>{" "}
                ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={!selectedFile || isBusy}
              onClick={() => void handleSave()}
              className="button-primary inline-flex items-center gap-2 text-xs px-5 py-2.5 disabled:opacity-50"
            >
              <Upload size={14} aria-hidden="true" />
              <span>{uploadMutation.isPending ? "Saving..." : "Save image"}</span>
            </button>

            <button
              type="button"
              disabled={!currentUrl || isBusy}
              onClick={() => setShowResetDialog(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-[var(--line)] bg-white/80 dark:bg-white/10 font-display text-xs font-bold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Reset to default</span>
            </button>
          </div>
        </div>
      </section>

      {/* Reset Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset coin image to default?</DialogTitle>
            <DialogDescription>
              This removes the custom homepage coin image from storage and
              restores the original default image on the landing page.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              disabled={resetMutation.isPending}
              onClick={() => setShowResetDialog(false)}
              className="px-4 py-2 rounded-full border border-[var(--line)] text-xs font-display font-bold uppercase tracking-wider cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={resetMutation.isPending}
              onClick={() => void handleResetConfirm()}
              className="button-primary text-xs px-5 py-2"
            >
              {resetMutation.isPending ? "Resetting..." : "Reset to default"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
