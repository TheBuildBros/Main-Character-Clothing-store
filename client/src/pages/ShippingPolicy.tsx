import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Clock,
  Globe,
  Mail,
  MapPinCheck,
  PackageCheck,
  SearchCheck,
  Truck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function ShippingPolicy() {
  useMeta({
    title: "Shipping policy | MainCharacterCulture",
    description:
      "Free delivery on orders of ₹5,000 or more, ₹99 below that, dispatch times, and how to track your order across India with MainCharacterCulture.",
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
        <span>/</span> SHIPPING POLICY
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Shipping policy
          </h1>
          <p className="text-sm text-[var(--muted)] m-0">
            Last updated: [PLACEHOLDER: date]
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. Delivery charges */}
        <ScrollReveal>
          <section
            aria-labelledby="shipping-charges-heading"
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
                id="shipping-charges-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Delivery charges
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Orders of ₹5,000 or more are delivered free of charge.</li>
              <li>
                Orders below ₹5,000 have a delivery charge of ₹99, shown before
                you pay.
              </li>
              <li>The delivery charge is included in the total at checkout.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 2. Dispatch time */}
        <ScrollReveal delay={0.03}>
          <section
            aria-labelledby="shipping-dispatch-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <PackageCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-dispatch-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Dispatch time
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Orders are dispatched within{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: number]
                </span>{" "}
                business days of being placed.
              </li>
              <li>
                Orders placed on Sundays or public holidays are dispatched on
                the next business day.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. Delivery timelines */}
        <ScrollReveal delay={0.05}>
          <section
            aria-labelledby="shipping-timelines-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Clock size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-timelines-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Delivery timelines
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Delivery usually takes{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: number]
                </span>{" "}
                to{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: number]
                </span>{" "}
                business days after dispatch, depending on your location.
              </li>
              <li>
                Timelines are estimates. Delays can occur due to courier issues,
                weather, or public holidays.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. Serviceable areas */}
        <ScrollReveal delay={0.07}>
          <section
            aria-labelledby="shipping-areas-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Globe size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-areas-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Serviceable areas
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                We deliver across India to pincodes serviced by our delivery
                partners.{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: list any excluded regions or confirm all of
                  India.]
                </span>
              </li>
              <li>
                Enter your pincode at checkout. If we cannot deliver to it, you
                will be told before you pay.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Cash on Delivery */}
        <ScrollReveal delay={0.09}>
          <section
            aria-labelledby="shipping-cod-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Banknote size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-cod-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Cash on Delivery
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Cash on Delivery may be unavailable for some pincodes or orders.{" "}
              <span className="text-[var(--muted)]">
                [PLACEHOLDER: confirm COD order value limit, if any.]
              </span>
            </p>
          </section>
        </ScrollReveal>

        {/* 6. Tracking your order */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="shipping-tracking-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <SearchCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-tracking-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Tracking your order
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Once your order is dispatched, tracking details are shared by
              email.{" "}
              <span className="text-[var(--muted)]">
                [PLACEHOLDER: confirm the update channel, such as email only or
                email and SMS.]
              </span>
            </p>
          </section>
        </ScrollReveal>

        {/* 7. Lost, delayed or damaged parcels */}
        <ScrollReveal delay={0.13}>
          <section
            aria-labelledby="shipping-issues-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <AlertTriangle size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-issues-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Lost, delayed or damaged parcels
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                If your order has not arrived within{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: number]
                </span>{" "}
                business days after the estimated delivery date, contact us with
                your order number.
              </li>
              <li>
                If your parcel arrives damaged, do not accept it without noting
                the damage with the courier. Then report it within 7 days of
                delivery with photos of the parcel and product, as described on
                the{" "}
                <Link
                  href="/refund-policy"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Refund, return and replacement policy page
                </Link>
                .
              </li>
              <li>
                We will investigate with the courier and arrange a replacement
                or resend where appropriate.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 8. Address accuracy */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="shipping-address-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <MapPinCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-address-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Address accuracy
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Please check your address and mobile number before placing an
              order. We are not responsible for delays caused by incorrect or
              incomplete addresses.
            </p>
          </section>
        </ScrollReveal>

        {/* 9. Contact */}
        <ScrollReveal delay={0.17} className="md:col-span-2">
          <section
            aria-labelledby="shipping-contact-heading"
            className="glass-card p-6 sm:p-8 flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Mail size={18} aria-hidden="true" />
              </div>
              <h2
                id="shipping-contact-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Contact
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Questions about delivery:{" "}
              <a
                href="mailto:maincharacterculture@gmail.com"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline break-all rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                maincharacterculture@gmail.com
              </a>{" "}
              or{" "}
              <a
                href="tel:+919597659446"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline whitespace-nowrap rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                +91 95976 59446
              </a>
              .
            </p>

            <div className="flex flex-wrap items-center gap-6">
              <Link
                href="/contacts"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <span>See our contact details.</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/refund-policy"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <span>Read our refund, return and replacement policy.</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
