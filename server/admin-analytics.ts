import { TRPCError } from "@trpc/server";
import { and, eq, gte, inArray, lt, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import {
  orderItems,
  orders,
  productCategoryEnum,
  productTagEnum,
  productTags,
  products,
  paymentMethodEnum,
} from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { db } from "./db";

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const REVENUE_STATUSES = [
  "placed",
  "paid",
  "packed",
  "shipped",
  "delivered",
] as const;

const CATEGORY_VALUES = productCategoryEnum.enumValues;
const TAG_VALUES = productTagEnum.enumValues;
const PAYMENT_METHOD_VALUES = paymentMethodEnum.enumValues;

const CATEGORY_LABELS: Record<string, string> = {
  jeans: "Denim",
  "other-bottoms": "Trousers",
  shirt: "Shirts",
  "t-shirt": "T-Shirts",
  jersey: "Jerseys",
  jacket: "Jackets",
  shacket: "Shackets",
  accessories: "Accessories",
  knitwear: "Hoodies",
};

const analyticsFilterSchema = z.object({
  range: z.enum(["today", "7d", "30d", "custom"]).default("30d"),
  from: z.string().regex(DATE_RE, "Invalid from date").optional(),
  to: z.string().regex(DATE_RE, "Invalid to date").optional(),
  category: z.enum(CATEGORY_VALUES).optional(),
  tag: z.enum(TAG_VALUES).optional(),
  paymentMethod: z.enum(PAYMENT_METHOD_VALUES).optional(),
});

type AnalyticsFilter = z.infer<typeof analyticsFilterSchema>;

function istDateStringFromUtc(utcDate: Date): string {
  const istShifted = new Date(utcDate.getTime() + IST_OFFSET_MS);
  const y = istShifted.getUTCFullYear();
  const m = String(istShifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(istShifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function istMidnightToUtc(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  const utcMidnight = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  const check = new Date(utcMidnight);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid date value." });
  }
  return new Date(utcMidnight - IST_OFFSET_MS);
}

function resolveIstRange(input: AnalyticsFilter): {
  startUtc: Date;
  endExclusiveUtc: Date;
  istDays: string[];
} {
  const now = new Date();
  const todayIst = istDateStringFromUtc(now);
  const todayMidnightUtc = istMidnightToUtc(todayIst);

  let startMidnightUtc: Date;
  let endDayMidnightUtc: Date;
  let endExclusiveUtc: Date;

  if (input.range === "today") {
    startMidnightUtc = todayMidnightUtc;
    endDayMidnightUtc = todayMidnightUtc;
    endExclusiveUtc = new Date(now.getTime() + 1);
  } else if (input.range === "7d") {
    startMidnightUtc = new Date(todayMidnightUtc.getTime() - 6 * DAY_MS);
    endDayMidnightUtc = todayMidnightUtc;
    endExclusiveUtc = new Date(now.getTime() + 1);
  } else if (input.range === "30d") {
    startMidnightUtc = new Date(todayMidnightUtc.getTime() - 29 * DAY_MS);
    endDayMidnightUtc = todayMidnightUtc;
    endExclusiveUtc = new Date(now.getTime() + 1);
  } else {
    if (!input.from || !input.to) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Custom range requires both start and end dates.",
      });
    }
    startMidnightUtc = istMidnightToUtc(input.from);
    endDayMidnightUtc = istMidnightToUtc(input.to);
    if (endDayMidnightUtc.getTime() < startMidnightUtc.getTime()) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "End date must be on or after start date.",
      });
    }
    const dayCount =
      Math.round((endDayMidnightUtc.getTime() - startMidnightUtc.getTime()) / DAY_MS) + 1;
    if (dayCount > 366) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Custom date range cannot exceed 366 days.",
      });
    }
    endExclusiveUtc = new Date(endDayMidnightUtc.getTime() + DAY_MS);
  }

  const istDays: string[] = [];
  for (
    let t = startMidnightUtc.getTime();
    t <= endDayMidnightUtc.getTime();
    t += DAY_MS
  ) {
    istDays.push(istDateStringFromUtc(new Date(t)));
  }

  return {
    startUtc: startMidnightUtc,
    endExclusiveUtc,
    istDays,
  };
}

