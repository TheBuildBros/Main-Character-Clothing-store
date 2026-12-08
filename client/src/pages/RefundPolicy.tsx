import {
  AlertCircle,
  ArrowRight,
  Ban,
  Mail,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function RefundPolicy() {
  useMeta({
    title: "Refund, return and replacement policy | MainCharacterCulture",
    description:
      "Replacements within 7 days for torn or damaged items, and what our 1-year warranty covers. Clear, simple support from MainCharacterCulture.",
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
        <span>/</span> REFUND POLICY
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Refund, return and replacement policy
          </h1>
          <p className="text-[15px] text-[var(--muted)] max-w-2xl leading-relaxed m-0">
            Clear guidelines on damaged-item replacements, our no-refund policy,
            and warranty coverage for orders placed with MainCharacterCulture.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. Replacement for torn or damaged products */}
        <ScrollReveal>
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
                Replacement for torn or damaged products
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Products that arrive torn or damaged are eligible for a
                replacement within 7 days of delivery.
              </li>
              <li>
                Report damage with clear photos of the product and outer
                packaging within 7 days of delivery.
              </li>
              <li>
                If the replacement you choose costs more than the original item,
                you pay the price difference before the replacement ships.
              </li>
              <li>
                If the replacement costs less, no refund is issued.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 2. Refunds */}
        <ScrollReveal delay={0.04}>
          <section
            aria-labelledby="policy-refunds-heading"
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
                id="policy-refunds-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Refunds
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We do not offer refunds. Replacements are the only remedy for
              eligible items.
            </p>
          </section>
        </ScrollReveal>

        {/* 3. 1-year warranty */}
        <ScrollReveal delay={0.06}>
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
                1-year warranty
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Every product carries a 1-year warranty against manufacturing
                defects from the date of delivery.
              </li>
              <li className="text-[var(--muted)]">
                [PLACEHOLDER: list what the warranty covers and what it
                excludes, such as normal wear, misuse, and alterations.]
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. How to request a replacement */}
        <ScrollReveal delay={0.08}>
          <section
            aria-labelledby="policy-request-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Mail size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-request-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                How to request a replacement
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Email{" "}
                <a
                  href="mailto:maincharacterculture@gmail.com"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline break-all rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  maincharacterculture@gmail.com
                </a>{" "}
                with your order number, photos, and a short description.
              </li>
              <li>
                Call{" "}
                <a
                  href="tel:+919597659446"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  +91 95976 59446
                </a>{" "}
                during store hours, or visit the store at the address on the{" "}
                <Link
                  href="/contacts"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Contacts page
                </Link>
                .
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Items not eligible */}
        <ScrollReveal delay={0.1} className="md:col-span-2">
          <section
            aria-labelledby="policy-ineligible-heading"
            className="glass-card p-6 sm:p-8 flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <AlertCircle size={18} aria-hidden="true" />
              </div>
              <h2
                id="policy-ineligible-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Items not eligible
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Products without tags, worn or washed items, and items damaged
                after delivery by the customer.
              </li>
              <li className="text-[var(--muted)]">
                [PLACEHOLDER: add any other exclusions.]
              </li>
            </ul>
          </section>
        </ScrollReveal>
      </div>

      <div className="mt-8 sm:mt-10 pt-6 border-t border-[var(--line)]">
        <Link
          href="/contacts"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Need help? Contact us.</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
