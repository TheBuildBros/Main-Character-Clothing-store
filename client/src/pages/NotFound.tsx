import { ArrowLeft, Compass } from "lucide-react";
import { useEffect } from "react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";

const NOT_FOUND_PATH = "/404";

export default function NotFound() {
  useMeta({
    title: "Page not found | MainCharacterCulture",
    description:
      "This page is not here. Let's get you back to the collection. Explore denim, trousers, shirts, drop shoulders, jackets, shackets, hoodies and accessories from us.",
    robots: "noindex, follow",
  });

  useEffect(() => {
    if (window.location.pathname.replace(/\/$/, "") !== NOT_FOUND_PATH) {
      window.location.replace(NOT_FOUND_PATH);
    }
  }, []);

  return (
    <div className="catalog-page max-w-3xl mx-auto py-16 sm:py-24">
      <div className="glass-card px-6 sm:px-12 py-14 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-[var(--surface-2)] border border-[var(--line)] text-[var(--text)] flex items-center justify-center">
          <Compass size={26} />
        </div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight">
          Page not found
        </h1>
        <p className="text-[15px] text-[var(--muted)] max-w-md mx-auto leading-relaxed">
          The page you are looking for has moved or no longer exists.
        </p>
        <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
          <Link href="/" className="button-primary">
            <ArrowLeft size={15} />
            <span>Back to home</span>
          </Link>
          <Link href="/collections" className="text-link px-3">
            Browse all products
          </Link>
        </div>
      </div>
    </div>
  );
}
