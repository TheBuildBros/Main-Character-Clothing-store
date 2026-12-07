import crypto from "crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { TRPCError } from "@trpc/server";

export const PRODUCT_IMAGES_BUCKET = "product-images";
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PRODUCT_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AllowedImageMime = (typeof ALLOWED_PRODUCT_IMAGE_MIMES)[number];

const MIME_TO_EXT: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const IST_OFFSET_MS = 330 * 60 * 1000;

let cachedClient: SupabaseClient | null = null;
let cachedUrl: string | null = null;
let bucketReady = false;

function getSupabaseAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  const missing: string[] = [];
  if (!url) missing.push("SUPABASE_URL");
  if (!key) missing.push("SUPABASE_SERVICE_ROLE_KEY");

  if (missing.length > 0) {
    console.error(`Image storage is not configured: missing ${missing.join(", ")}`);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Image storage is not configured",
    });
  }

  if (cachedClient && cachedUrl === url) {
    return cachedClient;
  }

  cachedUrl = url!;
  cachedClient = createClient(url!, key!, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
  bucketReady = false;
  return cachedClient;
}

async function ensureProductImagesBucket(client: SupabaseClient): Promise<void> {
  if (bucketReady) return;

  const { data: existing, error: getError } =
    await client.storage.getBucket(PRODUCT_IMAGES_BUCKET);

  if (existing && !getError) {
    bucketReady = true;
    return;
  }

  const { error: createError } = await client.storage.createBucket(
    PRODUCT_IMAGES_BUCKET,
    {
      public: true,
      fileSizeLimit: MAX_PRODUCT_IMAGE_BYTES,
      allowedMimeTypes: [...ALLOWED_PRODUCT_IMAGE_MIMES],
    }
  );

  if (createError) {
    const msg = createError.message ?? "";
    if (!/already exists/i.test(msg)) {
      console.error("Failed to create Supabase storage bucket:", createError);
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Unable to initialize image storage.",
      });
    }
  }

  bucketReady = true;
}

function getIstYyyymmdd(): string {
  const shifted = new Date(Date.now() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}${m}${d}`;
}

export function extractPath(url: string): string | null {
  if (!url) return null;
  const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
  const idx = url.indexOf(marker);
  if (idx === -1) return null;
  const rest = url.slice(idx + marker.length);
  const withoutQuery = rest.split("?")[0]?.split("#")[0] ?? "";
  if (!withoutQuery) return null;
  try {
    return decodeURIComponent(withoutQuery);
  } catch {
    return withoutQuery;
  }
}

export async function uploadProductImage(params: {
  slug: string;
  buffer: Buffer;
  mimeType: AllowedImageMime;
}): Promise<{ path: string; url: string }> {
  const client = getSupabaseAdminClient();
  await ensureProductImagesBucket(client);

  const safeSlug = params.slug.replace(/[^a-z0-9-]/gi, "-").toLowerCase();
  const ext = MIME_TO_EXT[params.mimeType];
  const random = crypto.randomBytes(6).toString("hex");
  const path = `products/${safeSlug}/${getIstYyyymmdd()}-${random}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, params.buffer, {
      contentType: params.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase product image upload failed:", uploadError);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to upload product image.",
    });
  }

  const { data } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to resolve uploaded image URL.",
    });
  }

  return { path, url: data.publicUrl };
}

export async function uploadHeroCarouselImage(params: {
  buffer: Buffer;
  mimeType: AllowedImageMime;
}): Promise<{ path: string; url: string }> {
  const client = getSupabaseAdminClient();
  await ensureProductImagesBucket(client);

  const ext = MIME_TO_EXT[params.mimeType];
  const random = crypto.randomBytes(6).toString("hex");
  const path = `hero-carousel/${getIstYyyymmdd()}-${random}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, params.buffer, {
      contentType: params.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase hero carousel image upload failed:", uploadError);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to upload carousel image.",
    });
  }

  const { data } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to resolve uploaded image URL.",
    });
  }

  return { path, url: data.publicUrl };
}

export function verifyImageMagicBytes(
  buffer: Buffer,
  mimeType: AllowedImageMime
): boolean {
  if (mimeType === "image/jpeg") {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (mimeType === "image/png") {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function uploadImageToFolder(params: {
  folder: string;
  buffer: Buffer;
  mimeType: AllowedImageMime;
}): Promise<{ path: string; url: string }> {
  if (
    params.buffer.length === 0 ||
    params.buffer.length > MAX_PRODUCT_IMAGE_BYTES
  ) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Image must be between 1 byte and 5 MB.",
    });
  }

  if (!verifyImageMagicBytes(params.buffer, params.mimeType)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message:
        "Uploaded file contents do not match the selected image type (JPEG, PNG, or WebP).",
    });
  }

  const cleanSegments = params.folder
    .split("/")
    .map((seg) => seg.trim())
    .filter((seg) => seg.length > 0 && seg !== "." && seg !== "..")
    .map((seg) => seg.replace(/[^a-z0-9-_]/gi, "-").toLowerCase())
    .filter((seg) => seg.length > 0);

  if (cleanSegments.length === 0) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Invalid upload folder.",
    });
  }

  const client = getSupabaseAdminClient();
  await ensureProductImagesBucket(client);

  const ext = MIME_TO_EXT[params.mimeType];
  const random = crypto.randomBytes(6).toString("hex");
  const path = `${cleanSegments.join("/")}/${getIstYyyymmdd()}-${random}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(path, params.buffer, {
      contentType: params.mimeType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError) {
    console.error("Supabase site image upload failed:", uploadError);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to upload image.",
    });
  }

  const { data } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Failed to resolve uploaded image URL.",
    });
  }

  return { path, url: data.publicUrl };
}

export async function deleteProductImage(path: string): Promise<void> {
  if (!path) return;
  try {
    const client = getSupabaseAdminClient();
    const { error } = await client.storage
      .from(PRODUCT_IMAGES_BUCKET)
      .remove([path]);
    if (error) {
      console.error("Supabase product image delete failed:", error);
    }
  } catch (err) {
    console.error("Best-effort product image delete failed:", err);
  }
}
