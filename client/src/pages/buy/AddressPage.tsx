import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function AddressPage() {
  const [, navigate] = useLocation();

  return (
    <div className="catalog-page max-w-3xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/collections" className="hover:text-[var(--blue)] transition-colors">
          COLLECTIONS
        </Link>{" "}
        <span>/</span> DELIVERY ADDRESS
      </div>

      <section className="glass-card p-6 sm:p-9">
        <span className="eyebrow">BUY NOW · STEP 1 OF 3</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2 text-[var(--text)]">
          Delivery address
        </h1>
        <p className="mt-4 text-sm text-[var(--muted)] leading-relaxed">
          Address form comes in the next build phase.
        </p>

        <div className="mt-8 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/collections"
            className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back</span>
          </Link>

          <button
            type="button"
            className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            onClick={() => navigate("/confirm")}
          >
            <span>Next</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
