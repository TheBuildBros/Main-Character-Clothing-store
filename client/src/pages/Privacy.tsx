import {
  ArrowRight,
  Building2,
  Cookie,
  CreditCard,
  Database,
  Globe,
  History,
  ListChecks,
  Lock,
  Share2,
  UserCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

export default function Privacy() {
  useMeta({
    title: "Privacy Policy | Main Character Culture",
    description:
      "How Main Character Culture collects, uses, stores, and protects customer information when you visit our website or purchase our products.",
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
            Privacy Policy
          </h1>
          <p className="text-[15px] text-[var(--muted)] max-w-3xl leading-relaxed m-0">
            Main Character Culture respects the privacy of our customers. This
            Privacy Policy explains how we collect, use, store and protect
            customer information when they visit our website or purchase our
            products.
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
        {/* 1. Information We Collect */}
        <ScrollReveal>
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
                1. Information We Collect
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We may collect the following information:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Customer name.</li>
              <li>Mobile number.</li>
              <li>Email address.</li>
              <li>Billing and delivery address.</li>
              <li>Order and purchase details.</li>
              <li>Payment transaction status.</li>
              <li>
                Information voluntarily shared with our customer support team.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 2. How We Use Your Information */}
        <ScrollReveal delay={0.03}>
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
                2. How We Use Your Information
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Customer information may be used for:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Processing and confirming orders.</li>
              <li>Arranging product delivery.</li>
              <li>Providing order updates.</li>
              <li>Handling exchange and replacement requests.</li>
              <li>Providing warranty support.</li>
              <li>Responding to customer enquiries.</li>
              <li>Improving our products and shopping experience.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 3. Payment Security */}
        <ScrollReveal delay={0.05}>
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
                3. Payment Security
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                Payments are processed through authorised payment service
                providers.
              </p>
              <p className="m-0">
                Main Character Culture does not intend to collect or store
                customers&apos; complete card details, UPI PINs or banking
                passwords.
              </p>
              <p className="m-0">
                Customers should never share their confidential payment
                credentials with anyone claiming to represent our store.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 4. Sharing of Information */}
        <ScrollReveal delay={0.07}>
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
                4. Sharing of Information
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              We do not sell or rent customer personal information.
            </p>
            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Information may be shared only when necessary with:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Delivery and courier partners.</li>
              <li>Payment service providers.</li>
              <li>Website and technology service providers.</li>
              <li>
                Government or legal authorities when required by applicable law.
              </li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 5. Cookies & Website Information */}
        <ScrollReveal delay={0.09}>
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
                5. Cookies &amp; Website Information
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                Our website may use cookies or similar technologies to improve
                website functionality, understand visitor activity and enhance
                the shopping experience.
              </p>
              <p className="m-0">
                Customers can manage cookies through their browser settings
                where available.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 6. Data Protection */}
        <ScrollReveal delay={0.11}>
          <section
            aria-labelledby="privacy-protection-heading"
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
                id="privacy-protection-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                6. Data Protection
              </h2>
            </div>

            <div className="space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                We take reasonable steps to protect customer information against
                unauthorised access, misuse, disclosure or alteration.
              </p>
              <p className="m-0">
                However, no online transmission or electronic storage method can
                be guaranteed to be completely secure.
              </p>
            </div>
          </section>
        </ScrollReveal>

        {/* 7. Customer Rights */}
        <ScrollReveal delay={0.13}>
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
                7. Customer Rights
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Customers may contact us to:
            </p>
            <ul className="m-0 list-disc pl-5 space-y-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <li>Request access to their personal information.</li>
              <li>Request correction of inaccurate information.</li>
              <li>
                Request deletion of information, subject to applicable legal and
                transaction-record retention requirements.
              </li>
              <li>Raise privacy-related concerns.</li>
            </ul>
          </section>
        </ScrollReveal>

        {/* 8. Third-Party Services */}
        <ScrollReveal delay={0.15}>
          <section
            aria-labelledby="privacy-thirdparty-heading"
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
                id="privacy-thirdparty-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                8. Third-Party Services
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Our website may use third-party payment gateways, courier services
              and other service providers. Their privacy practices are governed
              by their respective privacy policies.
            </p>
          </section>
        </ScrollReveal>

        {/* 9. Policy Updates */}
        <ScrollReveal delay={0.17}>
          <section
            aria-labelledby="privacy-updates-heading"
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
                id="privacy-updates-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                9. Policy Updates
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              Main Character Culture reserves the right to update this Privacy
              Policy when necessary. Updated versions will be published on our
              website.
            </p>
          </section>
        </ScrollReveal>

        {/* 10. Contact Information */}
        <ScrollReveal delay={0.19}>
          <section
            aria-labelledby="privacy-contact-heading"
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
                id="privacy-contact-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                10. Contact Information
              </h2>
            </div>

            <p className="m-0 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              For privacy-related questions or concerns, customers can contact
              Main Character Culture through the{" "}
              <Link
                href="/contacts"
                className="font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
              >
                official contact details
              </Link>{" "}
              provided on our website.
            </p>

            <div className="space-y-1 text-sm sm:text-[15px] leading-relaxed text-[var(--text)]">
              <p className="m-0">
                <strong className="font-semibold">Business Name:</strong> Main
                Character Culture
              </p>
              <p className="m-0">
                <strong className="font-semibold">Proprietor:</strong> Syed
                Abdul
              </p>
              <p className="m-0">
                <strong className="font-semibold">Location:</strong> Coimbatore,
                Tamil Nadu, India
              </p>
            </div>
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
          href="/terms"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Terms &amp; Conditions</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
        <Link
          href="/refund-policy"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--blue)] dark:text-[#7fb0ff] hover:underline rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          <span>Refund, Return &amp; Replacement Policy</span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
