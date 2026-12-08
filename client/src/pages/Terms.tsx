import {
  ArrowRight,
  Copyright,
  CreditCard,
  FileText,
  History,
  Landmark,
  Mail,
  RefreshCw,
  Scale,
  Tag,
  Truck,
  UserCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function Terms() {
  useMeta({
    title: "Terms and conditions | MainCharacterCulture",
    description:
      "The terms that apply when you shop with MainCharacterCulture, including pricing in INR, orders, and governing law in India.",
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
        <span>/</span> TERMS AND CONDITIONS
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Terms and conditions
          </h1>
          <p className="text-sm text-[var(--muted)] m-0">
            Last updated: [PLACEHOLDER: date]
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. About this site */}
        <ScrollReveal>
          <section
            aria-labelledby="terms-about-heading"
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
                id="terms-about-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                About this site
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                This website is operated by MainCharacterCulture, a business
                based in Coimbatore, Tamil Nadu, India. Proprietor:{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: proprietor name]
                </span>
                .
              </li>
              <li>
                By using this site you agree to these terms. If you do not
                agree, please do not use the site.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 2. Accounts */}
        <ScrollReveal delay={0.03}>
          <section
            aria-labelledby="terms-accounts-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <UserCheck size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-accounts-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Accounts
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                You must provide accurate name, email, and phone details when
                you create an account.
              </li>
              <li>
                You are responsible for keeping your login details private and
                for activity on your account.
              </li>
              <li>
                We may suspend accounts that are used for fraud or abuse.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. Products, prices and taxes */}
        <ScrollReveal delay={0.05}>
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
                Products, prices and taxes
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>All prices are shown in Indian Rupees (INR).</li>
              <li>
                Prices include applicable taxes unless stated otherwise.{" "}
                <span className="text-[var(--muted)]">
                  [PLACEHOLDER: confirm GST treatment.]
                </span>
              </li>
              <li>
                Product images are for illustration. Colours may vary slightly
                on screens.
              </li>
              <li>
                We may change prices or product availability without notice. The
                price shown at checkout is the price you pay.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. Delivery charges */}
        <ScrollReveal delay={0.07}>
          <section
            aria-labelledby="terms-delivery-heading"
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
                id="terms-delivery-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Delivery charges
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Delivery is free on orders of ₹5,000 or more. A delivery charge
                of ₹99 applies to orders below ₹5,000.
              </li>
              <li>
                See the{" "}
                <Link
                  href="/shipping-policy"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  Shipping policy page
                </Link>{" "}
                for delivery timelines.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Orders and payment */}
        <ScrollReveal delay={0.09}>
          <section
            aria-labelledby="terms-orders-heading"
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
                id="terms-orders-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Orders and payment
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Placing an order is an offer to buy. We confirm acceptance when
                the order is placed successfully.
              </li>
              <li>
                We accept payment through Razorpay (UPI, cards, net banking,
                wallets) and Cash on Delivery where available.
              </li>
              <li>
                Orders may be cancelled if payment fails, stock is unavailable,
                or the order cannot be fulfilled. You will be notified and
                refunded in case of a payment already taken.
              </li>
              <li>
                Cash on Delivery may be unavailable for some orders or areas.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 6. Returns, replacements and warranty */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="terms-returns-heading"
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
                id="terms-returns-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Returns, replacements and warranty
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Our replacement and warranty rules are set out on the{" "}
              <Link
                href="/refund-policy"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                Refund, return and replacement policy page
              </Link>
              . That page forms part of these terms.
            </p>
          </section>
        </ScrollReveal>

        {/* 7. Intellectual property */}
        <ScrollReveal delay={0.13}>
          <section
            aria-labelledby="terms-ip-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Copyright size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-ip-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Intellectual property
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              All content on this site, including logos, names, text, and
              images, belongs to MainCharacterCulture. Do not copy or reuse it
              without permission.
            </p>
          </section>
        </ScrollReveal>

        {/* 8. Limitation of liability */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="terms-liability-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Scale size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-liability-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Limitation of liability
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                To the extent permitted by law, MainCharacterCulture is not
                liable for indirect or consequential losses arising from use of
                this site.
              </li>
              <li>
                Nothing in these terms limits any right you have under Indian
                consumer protection law.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 9. Governing law */}
        <ScrollReveal delay={0.17}>
          <section
            aria-labelledby="terms-law-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Landmark size={18} aria-hidden="true" />
              </div>
              <h2
                id="terms-law-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Governing law
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              These terms are governed by the laws of India. Disputes fall under
              the jurisdiction of the courts in Coimbatore, Tamil Nadu,{" "}
              <span className="text-[var(--muted)]">
                [PLACEHOLDER: confirm jurisdiction]
              </span>
              .
            </p>
          </section>
        </ScrollReveal>

        {/* 10. Changes to these terms */}
        <ScrollReveal delay={0.19}>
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
                Changes to these terms
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We may update these terms. The date at the top shows when they
              last changed.
            </p>
          </section>
        </ScrollReveal>

        {/* 11. Contact */}
        <ScrollReveal delay={0.21} className="md:col-span-2">
          <section
            aria-labelledby="terms-contact-heading"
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
                id="terms-contact-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Contact
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Questions about these terms:{" "}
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

            <div>
              <Link
                href="/contacts"
                className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                <span>See our contact details.</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
