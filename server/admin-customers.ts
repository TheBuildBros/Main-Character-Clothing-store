import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import { addresses, orders, users, wishlistItems } from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { db } from "./db";

const REVENUE_STATUSES = [
  "placed",
  "paid",
  "packed",
  "shipped",
  "delivered",
] as const;

function escapeLike(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

const revenueOrderCountExpr = sql<number>`COALESCE((SELECT COUNT(*)::int FROM orders o WHERE o.user_id = ${users.id} AND o.status IN ('placed', 'paid', 'packed', 'shipped', 'delivered')), 0)`;
const revenueTotalSpentExpr = sql<number>`COALESCE((SELECT SUM(o.total_paise)::bigint FROM orders o WHERE o.user_id = ${users.id} AND o.status IN ('placed', 'paid', 'packed', 'shipped', 'delivered')), 0)`;

export const adminCustomersRouter = router({
  list: adminProcedure
    .input(
      z
        .object({
          search: z.string().trim().max(120).optional(),
          sort: z.enum(["recent", "spend", "orders"]).default("recent"),
          limit: z.number().int().min(1).max(50).default(50),
          cursor: z.number().int().nonnegative().optional(),
        })
        .default({ sort: "recent", limit: 50 })
    )
    .query(async ({ input }) => {
      const conditions: SQL[] = [];
      const offset = input.cursor ?? 0;

      if (input.search) {
        const pattern = `%${escapeLike(input.search)}%`;
        const match = or(
          ilike(users.name, pattern),
          ilike(users.email, pattern),
          ilike(users.phone, pattern)
        );
        if (match) conditions.push(match);
      }

      const orderByClauses =
        input.sort === "spend"
          ? [desc(revenueTotalSpentExpr), desc(users.id)]
          : input.sort === "orders"
          ? [desc(revenueOrderCountExpr), desc(users.id)]
          : [desc(users.createdAt), desc(users.id)];

      const rows = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
          orderCount: revenueOrderCountExpr,
          totalSpentPaise: revenueTotalSpentExpr,
        })
        .from(users)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(...orderByClauses)
        .limit(input.limit + 1)
        .offset(offset);

      const hasMore = rows.length > input.limit;
      const pageRows = hasMore ? rows.slice(0, input.limit) : rows;
      const nextCursor = hasMore ? offset + input.limit : null;

      return {
        items: pageRows.map((row) => ({
          id: row.id,
          name: row.name,
          email: row.email,
          phone: row.phone ?? null,
          role: row.role,
          emailVerified: row.emailVerified,
          createdAt: row.createdAt,
          lastSignedIn: row.lastSignedIn,
          orderCount: Number(row.orderCount ?? 0),
          totalSpentPaise: Number(row.totalSpentPaise ?? 0),
        })),
        nextCursor,
      };
    }),

  get: adminProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const [customer] = await db
        .select({
          id: users.id,
          name: users.name,
          email: users.email,
          phone: users.phone,
          role: users.role,
          emailVerified: users.emailVerified,
          createdAt: users.createdAt,
          lastSignedIn: users.lastSignedIn,
        })
        .from(users)
        .where(eq(users.id, input.id))
        .limit(1);

      if (!customer) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found.",
        });
      }

      const [addressRows, recentOrders, [wishlistRow], [statsRow]] =
        await Promise.all([
          db
            .select({
              id: addresses.id,
              fullName: addresses.fullName,
              phone: addresses.phone,
              pincode: addresses.pincode,
              city: addresses.city,
              state: addresses.state,
              line1: addresses.line1,
              line2: addresses.line2,
              landmark: addresses.landmark,
              addressType: addresses.addressType,
              isDefault: addresses.isDefault,
              createdAt: addresses.createdAt,
              updatedAt: addresses.updatedAt,
            })
            .from(addresses)
            .where(eq(addresses.userId, customer.id))
            .orderBy(desc(addresses.isDefault), desc(addresses.createdAt)),
          db
            .select({
              orderNumber: orders.orderNumber,
              status: orders.status,
              paymentMethod: orders.paymentMethod,
              totalPaise: orders.totalPaise,
              createdAt: orders.createdAt,
            })
            .from(orders)
            .where(eq(orders.userId, customer.id))
            .orderBy(desc(orders.createdAt), desc(orders.id))
            .limit(50),
          db
            .select({ count: sql<number>`COUNT(*)::int` })
            .from(wishlistItems)
            .where(eq(wishlistItems.userId, customer.id)),
          db
            .select({
              orderCount: sql<number>`COUNT(*)::int`,
              totalSpentPaise: sql<number>`COALESCE(SUM(${orders.totalPaise}), 0)::bigint`,
            })
            .from(orders)
            .where(
              and(
                eq(orders.userId, customer.id),
                inArray(orders.status, [...REVENUE_STATUSES])
              )
            ),
        ]);

      return {
        profile: {
          name: customer.name,
          email: customer.email,
          phone: customer.phone ?? null,
          role: customer.role,
          emailVerified: customer.emailVerified,
          createdAt: customer.createdAt,
          lastSignedIn: customer.lastSignedIn,
        },
        addresses: addressRows,
        orders: recentOrders,
        wishlistCount: Number(wishlistRow?.count ?? 0),
        orderCount: Number(statsRow?.orderCount ?? 0),
        totalSpentPaise: Number(statsRow?.totalSpentPaise ?? 0),
      };
    }),
});
