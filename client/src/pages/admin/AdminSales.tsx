import { useMemo, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  IndianRupee,
  Package,
  RotateCcw,
  ShoppingBag,
  Table as TableIcon,
  TrendingUp,
  XCircle,
} from "lucide-react";
import {
  CATEGORY_FILTER_OPTIONS,
  formatIstShortDay,
  formatPaise,
  getIstDateInputValue,
  PAYMENT_FILTER_OPTIONS,
  PAYMENT_METHOD_LABELS,
  TAG_FILTER_OPTIONS,
} from "@/lib/admin-format";
import { trpc } from "@/lib/trpc";
import { useMeta } from "@/lib/use-meta";
import { formatPrice } from "@/store/Storefront";

type RangeOption = "today" | "7d" | "30d" | "custom";
type CategoryValue = Exclude<(typeof CATEGORY_FILTER_OPTIONS)[number]["value"], "">;
type TagValue = Exclude<(typeof TAG_FILTER_OPTIONS)[number]["value"], "">;
type PaymentValue = Exclude<(typeof PAYMENT_FILTER_OPTIONS)[number]["value"], "">;

const RANGE_OPTIONS: { value: RangeOption; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "custom", label: "Custom" },
];

const BLUE_PALETTE = [
  "#0057ff",
  "#00aeff",
  "#0033b3",
  "#4b6796",
  "#3b8dff",
  "#7fa6e8",
  "#071430",
  "#bfd4ff",
];

function validateCustomDates(from: string, to: string): string | null {
  if (!from || !to) return "Choose both a start date and an end date.";
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  if (Number.isNaN(fromUtc) || Number.isNaN(toUtc)) {
    return "Enter valid start and end dates.";
  }
  if (toUtc < fromUtc) {
    return "End date must be on or after start date.";
  }
  const days = Math.round((toUtc - fromUtc) / (24 * 60 * 60 * 1000)) + 1;
  if (days > 366) {
    return "Custom range cannot exceed 366 days.";
  }
  return null;
}

function ChartCard({
  title,
  subtitle,
  isLoading,
  isEmpty,
  showTable,
  onToggleTable,
  table,
  children,
}: {
  title: string;
  subtitle: string;
  isLoading: boolean;
  isEmpty: boolean;
  showTable: boolean;
  onToggleTable: () => void;
  table: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="glass-card p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold tracking-tight text-foreground m-0">
            {title}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5 mb-0">{subtitle}</p>
        </div>
        <button
          type="button"
          aria-pressed={showTable}
          onClick={onToggleTable}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#0057ff]/20 bg-white/80 dark:bg-white/10 text-xs font-display font-semibold uppercase tracking-wider text-foreground hover:border-[#0057ff] hover:text-[#0057ff] dark:hover:text-[#6cb8ff] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2"
        >
          {showTable ? (
            <>
              <BarChart3 size={14} aria-hidden="true" />
              <span>View as chart</span>
            </>
          ) : (
            <>
              <TableIcon size={14} aria-hidden="true" />
              <span>View as table</span>
            </>
          )}
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3 py-4" aria-label={`Loading ${title}`}>
          <div className="skeleton-line !h-6 !w-1/3 !mt-0" />
          <div className="skeleton-line !h-48 !w-full" />
        </div>
      ) : isEmpty ? (
        <div className="py-12 text-center border border-dashed border-[var(--line)] rounded-xl">
          <p className="text-sm font-medium text-muted-foreground m-0">
            No orders in this range yet
          </p>
        </div>
      ) : showTable ? (
        <div className="overflow-x-auto">{table}</div>
      ) : (
        <div className="w-full h-72">{children}</div>
      )}
    </section>
  );
}

