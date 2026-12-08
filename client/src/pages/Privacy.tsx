import {
  ArrowRight,
  Building2,
  Clock,
  Cookie,
  CreditCard,
  Database,
  History,
  ListChecks,
  Lock,
  Share2,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function Privacy() {
  useMeta({
    title: "Privacy policy | MainCharacterCulture",
    description:
      "What information we collect when you shop with us, how we use it, and how you can ask us to correct or delete it. Your privacy stays yours.",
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
        <span>/</span> PRIVACY POLICY
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-3 text-[var(--text)]">
            Privacy policy
          </h1>
          <p className="text-sm text-[var(--muted)] m-0">
            Last updated: [PLACEHOLDER: date]
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. Who we are */}
        <ScrollReveal>
          <section
            aria-labelledby="privacy-who-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Building2 size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-who-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Who we are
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
                Contact for privacy questions:{" "}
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
                . You can also visit our{" "}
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

        {/* 2. Information we collect */}
        <ScrollReveal delay={0.03}>
          <section
            aria-labelledby="privacy-collect-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Database size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-collect-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Information we collect
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Account details: name, email address, phone number (optional),
                account password (stored securely hashed), and one-time email
                verification codes.
              </li>
              <li>
                Delivery details: full name, mobile number, pincode, city,
                state, address lines (house/building, road/area, optional
                landmark), and address type (Home or Work), saved for your
                orders and, if you choose, for future orders.
              </li>
              <li>
                Order details: products, sizes, quantities, prices, order
                history, and payment status.
              </li>
              <li>
                Contact and inquiry details: name, email address, topic, and
                message when you reach out through our inquiry form.
              </li>
              <li>
                Technical details: basic device and browser information needed
                to run the site, and a session cookie that keeps you signed in.
              </li>
              <li>
                Wishlist and bag items, stored on your device and, when you are
                signed in, on our servers.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. How we use your information */}
        <ScrollReveal delay={0.05}>
          <section
            aria-labelledby="privacy-use-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <ListChecks size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-use-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                How we use your information
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                To create and manage your account, process and deliver orders,
                and send one-time codes and order updates by email.
              </li>
              <li>
                To handle{" "}
                <Link
                  href="/refund-policy"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  replacements
                </Link>{" "}
                and customer support.
              </li>
              <li>To keep the site secure and prevent fraud.</li>
              <li>We do not sell your personal information.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 4. Payments */}
        <ScrollReveal delay={0.07}>
          <section
            aria-labelledby="privacy-payments-heading"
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
                id="privacy-payments-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Payments
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                Payments are processed by Razorpay. We do not store your card,
                UPI, or bank details. Razorpay&apos;s own privacy policy applies
                to the payment step.
              </li>
              <li>
                Cash on Delivery orders are paid directly to the delivery
                partner.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Who we share information with */}
        <ScrollReveal delay={0.09}>
          <section
            aria-labelledby="privacy-sharing-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Share2 size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-sharing-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Who we share information with
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Razorpay, for payment processing.</li>
              <li>
                Delivery and courier partners, for shipping your order. They
                receive only the details needed to deliver it.
              </li>
              <li>Supabase, which stores our database and images.</li>
              <li>
                Brevo, which sends our verification and account emails.
              </li>
              <li>We may share information if required by law.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 6. Cookies and local storage */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="privacy-cookies-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Cookie size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-cookies-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Cookies and local storage
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>We use a session cookie to keep you signed in.</li>
              <li>
                We use your browser&apos;s local storage to keep your bag and
                wishlist when you are not signed in.
              </li>
              <li className="text-[var(--muted)]">
                [PLACEHOLDER: add any analytics or third-party cookies if you
                add them later.]
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 7. How long we keep information */}
        <ScrollReveal delay={0.13}>
          <section
            aria-labelledby="privacy-retention-heading"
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
                id="privacy-retention-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                How long we keep information
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Account and order records are kept while your account is active
              and for as long as needed for tax, accounting, and{" "}
              <Link
                href="/refund-policy"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                warranty purposes
              </Link>
              .{" "}
              <span className="text-[var(--muted)]">
                [PLACEHOLDER: confirm retention period.]
              </span>
            </p>
          </section>
        </ScrollReveal>

        {/* 8. Your rights */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="privacy-rights-heading"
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
                id="privacy-rights-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Your rights
              </h2>
            </div>

            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>
                You can ask to see, correct, or delete your personal information
                by emailing{" "}
                <a
                  href="mailto:maincharacterculture@gmail.com"
                  className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline break-all rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  maincharacterculture@gmail.com
                </a>
                . We will respond within{" "}
                <span className="text-[var(--muted)]">[PLACEHOLDER: number]</span>{" "}
                days.
              </li>
              <li>
                Some information must be kept for legal or tax reasons even
                after a deletion request.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 9. Security */}
        <ScrollReveal delay={0.17}>
          <section
            aria-labelledby="privacy-security-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Lock size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-security-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Security
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We use encryption in transit (HTTPS) and restrict access to
              personal data. No online service is completely secure, so please
              keep your login details private.
            </p>
          </section>
        </ScrollReveal>

        {/* 10. Children */}
        <ScrollReveal delay={0.19}>
          <section
            aria-labelledby="privacy-children-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <ShieldAlert size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-children-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Children
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Our services are not intended for children under 18.
            </p>
          </section>
        </ScrollReveal>

        {/* 11. Changes to this policy */}
        <ScrollReveal delay={0.21} className="md:col-span-2">
          <section
            aria-labelledby="privacy-changes-heading"
            className="glass-card p-6 sm:p-8 flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <History size={18} aria-hidden="true" />
              </div>
              <h2
                id="privacy-changes-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Changes to this policy
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We may update this policy. The date at the top shows when it last
              changed.
            </p>
          </section>
        </ScrollReveal>
      </div>

      <div className="mt-8 sm:mt-10 pt-6 border-t border-[var(--line)] flex flex-wrap items-center gap-6">
        <Link
          href="/contacts"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Contact us</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/refund-policy"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Refund and replacement policy</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
