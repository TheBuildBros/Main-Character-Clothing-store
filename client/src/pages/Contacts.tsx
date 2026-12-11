import {
  Building2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Star,
} from "lucide-react";
import { Link } from "wouter";
import { useMeta } from "@/lib/use-meta";
import { ScrollReveal } from "@/components/MotionPrimitives";

const GOOGLE_MAPS_URL = "https://share.google/ycRTlst3e0iIlM1Vb";
const STORE_ADDRESS =
  "Kondayampalayam Rd, MGR Nagar, Saravanampatti, Coimbatore, Varathaiyangar Palayam, Tamil Nadu 641110";

const STORE_HOURS: ReadonlyArray<{ day: string; hours: string }> = [
  { day: "Monday", hours: "11:00 AM – 12:00 AM" },
  { day: "Tuesday", hours: "11:00 AM – 11:00 PM" },
  { day: "Wednesday", hours: "11:00 AM – 11:00 PM" },
  { day: "Thursday", hours: "11:00 AM – 11:00 PM" },
  { day: "Friday", hours: "3:30 PM – 10:30 PM and 11:00 PM – 12:00 AM" },
  { day: "Saturday", hours: "Open 24 hours" },
  { day: "Sunday", hours: "10:30 AM – 12:00 AM" },
];

function getCurrentIstWeekday(): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    }).format(new Date());
  } catch {
    return "";
  }
}

export default function Contacts() {
  useMeta({
    title: "Contact us | main character cultr",
    description:
      "Visit our store in Saravanampatti, Coimbatore, call or email us, and check our store hours. We are here when you need us.",
  });

  const todayIst = getCurrentIstWeekday();

  return (
    <div className="catalog-page max-w-6xl mx-auto">
      <div className="breadcrumbs">
        <Link
          href="/"
          className="hover:text-[var(--blue)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
        >
          HOME
        </Link>{" "}
        <span>/</span> CONTACT US
      </div>

      <ScrollReveal>
        <div className="mb-10 sm:mb-12">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mb-3 text-[var(--text)]">
            Contact us
          </h1>
          <p className="text-[15px] text-[var(--muted)] max-w-2xl leading-relaxed m-0">
            Official store, contact, and operating details for{" "}
            <span className="shop-name-en font-semibold text-[var(--text)]">
              main character cultr
            </span>
            .
          </p>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 pb-12 sm:pb-6">
        {/* 1. Business details */}
        <ScrollReveal>
          <section
            aria-labelledby="contacts-business-heading"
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
                id="contacts-business-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Business details
              </h2>
            </div>

            <dl className="m-0 space-y-4">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Legal name
                </dt>
                <dd className="shop-name-en mt-1 ml-0 text-sm sm:text-base font-semibold text-[var(--text)]">
                  main character cultr
                </dd>
              </div>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Proprietor
                </dt>
                <dd className="mt-1 ml-0 text-sm sm:text-base font-medium text-[var(--text)]">
                  [PROPRIETOR NAME]
                </dd>
              </div>
            </dl>
          </section>
        </ScrollReveal>

        {/* 2. Visit our store */}
        <ScrollReveal delay={0.05}>
          <section
            aria-labelledby="contacts-store-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <MapPin size={18} aria-hidden="true" />
              </div>
              <h2
                id="contacts-store-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Visit our store
              </h2>
            </div>

            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <address className="not-italic text-sm sm:text-[15px] leading-relaxed text-[var(--text)] m-0">
                  {STORE_ADDRESS}
                </address>

                <p className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text)] m-0">
                  <Star
                    size={16}
                    aria-hidden="true"
                    className="text-[var(--blue)] dark:text-[#7fb0ff] fill-current shrink-0"
                  />
                  <span>5.0 out of 5 (11 reviews)</span>
                </p>
              </div>

              <div className="pt-2">
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open in Google Maps (opens in a new tab)"
                  className="button-primary !font-semibold inline-flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink size={15} aria-hidden="true" />
                </a>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* 3. Contact */}
        <ScrollReveal delay={0.08}>
          <section
            aria-labelledby="contacts-direct-heading"
            className="glass-card p-6 sm:p-8 h-full flex flex-col gap-5"
          >
            <div className="flex items-center gap-3 pb-4 border-b border-[var(--line)]">
              <div
                aria-hidden="true"
                className="w-10 h-10 rounded-full bg-[#0057ff]/10 dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff] flex items-center justify-center shrink-0"
              >
                <Phone size={18} aria-hidden="true" />
              </div>
              <h2
                id="contacts-direct-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Contact
              </h2>
            </div>

            <dl className="m-0 space-y-4">
              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5">
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Phone
                </dt>
                <dd className="mt-1.5 ml-0">
                  <a
                    href="tel:+919597659446"
                    className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--text)] hover:text-[var(--blue)] dark:hover:text-[#7fb0ff] transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <Phone
                      size={15}
                      aria-hidden="true"
                      className="text-[var(--blue)] dark:text-[#7fb0ff] shrink-0"
                    />
                    <span>+91 95976 59446</span>
                  </a>
                </dd>
              </div>

              <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3.5">
                <dt className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                  Email
                </dt>
                <dd className="mt-1.5 ml-0">
                  <a
                    href="mailto:maincharacterculture@gmail.com"
                    className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold text-[var(--text)] hover:text-[var(--blue)] dark:hover:text-[#7fb0ff] transition-colors break-all rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--blue)]"
                  >
                    <Mail
                      size={15}
                      aria-hidden="true"
                      className="text-[var(--blue)] dark:text-[#7fb0ff] shrink-0"
                    />
                    <span>maincharacterculture@gmail.com</span>
                  </a>
                </dd>
              </div>
            </dl>
          </section>
        </ScrollReveal>

        {/* 4. Store hours */}
        <ScrollReveal delay={0.1}>
          <section
            aria-labelledby="contacts-hours-heading"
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
                id="contacts-hours-heading"
                className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text)] m-0"
              >
                Store hours
              </h2>
            </div>

            <dl className="m-0 divide-y divide-[var(--line)]">
              {STORE_HOURS.map(({ day, hours }) => {
                const isToday = todayIst === day;
                return (
                  <div
                    key={day}
                    className={`flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 py-2.5 px-2.5 rounded-md ${
                      isToday
                        ? "bg-[#0057ff]/[0.06] dark:bg-[#1f6bff]/15 text-[var(--blue)] dark:text-[#7fb0ff]"
                        : ""
                    }`}
                  >
                    <dt
                      className={`text-sm font-medium ${
                        isToday
                          ? "text-[var(--blue)] dark:text-[#7fb0ff]"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {day}
                      {isToday && (
                        <span className="ml-2 text-xs font-medium uppercase tracking-wider">
                          (Today)
                        </span>
                      )}
                    </dt>
                    <dd
                      className={`ml-0 text-sm font-normal sm:text-right ${
                        isToday
                          ? "text-[var(--blue)] dark:text-[#7fb0ff]"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      {hours}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </section>
        </ScrollReveal>
      </div>
    </div>
  );
}
