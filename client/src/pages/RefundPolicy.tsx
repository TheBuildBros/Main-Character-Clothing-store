import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  Ban,
  ClipboardCheck,
  HeartHandshake,
  Info,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function RefundPolicy() {
  useMeta({
    title: "Refund, Return & Replacement Policy | Main Character Culture",
    description:
      "Refund, exchange, replacement, and product-specific warranty policy for Main Character Culture.",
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
        <span>/</span> REFUND, RETURN &amp; REPLACEMENT POLICY
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Refund, Return &amp; Replacement Policy
          </h1>
          <p className="text-[15px] text-[var(--muted)] max-w-2xl leading-relaxed m-0">
            Main Character Culture
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. Refund Policy */}
        <ScrollReveal>
          <section
            aria-labelledby="policy-refund-heading"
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
                id="policy-refund-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                1. Refund Policy
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                Main Character Culture does not offer cash refunds or payment
                reversals for purchased products.
              </p>
              <p className="m-0">
                All eligible cases will be handled through exchange or
                replacement only.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 2. Exchange Policy */}
        <ScrollReveal delay={0.03}>
          <section
            aria-labelledby="policy-exchange-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <ArrowLeftRight size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-exchange-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                2. Exchange Policy
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Customers can request an exchange, subject to product condition
                and stock availability.
              </li>
              <li>
                Products must be returned in their original condition, unused,
                and without customer-caused damage.
              </li>
              <li>
                Original tags and packaging should be retained wherever
                applicable.
              </li>
              <li>Exchanges are subject to verification and approval.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. Replacement Policy */}
        <ScrollReveal delay={0.05}>
          <section
            aria-labelledby="policy-replacement-heading"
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
                id="policy-replacement-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                3. Replacement Policy
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Our replacement policy is designed to ensure customer
              satisfaction.
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                If a product qualifies for replacement, we will provide
                replacement stock equivalent to the original purchase value.
              </li>
              <li>
                The replacement value will be based on the actual price paid by
                the customer.
              </li>
              <li>
                No additional product charges will be collected for an
                equivalent-value replacement.
              </li>
              <li>
                No separate shipping or replacement delivery charges will be
                collected.
              </li>
              <li>Replacement options depend on available stock.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. Product Warranty */}
        <ScrollReveal delay={0.07}>
          <section
            aria-labelledby="policy-warranty-heading"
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
                id="policy-warranty-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                4. Product Warranty
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Selected clothing products are covered by a warranty of 3, 6, or
              12 months, depending on the product. The applicable warranty
              period will be communicated at the time of purchase.
            </p>
            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Warranty coverage includes eligible manufacturing or
              material-related issues, such as:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Colour-related problems.</li>
              <li>Unusual shrinkage.</li>
              <li>Stitching defects.</li>
            </ul>
            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Eligible warranty claims will be assessed after proper washing and
              care of the garment.
            </p>
          </section>
        </ScrollReveal>

        {/* 5. Warranty Exclusions */}
        <ScrollReveal delay={0.09}>
          <section
            aria-labelledby="policy-exclusions-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <AlertCircle size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-exclusions-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                5. Warranty Exclusions
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Warranty does not cover:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Customer-caused tears or cuts.</li>
              <li>Stains caused by customers.</li>
              <li>Damage resulting from misuse or improper handling.</li>
              <li>Damage caused by incorrect washing or care.</li>
              <li>Any physical damage caused after purchase.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 6. Warranty Claim Process */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="policy-claim-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <ClipboardCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-claim-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                6. Warranty Claim Process
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                Customers must contact Main Character Culture with their
                purchase details and clear product photographs or videos.
              </p>
              <p className="m-0">
                Our team will inspect the product and determine whether it
                qualifies for warranty replacement.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 7. Important Information */}
        <ScrollReveal delay={0.13}>
          <section
            aria-labelledby="policy-important-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Info size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-important-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                7. Important Information
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Warranty is product-specific and does not automatically apply
                to every item.
              </li>
              <li>
                Replacement is subject to verification and available stock.
              </li>
              <li>
                No cash refunds will be provided under any circumstances covered
                by this policy.
              </li>
              <li>
                Our team will assist eligible customers with the exchange or
                replacement process.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* Our Promise */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="policy-promise-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <HeartHandshake size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-promise-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Our Promise
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We believe in providing premium products and customer
              satisfaction. Eligible replacement products will be provided at
              the original purchase value without additional product or shipping
              charges.
            </p>
          </section>
        </ScrollReveal>
      </div>

      <div className="mt-8 sm:mt-10 pt-6 border-t border-[var(--line)] flex flex-wrap items-center gap-6">
        <Link
          href="/contacts"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Need help? Contact us.</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/terms"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Terms &amp; Conditions</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
