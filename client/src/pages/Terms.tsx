import {
  ArrowRight,
  Ban,
  CreditCard,
  FileText,
  History,
  RefreshCw,
  ShieldCheck,
  Tag,
  Truck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function Terms() {
  useMeta({
    title: "Terms & Conditions | main character cultr",
    description:
      "Terms and conditions for shopping with main character cultr, including limited collections, pricing, free shipping across India, exchanges, replacements, and product warranty.",
  });

  return (
    <div className="catalog-page max-w-6xl mx-auto">
      <div className="breadcrumbs">
        <Link
          href="/"
          className="hover:text-[var(--blue)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          HOME
        </Link>{" "}
        <span>/</span> TERMS &amp; CONDITIONS
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-4 text-[var(--text)]">
            Terms &amp; Conditions
          </h1>
          <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-sm text-[var(--muted)]">
            <span>
              <strong className="font-semibold text-[var(--text)]">
                Legal Business Name:
              </strong>{" "}
              <span className="shop-name-en">main character cultr</span>
            </span>
            <span>
              <strong className="font-semibold text-[var(--text)]">
                Proprietor:
              </strong>{" "}
              Syed Abdullah
            </span>
            <span>
              <strong className="font-semibold text-[var(--text)]">
                Location:
              </strong>{" "}
              Coimbatore, Tamil Nadu, India
            </span>
          </div>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. General Terms */}
        <ScrollReveal>
          <section
            aria-labelledby="terms-general-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <FileText size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-general-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                1. General Terms
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              By accessing our website or purchasing products from Main
              Character Culture, customers agree to the terms and conditions
              mentioned in this policy.
            </p>
          </section>
        </ScrollReveal>

        {/* 2. Products & Availability */}
        <ScrollReveal delay={0.03}>
          <section
            aria-labelledby="terms-products-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Tag size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-products-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                2. Products &amp; Availability
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                We specialise in premium clothing and limited-quantity
                collections.
              </li>
              <li>Each design may have limited stock availability.</li>
              <li>
                Once an item is sold out, restocking of the same design is not
                guaranteed.
              </li>
              <li>
                Product colours may slightly vary depending on screen settings
                and lighting.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. Pricing & Payments */}
        <ScrollReveal delay={0.05}>
          <section
            aria-labelledby="terms-pricing-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <CreditCard size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-pricing-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                3. Pricing &amp; Payments
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Online and in-store product prices are the same.</li>
              <li>
                All orders must be paid for through the available payment
                methods.
              </li>
              <li>
                An order is considered confirmed once payment is successfully
                completed.
              </li>
              <li>
                We reserve the right to correct pricing or product listing
                errors.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. Shipping & Delivery */}
        <ScrollReveal delay={0.07}>
          <section
            aria-labelledby="terms-shipping-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Truck size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-shipping-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                4. Shipping &amp; Delivery
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>We provide FREE SHIPPING across India.</li>
              <li>
                Orders are processed after successful payment confirmation.
              </li>
              <li>
                Delivery timelines may vary depending on the customer&apos;s
                location and courier services.
              </li>
              <li>Customers must provide accurate delivery information.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Order Cancellation */}
        <ScrollReveal delay={0.09}>
          <section
            aria-labelledby="terms-cancellation-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Ban size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-cancellation-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                5. Order Cancellation
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Once payment is successful and the order is confirmed,
              cancellations are not permitted.
            </p>
          </section>
        </ScrollReveal>

        {/* 6. Exchange & Replacement */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="terms-exchange-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <RefreshCw size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-exchange-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                6. Exchange &amp; Replacement
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We offer exchange and replacement only, subject to our{" "}
              <Link
                href="/refund-policy"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                Refund, Return &amp; Replacement Policy
              </Link>
              .
            </p>
          </section>
        </ScrollReveal>

        {/* 7. Product Warranty */}
        <ScrollReveal delay={0.13}>
          <section
            aria-labelledby="terms-warranty-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <ShieldCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-warranty-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                7. Product Warranty
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                Selected clothing products come with a product-specific warranty
                of 3, 6, or 12 months, as applicable.
              </p>
              <p className="m-0">
                Warranty coverage and exclusions are explained in our{" "}
                <Link
                  href="/refund-policy"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Refund, Return &amp; Replacement Policy
                </Link>
                .
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 8. Policy Changes */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="terms-changes-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <History size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-changes-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                8. Policy Changes
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                main character cultr reserves the right to update these terms
                and conditions whenever necessary.
              </p>
              <p className="m-0">
                By placing an order, customers acknowledge and agree to these
                terms.
              </p>
            </div>
          </section>
        </ScrollReveal>
      </div>

      <div className="mt-8 sm:mt-10 pt-6 border-t border-[var(--line)] flex flex-wrap items-center gap-6">
        <Link
          href="/refund-policy"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Refund, Return &amp; Replacement Policy</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/privacy"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Privacy Policy</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/contacts"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Contact us</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
