import { useEffect } from "react";
import { useLocation } from "wouter";

export interface UseMetaOptions {
  title: string;
  description?: string;
  robots?: string;
  ogImage?: string;
}

function upsertMeta(
  attr: "name" | "property",
  key: string,
  content: string
): void {
  let tag = document.head.querySelector<HTMLMetaElement>(
    `meta[${attr}="${key}"]`
  );
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute("content", content);
}

export function useMeta({
  title,
  description,
  robots = "index, follow",
  ogImage,
}: UseMetaOptions): void {
  const [location] = useLocation();

  useEffect(() => {
    let cancelled = false;
    const desc = description ?? "";

    const applyTitle = () => {
      if (!cancelled) {
        document.title = title;
      }
    };

    applyTitle();
    upsertMeta("name", "description", desc);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", desc);
    upsertMeta("name", "robots", robots);

    if (ogImage) {
      upsertMeta("property", "og:image", ogImage);
    }

    // Re-apply after parent layout effects flush so page titles take precedence.
    queueMicrotask(applyTitle);

    return () => {
      cancelled = true;
    };
  }, [title, description, robots, ogImage, location]);
}
