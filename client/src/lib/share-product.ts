export type ShareProductResult =
  | "shared"
  | "copied"
  | "cancelled"
  | "unavailable";

export async function shareProduct({
  name,
  slug,
}: {
  name: string;
  slug: string;
}): Promise<ShareProductResult> {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return "unavailable";
  }

  let url: string;
  try {
    url = `${window.location.origin}/product/${slug}`;
  } catch {
    return "unavailable";
  }

  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: name, text: name, url });
      return "shared";
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "name" in error &&
        (error as { name?: unknown }).name === "AbortError"
      ) {
        return "cancelled";
      }
      // Fall through to clipboard if Web Share failed for a non-cancel reason.
    }
  }

  if (
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(url);
      return "copied";
    } catch {
      return "unavailable";
    }
  }

  return "unavailable";
}
