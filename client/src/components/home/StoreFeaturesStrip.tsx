import { ArrowLeftRight, MapPin, ShieldCheck, Truck } from "lucide-react";
import { Link } from "wouter";

const STORE_FEATURES = [
  {
    title: "Free Delivery Over ₹5,000",
    description:
      "Pan-India shipping across serviceable pincodes, delivered free on orders of ₹5,000 or more.",
    icon: Truck,
    href: "/shipping-policy",
  },
  {
    title: "Easy Exchanges & Replacements",
    description:
      "Eligible size exchanges and equivalent-value replacements with zero extra shipping charges.",
    icon: ArrowLeftRight,
    href: "/refund-policy",
  },
  {
    title: "Garment Warranty",
    description:
      "3, 6, or 12-month warranty on selected pieces covering stitching, colour, and shrinkage.",
    icon: ShieldCheck,
    href: "/refund-policy",
  },
  {
    title: "Coimbatore Flagship Studio",
    description:
      "Visit our Saravanampatti store to feel fabric weights and try silhouettes in person.",
    icon: MapPin,
    href: "/contacts",
  },
] as const;

export function StoreFeaturesStrip() {
  return (
    <section
      aria-label="Store highlights and policies"
      className="home-section home-section--features"
    >
      <div className="store-features-grid">
        {STORE_FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <Link
              key={feature.title}
              href={feature.href}
              className="store-feature-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff]"
            >
              <span className="store-feature-icon" aria-hidden="true">
                <Icon size={20} strokeWidth={2} />
              </span>
              <div className="space-y-1">
                <h3 className="text-[13.5px] sm:text-sm font-bold text-[var(--text)] m-0 leading-snug">
                  {feature.title}
                </h3>
                <p className="text-xs leading-relaxed text-[var(--muted)] m-0">
                  {feature.description}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
