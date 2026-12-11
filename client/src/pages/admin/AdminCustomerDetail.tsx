import {
  ArrowLeft,
  Heart,
  IndianRupee,
  MapPin,
  ShoppingBag,
  UserRound,
} from "lucide-react";
import { Link, useRoute } from "wouter";
import {
  formatIstDate,
  formatIstDateTime,
  formatPaise,
  getStatusBadgeClass,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";

export default function AdminCustomerDetail() {
  useMeta({
    title: "Admin | main character cultr — Customer",
    robots: "noindex, nofollow",
  });

  const [, params] = useRoute("/admin/customers/:id");
  const customerId = params?.id ? Number(params.id) : 0;
  const validId = Number.isInteger(customerId) && customerId > 0;

  const detailQuery = trpc.adminCustomers.get.useQuery(
    { id: customerId },
    { enabled: validId }
  );

  if (!validId) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/customers"
          className="text-link inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to customers</span>
        </Link>
        <div className="form-alert error" role="alert">
          Invalid customer link.
        </div>
      </div>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-6" aria-label="Loading customer details">
        <div className="skeleton-line !h-8 !w-56 !mt-0" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="glass-card p-5 space-y-3">
              <div className="skeleton-line short !mt-0" />
              <div className="skeleton-line !h-8 !w-24" />
            </div>
          ))}
        </div>
        <div className="glass-card p-6 space-y-3">
          <div className="skeleton-line !h-6 !w-40" />
          <div className="skeleton-line !h-24 !w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/customers"
          className="text-link inline-flex items-center gap-1.5 text-sm"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to customers</span>
        </Link>
        <div className="form-alert error" role="alert">
          {detailQuery.error?.message || "Customer not found."}
        </div>
      </div>
    );
  }

  const { profile, addresses, orders, wishlistCount, orderCount, totalSpentPaise } =
    detailQuery.data;

  const summaryCards = [
    {
      label: "Orders",
      value: orderCount.toLocaleString("en-IN"),
      sub: "Revenue-qualifying orders",
      icon: ShoppingBag,
    },
    {
      label: "Total spent",
      value: formatPaise(totalSpentPaise),
      sub: "Lifetime spend",
      icon: IndianRupee,
    },
    {
      label: "Wishlist items",
      value: wishlistCount.toLocaleString("en-IN"),
      sub: `${addresses.length} saved ${addresses.length === 1 ? "address" : "addresses"}`,
      icon: Heart,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Link
          href="/admin/customers"
          className="text-link inline-flex items-center gap-1.5 text-xs font-display uppercase tracking-wider"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to customers</span>
        </Link>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight m-0">
          {profile.name}
        </h2>
        <p className="text-xs text-muted-foreground m-0">{profile.email}</p>
      </div>

      {/* Summary Numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card p-5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {card.label}
                </span>
                <span className="w-9 h-9 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center">
                  <Icon size={17} aria-hidden="true" />
                </span>
              </div>
              <p className="font-display text-3xl font-bold tracking-tight text-foreground m-0">
                {card.value}
              </p>
              <p className="text-xs text-muted-foreground m-0">{card.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile & Addresses */}
        <div className="space-y-6">
          <section className="glass-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <UserRound size={16} className="text-[#0057ff]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold tracking-tight m-0">
                Profile
              </h3>
            </div>
            <dl className="space-y-2.5 text-xs m-0">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-semibold text-foreground text-right m-0">
                  {profile.name}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="font-medium text-foreground text-right break-all m-0">
                  {profile.email}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Phone</dt>
                <dd className="font-medium text-foreground text-right m-0">
                  {profile.phone || "Not added"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Email status</dt>
                <dd className="font-semibold text-foreground text-right m-0">
                  {profile.emailVerified ? "Verified" : "Unverified"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Joined (IST)</dt>
                <dd className="text-foreground text-right m-0">
                  {formatIstDate(profile.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Last sign-in (IST)</dt>
                <dd className="text-foreground text-right m-0">
                  {formatIstDateTime(profile.lastSignedIn)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="glass-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin size={16} className="text-[#0057ff]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold tracking-tight m-0">
                Saved addresses ({addresses.length})
              </h3>
            </div>

            {addresses.length === 0 ? (
              <p className="text-xs text-muted-foreground m-0">
                No saved addresses yet.
              </p>
            ) : (
              <div className="space-y-3">
                {addresses.map((addr, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/40 space-y-1 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-foreground">
                        {addr.fullName}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-display uppercase tracking-wider bg-white/80 dark:bg-white/10 border border-[var(--line)] text-muted-foreground">
                        {addr.addressType}
                      </span>
                      {addr.isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-display font-semibold uppercase tracking-wider bg-[#0057ff]/12 text-[#0057ff] dark:text-[#6cb8ff]">
                          Default
                        </span>
                      )}
                    </div>
                    <p className="text-muted-foreground m-0">{addr.phone}</p>
                    <p className="text-muted-foreground m-0">
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ""}
                    </p>
                    {addr.landmark && (
                      <p className="text-muted-foreground m-0">
                        Landmark: {addr.landmark}
                      </p>
                    )}
                    <p className="text-muted-foreground m-0">
                      {addr.city}, {addr.state} — {addr.pincode}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Orders List */}
        <section className="lg:col-span-2 glass-card overflow-hidden self-start">
          <div className="p-5 sm:p-6 border-b border-[var(--line)]">
            <h3 className="font-display text-base font-semibold tracking-tight m-0">
              Recent orders ({orders.length})
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5 mb-0">
              Showing up to the 50 most recent orders placed by this customer.
            </p>
          </div>

          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-muted-foreground m-0">
                This customer has not placed any orders yet.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[var(--line)] bg-[var(--surface-2)]/60 text-[11px] font-display font-semibold uppercase tracking-wider text-muted-foreground">
                    <th className="py-3 px-4">Order #</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Date (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.orderNumber}
                      className="border-b border-[var(--line)]/60 hover:bg-[#0057ff]/5 transition-colors"
                    >
                      <td className="py-3 px-4 font-display font-normal whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(
                            order.orderNumber
                          )}`}
                          className="text-[#0057ff] dark:text-[#6cb8ff] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] rounded"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-display font-semibold uppercase tracking-wider border ${getStatusBadgeClass(
                            order.status
                          )}`}
                        >
                          {ORDER_STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {PAYMENT_METHOD_LABELS[order.paymentMethod] ??
                          order.paymentMethod}
                      </td>
                      <td className="py-3 px-4 text-right font-normal whitespace-nowrap">
                        {formatPaise(order.totalPaise)}
                      </td>
                      <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                        {formatIstDateTime(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
