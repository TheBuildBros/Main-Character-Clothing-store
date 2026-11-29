import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { products, useStore } from "@/store/Storefront";

export default function ConfirmPage() {
  const [, navigate] = useLocation();
  const { bag } = useStore();

  const items = bag
    .map((line) => ({
      ...line,
      product: products.find((p) => p.id === line.productId),
    }))
    .filter((line) => Boolean(line.product));

  return (
    <div className="catalog-page max-w-3xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/address" className="hover:text-[var(--blue)] transition-colors">
          ADDRESS
        </Link>{" "}
        <span>/</span> CONFIRM DETAILS
      </div>

      <section className="glass-card p-6 sm:p-9">
        <span className="eyebrow">BUY NOW · STEP 2 OF 3</span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2 text-[var(--text)]">
          Confirm details
        </h1>

        {items.length > 0 ? (
          <ul className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {items.map((item) => (
              <li
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-3.5 flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="m-0 font-display font-bold text-[var(--text)] truncate">
                    {item.product!.name}
                  </p>
                  <p className="m-0 mt-0.5 text-xs text-[var(--muted)]">
                    Size: {item.size}
                  </p>
                </div>
                <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--blue)]">
                  Qty: {item.quantity}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-[var(--muted)] leading-relaxed">
            Your bag is empty.{" "}
            <Link
              href="/collections"
              className="font-semibold text-[var(--blue)] hover:underline"
            >
              Browse collections
            </Link>
          </p>
        )}

        <div className="mt-8 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/address"
            className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back</span>
          </Link>

          <button
            type="button"
            className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            onClick={() => navigate("/payments")}
          >
            <span>Next</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