export default function AdminSales() {
  useMeta({
    title: "Admin | main character cultr — Sales",
    robots: "noindex, nofollow",
  });

  const [range, setRange] = useState<RangeOption>("30d");
  const [fromDate, setFromDate] = useState(() => getIstDateInputValue(29));
  const [toDate, setToDate] = useState(() => getIstDateInputValue(0));
  const [category, setCategory] = useState<"" | CategoryValue>("");
  const [tag, setTag] = useState<"" | TagValue>("");
  const [paymentMethod, setPaymentMethod] = useState<"" | PaymentValue>("");

  const [tableViews, setTableViews] = useState({
    revenue: false,
    orders: false,
    category: false,
    products: false,
    payment: false,
  });

  const customError = useMemo(
    () => (range === "custom" ? validateCustomDates(fromDate, toDate) : null),
    [range, fromDate, toDate]
  );

  const queryEnabled = range !== "custom" || customError === null;

  const queryInput = useMemo(
    () => ({
      range,
      ...(range === "custom" ? { from: fromDate, to: toDate } : {}),
      ...(category ? { category } : {}),
      ...(tag ? { tag } : {}),
      ...(paymentMethod ? { paymentMethod } : {}),
    }),
    [range, fromDate, toDate, category, tag, paymentMethod]
  );

  const summaryQuery = trpc.adminAnalytics.summary.useQuery(queryInput, {
    enabled: queryEnabled,
  });
  const timeseriesQuery = trpc.adminAnalytics.timeseries.useQuery(queryInput, {
    enabled: queryEnabled,
  });
  const categoryQuery = trpc.adminAnalytics.byCategory.useQuery(queryInput, {
    enabled: queryEnabled,
  });
  const topProductsQuery = trpc.adminAnalytics.topProducts.useQuery(queryInput, {
    enabled: queryEnabled,
  });
  const paymentQuery = trpc.adminAnalytics.byPaymentMethod.useQuery(queryInput, {
    enabled: queryEnabled,
  });

  const firstError =
    summaryQuery.error ||
    timeseriesQuery.error ||
    categoryQuery.error ||
    topProductsQuery.error ||
    paymentQuery.error;

  const summary = summaryQuery.data;
  const timeseries = useMemo(
    () =>
      (timeseriesQuery.data ?? []).map((row) => ({
        ...row,
        label: formatIstShortDay(row.date),
        revenueRupees: Math.round(row.revenuePaise) / 100,
      })),
    [timeseriesQuery.data]
  );

  const hasTimeseriesOrders = timeseries.some(
    (d) => d.orderCount > 0 || d.revenuePaise > 0
  );

  const categoryData = useMemo(
    () =>
      (categoryQuery.data ?? []).map((row) => ({
        ...row,
        revenueRupees: Math.round(row.revenuePaise) / 100,
      })),
    [categoryQuery.data]
  );

  const topProductsData = useMemo(
    () =>
      (topProductsQuery.data ?? []).map((row) => ({
        ...row,
        shortName: row.name.length > 26 ? `${row.name.slice(0, 25)}…` : row.name,
        revenueRupees: Math.round(row.revenuePaise) / 100,
      })),
    [topProductsQuery.data]
  );

  const paymentData = useMemo(
    () =>
      (paymentQuery.data ?? []).map((row) => ({
        ...row,
        label: PAYMENT_METHOD_LABELS[row.paymentMethod] ?? row.paymentMethod,
        revenueRupees: Math.round(row.revenuePaise) / 100,
      })),
    [paymentQuery.data]
  );

  const kpiCards = summary
    ? [
        {
          label: "Gross revenue",
          value: formatPaise(summary.grossRevenuePaise),
          sub: "Placed, paid, packed, shipped & delivered",
          icon: IndianRupee,
        },
        {
          label: "Orders",
          value: summary.orderCount.toLocaleString("en-IN"),
          sub: "Revenue-qualifying orders (IST)",
          icon: ShoppingBag,
        },
        {
          label: "Average order value",
          value: formatPaise(summary.averageOrderValuePaise),
          sub: "Gross revenue divided by orders",
          icon: TrendingUp,
        },
        {
          label: "Units sold",
          value: summary.unitsSold.toLocaleString("en-IN"),
          sub: "Total items across qualifying orders",
          icon: Package,
        },
        {
          label: "Cancellation rate",
          value: `${summary.cancellationRate}%`,
          sub: `${summary.cancelledCount.toLocaleString("en-IN")} cancelled`,
          icon: XCircle,
        },
        {
          label: "Return rate",
          value: `${summary.returnRate}%`,
          sub: `${summary.returnedCount.toLocaleString("en-IN")} returned`,
          icon: RotateCcw,
        },
      ]
    : [];

  const isOverallEmpty =
    Boolean(summary) &&
    summary!.orderCount === 0 &&
    summary!.cancelledCount === 0 &&
    summary!.returnedCount === 0;

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <span className="eyebrow">SALES ANALYTICS</span>
        <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-1 mb-1">
          Store performance
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground m-0">
          Revenue, order flow, and product performance grouped in IST (Asia/Kolkata).
        </p>
      </div>

      {/* Filters */}
      <section
        aria-label="Sales filters"
        className="glass-card p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Date range">
          {RANGE_OPTIONS.map((opt) => {
            const active = range === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => setRange(opt.value)}
                className={`px-4 py-2 rounded-full font-display text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0057ff] focus-visible:ring-offset-2 ${
                  active
                    ? "bg-[#0057ff] text-white shadow-[0_6px_18px_rgba(0,87,255,0.28)]"
                    : "bg-white/80 dark:bg-white/10 text-foreground border border-[#0057ff]/20 hover:border-[#0057ff] hover:text-[#0057ff]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {range === "custom" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div>
              <label
                htmlFor="sales-from-date"
                className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                From date (IST)
              </label>
              <input
                id="sales-from-date"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="field-input"
              />
            </div>
            <div>
              <label
                htmlFor="sales-to-date"
                className="block text-xs font-display font-medium uppercase tracking-wider text-muted-foreground mb-1.5"
              >
                To date (IST)
              </label>
              <input
                id="sales-to-date"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="field-input"
              />
            </div>
            {customError && (
              <p className="form-alert error sm:col-span-2 m-0" role="alert">
                {customError}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          <div>
            <label
              htmlFor="sales-category-filter"
              className="block text-xs font-display font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Product type
            </label>
            <select
              id="sales-category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value as "" | CategoryValue)}
              className="field-input"
            >
              {CATEGORY_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sales-tag-filter"
              className="block text-xs font-display font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Tag
            </label>
            <select
              id="sales-tag-filter"
              value={tag}
              onChange={(e) => setTag(e.target.value as "" | TagValue)}
              className="field-input"
            >
              {TAG_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sales-payment-filter"
              className="block text-xs font-display font-bold uppercase tracking-wider text-muted-foreground mb-1.5"
            >
              Payment method
            </label>
            <select
              id="sales-payment-filter"
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "" | PaymentValue)
              }
              className="field-input"
            >
              {PAYMENT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {firstError && (
        <div className="form-alert error" role="alert">
          {firstError.message || "Unable to load sales analytics."}
        </div>
      )}

      {/* KPI Cards */}
      {summaryQuery.isLoading ? (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          aria-label="Loading sales KPIs"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="glass-card p-5 space-y-3">
              <div className="skeleton-line short !mt-0" />
              <div className="skeleton-line !h-9 !w-32" />
              <div className="skeleton-line !w-4/5" />
            </div>
          ))}
        </div>
      ) : (
        summary && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {kpiCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="glass-card p-5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-medium uppercase tracking-wider text-muted-foreground">
                      {card.label}
                    </span>
                    <span className="w-9 h-9 rounded-full bg-[#0057ff]/10 text-[#0057ff] dark:text-[#6cb8ff] flex items-center justify-center">
                      <Icon size={17} aria-hidden="true" />
                    </span>
                  </div>
                  <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground m-0">
                    {card.value}
                  </p>
                  <p className="text-xs text-muted-foreground m-0">{card.sub}</p>
                </div>
              );
            })}
          </div>
        )
      )}

      {isOverallEmpty && (
        <div className="glass-card p-6 text-center">
          <p className="font-display text-base font-bold text-foreground m-0">
            No orders in this range yet
          </p>
          <p className="text-xs text-muted-foreground mt-1 mb-0">
            Try expanding the date range or clearing product filters.
          </p>
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Revenue Over Time (Line) */}
        <ChartCard
          title="Revenue over time"
          subtitle="Daily gross revenue (IST)"
          isLoading={timeseriesQuery.isLoading}
          isEmpty={!hasTimeseriesOrders}
          showTable={tableViews.revenue}
          onToggleTable={() =>
            setTableViews((prev) => ({ ...prev, revenue: !prev.revenue }))
          }
          table={
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-4">Date (IST)</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {timeseries.map((row) => (
                  <tr key={row.date} className="border-b border-[var(--line)]/60">
                    <td className="py-2 pr-4">{row.date}</td>
                    <td className="py-2 text-right font-normal">
                      {formatPaise(row.revenuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeseries} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,87,255,0.12)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#4b6189" }} />
              <YAxis
                tick={{ fontSize: 11, fill: "#4b6189" }}
                tickFormatter={(val: number) => formatPrice(val)}
                width={76}
              />
              <Tooltip
                formatter={(val: number) => [formatPrice(val), "Revenue"]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Line
                type="monotone"
                dataKey="revenueRupees"
                stroke="#0057ff"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#0057ff" }}
                activeDot={{ r: 5, fill: "#00aeff" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Orders Over Time (Bar) */}
        <ChartCard
          title="Orders over time"
          subtitle="Daily qualifying order count (IST)"
          isLoading={timeseriesQuery.isLoading}
          isEmpty={!hasTimeseriesOrders}
          showTable={tableViews.orders}
          onToggleTable={() =>
            setTableViews((prev) => ({ ...prev, orders: !prev.orders }))
          }
          table={
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-4">Date (IST)</th>
                  <th className="py-2 text-right">Orders</th>
                </tr>
              </thead>
              <tbody>
                {timeseries.map((row) => (
                  <tr key={row.date} className="border-b border-[var(--line)]/60">
                    <td className="py-2 pr-4">{row.date}</td>
                    <td className="py-2 text-right font-normal">
                      {row.orderCount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={timeseries} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,87,255,0.12)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#4b6189" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#4b6189" }} width={40} />
              <Tooltip
                formatter={(val: number) => [val.toLocaleString("en-IN"), "Orders"]}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Bar dataKey="orderCount" fill="#0057ff" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Revenue by Product Type (Donut) */}
        <ChartCard
          title="Revenue by product type"
          subtitle="Share of revenue across catalog categories"
          isLoading={categoryQuery.isLoading}
          isEmpty={categoryData.length === 0}
          showTable={tableViews.category}
          onToggleTable={() =>
            setTableViews((prev) => ({ ...prev, category: !prev.category }))
          }
          table={
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-4">Product type</th>
                  <th className="py-2 pr-4 text-right">Units</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {categoryData.map((row) => (
                  <tr key={row.category} className="border-b border-[var(--line)]/60">
                    <td className="py-2 pr-4 font-normal">{row.label}</td>
                    <td className="py-2 pr-4 text-right">
                      {row.units.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 text-right font-normal">
                      {formatPaise(row.revenuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                dataKey="revenueRupees"
                nameKey="label"
                cx="50%"
                cy="48%"
                innerRadius={56}
                outerRadius={92}
                paddingAngle={2}
              >
                {categoryData.map((entry, idx) => (
                  <Cell
                    key={entry.category}
                    fill={BLUE_PALETTE[idx % BLUE_PALETTE.length]}
                  />
                ))}
              </Pie>
              <Tooltip formatter={(val: number) => [formatPrice(val), "Revenue"]} />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 4. Payment Method Split */}
        <ChartCard
          title="Payment method split"
          subtitle="Orders and revenue by payment method"
          isLoading={paymentQuery.isLoading}
          isEmpty={paymentData.length === 0}
          showTable={tableViews.payment}
          onToggleTable={() =>
            setTableViews((prev) => ({ ...prev, payment: !prev.payment }))
          }
          table={
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] text-xs font-display font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="py-2 pr-4">Payment method</th>
                  <th className="py-2 pr-4 text-right">Orders</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {paymentData.map((row) => (
                  <tr
                    key={row.paymentMethod}
                    className="border-b border-[var(--line)]/60"
                  >
                    <td className="py-2 pr-4 font-normal">{row.label}</td>
                    <td className="py-2 pr-4 text-right">
                      {row.orderCount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-2 text-right font-normal">
                      {formatPaise(row.revenuePaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={paymentData}
                dataKey="revenueRupees"
                nameKey="label"
                cx="50%"
                cy="48%"
                innerRadius={56}
                outerRadius={92}
                paddingAngle={2}
              >
                {paymentData.map((entry, idx) => (
                  <Cell
                    key={entry.paymentMethod}
                    fill={BLUE_PALETTE[idx % BLUE_PALETTE.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: number, _name, item) => {
                  const ordersCount = item?.payload?.orderCount ?? 0;
                  return [
                    `${formatPrice(val)} (${ordersCount} orders)`,
                    item?.payload?.label ?? "Revenue",
                  ];
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* 5. Top 10 Products (Horizontal Bar) */}
      <ChartCard
        title="Top 10 products"
        subtitle="Highest revenue products in the selected range"
        isLoading={topProductsQuery.isLoading}
        isEmpty={topProductsData.length === 0}
        showTable={tableViews.products}
        onToggleTable={() =>
          setTableViews((prev) => ({ ...prev, products: !prev.products }))
        }
        table={
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--line)] text-xs font-display uppercase tracking-wider text-muted-foreground">
                <th className="py-2 pr-4">Product</th>
                <th className="py-2 pr-4">Slug</th>
                <th className="py-2 pr-4 text-right">Units</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody>
              {topProductsData.map((row) => (
                <tr key={row.slug} className="border-b border-[var(--line)]/60">
                  <td className="py-2 pr-4 font-normal">{row.name}</td>
                  <td className="py-2 pr-4 text-xs text-muted-foreground">
                    {row.slug}
                  </td>
                  <td className="py-2 pr-4 text-right">
                    {row.units.toLocaleString("en-IN")}
                  </td>
                  <td className="py-2 text-right font-semibold">
                    {formatPaise(row.revenuePaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={topProductsData}
            layout="vertical"
            margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,87,255,0.12)" />
            <XAxis
              type="number"
              tick={{ fontSize: 11, fill: "#4b6189" }}
              tickFormatter={(val: number) => formatPrice(val)}
            />
            <YAxis
              type="category"
              dataKey="shortName"
              tick={{ fontSize: 11, fill: "#071430" }}
              width={160}
            />
            <Tooltip
              formatter={(val: number, _name, item) => [
                `${formatPrice(val)} (${item?.payload?.units ?? 0} units)`,
                "Revenue",
              ]}
            />
            <Bar dataKey="revenueRupees" fill="#0057ff" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}