function buildOrderDateAndPaymentConditions(
  input: AnalyticsFilter,
  startUtc: Date,
  endExclusiveUtc: Date
): SQL[] {
  const conditions: SQL[] = [
    gte(orders.createdAt, startUtc),
    lt(orders.createdAt, endExclusiveUtc),
  ];
  if (input.paymentMethod) {
    conditions.push(eq(orders.paymentMethod, input.paymentMethod));
  }
  return conditions;
}

function buildOrderItemMatchExists(input: AnalyticsFilter): SQL | null {
  if (!input.category && !input.tag) return null;

  const parts: SQL[] = [sql`oi.order_id = ${orders.id}`];
  if (input.category) {
    parts.push(
      sql`EXISTS (SELECT 1 FROM products p WHERE p.id = oi.product_id AND p.category = ${input.category})`
    );
  }
  if (input.tag) {
    parts.push(
      sql`EXISTS (SELECT 1 FROM product_tags pt WHERE pt.product_id = oi.product_id AND pt.tag = ${input.tag})`
    );
  }

  return sql`EXISTS (SELECT 1 FROM order_items oi WHERE ${sql.join(parts, sql` AND `)})`;
}

function buildJoinedItemConditions(input: AnalyticsFilter): SQL[] {
  const conditions: SQL[] = [];
  if (input.category) {
    conditions.push(eq(products.category, input.category));
  }
  if (input.tag) {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM ${productTags} WHERE ${productTags.productId} = ${orderItems.productId} AND ${productTags.tag} = ${input.tag})`
    );
  }
  return conditions;
}

const istDayExpr = sql<string>`to_char(date_trunc('day', (${orders.createdAt} AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata'), 'YYYY-MM-DD')`;

export const adminAnalyticsRouter = router({
  summary: adminProcedure
    .input(analyticsFilterSchema)
    .query(async ({ input }) => {
      const { startUtc, endExclusiveUtc } = resolveIstRange(input);
      const baseConditions = buildOrderDateAndPaymentConditions(
        input,
        startUtc,
        endExclusiveUtc
      );
      const hasProductFilter = Boolean(input.category || input.tag);
      const existsFilter = buildOrderItemMatchExists(input);
      const orderConditions = existsFilter
        ? [...baseConditions, existsFilter]
        : baseConditions;

      const statusRows = await db
        .select({
          status: orders.status,
          orderCount: sql<number>`COUNT(*)::int`,
          revenuePaise: sql<number>`COALESCE(SUM(${orders.totalPaise}), 0)::bigint`,
        })
        .from(orders)
        .where(and(...orderConditions))
        .groupBy(orders.status);

      let orderCount = 0;
      let grossRevenuePaise = 0;
      let cancelledCount = 0;
      let returnedCount = 0;

      for (const row of statusRows) {
        const count = Number(row.orderCount ?? 0);
        if ((REVENUE_STATUSES as readonly string[]).includes(row.status)) {
          orderCount += count;
          grossRevenuePaise += Number(row.revenuePaise ?? 0);
        } else if (row.status === "cancelled") {
          cancelledCount += count;
        } else if (row.status === "returned") {
          returnedCount += count;
        }
      }

      const itemConditions = [
        ...baseConditions,
        inArray(orders.status, [...REVENUE_STATUSES]),
        ...buildJoinedItemConditions(input),
      ];

      const [unitsRow] = await db
        .select({
          unitsSold: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)::int`,
          itemRevenuePaise: sql<number>`COALESCE(SUM(${orderItems.lineTotalPaise}), 0)::bigint`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(and(...itemConditions));

      const unitsSold = Number(unitsRow?.unitsSold ?? 0);
      if (hasProductFilter) {
        grossRevenuePaise = Number(unitsRow?.itemRevenuePaise ?? 0);
      }

      const averageOrderValuePaise =
        orderCount > 0 ? Math.round(grossRevenuePaise / orderCount) : 0;

      const cancellationDenominator = orderCount + cancelledCount + returnedCount;
      const cancellationRate =
        cancellationDenominator > 0
          ? Number(((cancelledCount / cancellationDenominator) * 100).toFixed(1))
          : 0;

      const returnDenominator = orderCount + returnedCount;
      const returnRate =
        returnDenominator > 0
          ? Number(((returnedCount / returnDenominator) * 100).toFixed(1))
          : 0;

      return {
        grossRevenuePaise,
        orderCount,
        averageOrderValuePaise,
        unitsSold,
        cancelledCount,
        returnedCount,
        cancellationRate,
        returnRate,
      };
    }),

  timeseries: adminProcedure
    .input(analyticsFilterSchema)
    .query(async ({ input }) => {
      const { startUtc, endExclusiveUtc, istDays } = resolveIstRange(input);
      const baseConditions = buildOrderDateAndPaymentConditions(
        input,
        startUtc,
        endExclusiveUtc
      );
      const hasProductFilter = Boolean(input.category || input.tag);

      const byDay = new Map<string, { revenuePaise: number; orderCount: number }>();

      if (!hasProductFilter) {
        const rows = await db
          .select({
            day: istDayExpr,
            revenuePaise: sql<number>`COALESCE(SUM(${orders.totalPaise}), 0)::bigint`,
            orderCount: sql<number>`COUNT(*)::int`,
          })
          .from(orders)
          .where(
            and(...baseConditions, inArray(orders.status, [...REVENUE_STATUSES]))
          )
          .groupBy(istDayExpr);

        for (const r of rows) {
          byDay.set(r.day, {
            revenuePaise: Number(r.revenuePaise ?? 0),
            orderCount: Number(r.orderCount ?? 0),
          });
        }
      } else {
        const itemConditions = [
          ...baseConditions,
          inArray(orders.status, [...REVENUE_STATUSES]),
          ...buildJoinedItemConditions(input),
        ];

        const rows = await db
          .select({
            day: istDayExpr,
            revenuePaise: sql<number>`COALESCE(SUM(${orderItems.lineTotalPaise}), 0)::bigint`,
            orderCount: sql<number>`COUNT(DISTINCT ${orders.id})::int`,
          })
          .from(orderItems)
          .innerJoin(orders, eq(orderItems.orderId, orders.id))
          .leftJoin(products, eq(orderItems.productId, products.id))
          .where(and(...itemConditions))
          .groupBy(istDayExpr);

        for (const r of rows) {
          byDay.set(r.day, {
            revenuePaise: Number(r.revenuePaise ?? 0),
            orderCount: Number(r.orderCount ?? 0),
          });
        }
      }

      return istDays.map((date) => {
        const bucket = byDay.get(date);
        return {
          date,
          revenuePaise: bucket?.revenuePaise ?? 0,
          orderCount: bucket?.orderCount ?? 0,
        };
      });
    }),

  byCategory: adminProcedure
    .input(analyticsFilterSchema)
    .query(async ({ input }) => {
      const { startUtc, endExclusiveUtc } = resolveIstRange(input);
      const conditions = [
        ...buildOrderDateAndPaymentConditions(input, startUtc, endExclusiveUtc),
        inArray(orders.status, [...REVENUE_STATUSES]),
        ...buildJoinedItemConditions(input),
      ];

      const categoryKeyExpr = sql<string>`COALESCE(${products.category}::text, 'Deleted product')`;

      const rows = await db
        .select({
          category: categoryKeyExpr,
          revenuePaise: sql<number>`COALESCE(SUM(${orderItems.lineTotalPaise}), 0)::bigint`,
          units: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)::int`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(and(...conditions))
        .groupBy(categoryKeyExpr);

      return rows
        .map((r) => ({
          category: r.category,
          label: CATEGORY_LABELS[r.category] ?? r.category,
          revenuePaise: Number(r.revenuePaise ?? 0),
          units: Number(r.units ?? 0),
        }))
        .sort((a, b) => b.revenuePaise - a.revenuePaise);
    }),

  topProducts: adminProcedure
    .input(analyticsFilterSchema)
    .query(async ({ input }) => {
      const { startUtc, endExclusiveUtc } = resolveIstRange(input);
      const conditions = [
        ...buildOrderDateAndPaymentConditions(input, startUtc, endExclusiveUtc),
        inArray(orders.status, [...REVENUE_STATUSES]),
        ...buildJoinedItemConditions(input),
      ];

      const rows = await db
        .select({
          slug: orderItems.productSlug,
          name: sql<string>`MAX(${orderItems.productName})`,
          units: sql<number>`COALESCE(SUM(${orderItems.quantity}), 0)::int`,
          revenuePaise: sql<number>`COALESCE(SUM(${orderItems.lineTotalPaise}), 0)::bigint`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(and(...conditions))
        .groupBy(orderItems.productSlug)
        .orderBy(
          sql`COALESCE(SUM(${orderItems.lineTotalPaise}), 0) DESC`,
          sql`COALESCE(SUM(${orderItems.quantity}), 0) DESC`
        )
        .limit(10);

      return rows.map((r) => ({
        name: r.name,
        slug: r.slug,
        units: Number(r.units ?? 0),
        revenuePaise: Number(r.revenuePaise ?? 0),
      }));
    }),

  byPaymentMethod: adminProcedure
    .input(analyticsFilterSchema)
    .query(async ({ input }) => {
      const { startUtc, endExclusiveUtc } = resolveIstRange(input);
      const baseConditions = buildOrderDateAndPaymentConditions(
        input,
        startUtc,
        endExclusiveUtc
      );
      const hasProductFilter = Boolean(input.category || input.tag);

      if (!hasProductFilter) {
        const rows = await db
          .select({
            paymentMethod: orders.paymentMethod,
            orderCount: sql<number>`COUNT(*)::int`,
            revenuePaise: sql<number>`COALESCE(SUM(${orders.totalPaise}), 0)::bigint`,
          })
          .from(orders)
          .where(
            and(...baseConditions, inArray(orders.status, [...REVENUE_STATUSES]))
          )
          .groupBy(orders.paymentMethod);

        return rows
          .map((r) => ({
            paymentMethod: r.paymentMethod,
            orderCount: Number(r.orderCount ?? 0),
            revenuePaise: Number(r.revenuePaise ?? 0),
          }))
          .sort((a, b) => b.revenuePaise - a.revenuePaise);
      }

      const itemConditions = [
        ...baseConditions,
        inArray(orders.status, [...REVENUE_STATUSES]),
        ...buildJoinedItemConditions(input),
      ];

      const rows = await db
        .select({
          paymentMethod: orders.paymentMethod,
          orderCount: sql<number>`COUNT(DISTINCT ${orders.id})::int`,
          revenuePaise: sql<number>`COALESCE(SUM(${orderItems.lineTotalPaise}), 0)::bigint`,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orderItems.orderId, orders.id))
        .leftJoin(products, eq(orderItems.productId, products.id))
        .where(and(...itemConditions))
        .groupBy(orders.paymentMethod);

      return rows
        .map((r) => ({
          paymentMethod: r.paymentMethod,
          orderCount: Number(r.orderCount ?? 0),
          revenuePaise: Number(r.revenuePaise ?? 0),
        }))
        .sort((a, b) => b.revenuePaise - a.revenuePaise);
    }),
});
