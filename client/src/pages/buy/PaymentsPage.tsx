import { ArrowLeft, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { useStore } from "@/store/Storefront";

export default function PaymentsPage() {
  useMeta({
    title: "Checkout | MainCharacterCulture",
    description:
      "Complete your order securely. Confirm your delivery address, review the pieces in your bag, and place your MainCharacterCulture order.",
    robots: "noindex, nofollow",
  });

  const [, navigate] = useLocation();
  const { clearBag } = useStore();

  const handleContinue = () => {
    clearBag();
    navigate("/collections");
  };

  return (
    <div className="catalog-page max-w-3xl mx-auto">
      <div className="breadcrumbs">
        <Link href="/" className="hover:text-[var(--blue)] transition-colors">
          HOME
        </Link>{" "}
        <span>/</span>{" "}
        <Link href="/confirm" className="hover:text-[var(--blue)] transition-colors">
          CONFIRM DETAILS
        </Link>{" "}
        <span>/</span> PAYMENTS
      </div>

      <section className="glass-card p-6 sm:p-9">
        <span className="text-[13px] font-medium text-[var(--muted)]">
          Step 3 of 3
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight mt-1 text-[var(--text)]">
          Payments
        </h1>
        <p className="mt-4 text-sm text-[var(--muted)] leading-relaxed">
          Payment options come in the next build phase.
        </p>

        <div className="mt-8 pt-6 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/confirm"
            className="text-link focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back</span>
          </Link>

          <button
            type="button"
            className="button-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
            onClick={handleContinue}
          >
            <span>Continue</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
