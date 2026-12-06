import { TRPCError } from "@trpc/server";
import { and, asc, desc, eq, gte, ilike, lt, or, sql, type SQL } from "drizzle-orm";
import { z } from "zod";
import {
  adminAuditLog,
  orderItems,
  orders,
  orderStatusEnum,
  orderStatusHistory,
  paymentMethodEnum,
  payments,
  productImages,
} from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import { db } from "./db";

const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PAGE_LIMIT = 50;

const ORDER_STATUS_VALUES = orderStatusEnum.enumValues;
const PAYMENT_METHOD_VALUES = paymentMethodEnum.enumValues;

type OrderStatus = (typeof ORDER_STATUS_VALUES)[number];

const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending_payment: ["cancelled"],
  placed: ["packed", "cancelled"],
  paid: [],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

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

function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

export const adminOrdersRouter = router({
  list: adminProcedure
    .input(
      z
        .object({
          status: z.enum(ORDER_STATUS_VALUES).optional(),
          paymentMethod: z.enum(PAYMENT_METHOD_VALUES).optional(),
          from: z.string().regex(DATE_RE, "Invalid from date").optional(),
          to: z.string().regex(DATE_RE, "Invalid to date").optional(),
          search: z.string().trim().max(80).optional(),
          cursor: z.number().int().positive().optional(),
        })
        .default({})
    )
    .query(async ({ input }) => {
      const conditions: SQL[] = [];

      if (input.status) {
        conditions.push(eq(orders.status, input.status));
      }
      if (input.paymentMethod) {
        conditions.push(eq(orders.paymentMethod, input.paymentMethod));
      }
      if (input.from) {
        conditions.push(gte(orders.createdAt, istMidnightToUtc(input.from)));
      }
      if (input.to) {
        const endExclusive = new Date(istMidnightToUtc(input.to).getTime() + DAY_MS);
        conditions.push(lt(orders.createdAt, endExclusive));
      }
      if (input.cursor) {
        conditions.push(lt(orders.id, input.cursor));
      }

      const trimmedSearch = input.search?.trim();
      if (trimmedSearch) {
        const prefixPattern = `${escapeLikePattern(trimmedSearch)}%`;
        const digits = trimmedSearch.replace(/\D/g, "");
        if (digits.length > 0) {
          const phonePattern = `%${digits}%`;
          const matchExpr = or(
            ilike(orders.orderNumber, prefixPattern),
            sql`regexp_replace(COALESCE(${orders.shippingAddress}->>'phone', ''), '[^0-9]', '', 'g') LIKE ${phonePattern}`
          );
          if (matchExpr) conditions.push(matchExpr);
        } else {
          conditions.push(ilike(orders.orderNumber, prefixPattern));
        }
      }

      const rows = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          totalPaise: orders.totalPaise,
          createdAt: orders.createdAt,
          shippingAddress: orders.shippingAddress,
          itemCount: sql<number>`COALESCE((SELECT SUM(oi.quantity)::int FROM order_items oi WHERE oi.order_id = ${orders.id}), 0)`,
        })
        .from(orders)
        .where(conditions.length > 0 ? and(...conditions) : undefined)
        .orderBy(desc(orders.id))
        .limit(PAGE_LIMIT + 1);

      const hasMore = rows.length > PAGE_LIMIT;
      const pageRows = hasMore ? rows.slice(0, PAGE_LIMIT) : rows;
      const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

      return {
        items: pageRows.map((row) => ({
          orderNumber: row.orderNumber,
          status: row.status,
          paymentMethod: row.paymentMethod,
          totalPaise: row.totalPaise,
          itemCount: Number(row.itemCount ?? 0),
          createdAt: row.createdAt,
          customerName: row.shippingAddress?.fullName ?? "",
          customerPhone: row.shippingAddress?.phone ?? "",
        })),
        nextCursor,
      };
    }),

  getDetail: adminProcedure
    .input(
      z.object({
        orderNumber: z.string().trim().min(1).max(20),
      })
    )
    .query(async ({ input }) => {
      const [order] = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          paymentMethod: orders.paymentMethod,
          subtotalPaise: orders.subtotalPaise,
          shippingPaise: orders.shippingPaise,
          discountPaise: orders.discountPaise,
          totalPaise: orders.totalPaise,
          courierName: orders.courierName,
          trackingNumber: orders.trackingNumber,
          shippingAddress: orders.shippingAddress,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .where(eq(orders.orderNumber, input.orderNumber))
        .limit(1);

      if (!order) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Order not found.",
        });
      }

      const [itemRows, paymentRows, historyRows] = await Promise.all([
        db
          .select({
            productSlug: orderItems.productSlug,
            productName: orderItems.productName,
            size: orderItems.size,
            quantity: orderItems.quantity,
            unitPricePaise: orderItems.unitPricePaise,
            lineTotalPaise: orderItems.lineTotalPaise,
            imageUrl: productImages.url,
          })
          .from(orderItems)
          .leftJoin(
            productImages,
            and(
              eq(productImages.productId, orderItems.productId),
              eq(productImages.position, 0)
            )
          )
          .where(eq(orderItems.orderId, order.id))
          .orderBy(asc(orderItems.id)),
        db
          .select({
            provider: payments.provider,
            status: payments.status,
            amountPaise: payments.amountPaise,
            createdAt: payments.createdAt,
          })
          .from(payments)
          .where(eq(payments.orderId, order.id))
          .orderBy(asc(payments.createdAt)),
        db
          .select({
            fromStatus: orderStatusHistory.fromStatus,
            toStatus: orderStatusHistory.toStatus,
            note: orderStatusHistory.note,
            createdAt: orderStatusHistory.createdAt,
          })
          .from(orderStatusHistory)
          .where(eq(orderStatusHistory.orderId, order.id))
          .orderBy(asc(orderStatusHistory.createdAt)),
      ]);

      return {
        orderNumber: order.orderNumber,
        status: order.status,
        paymentMethod: order.paymentMethod,
        subtotalPaise: order.subtotalPaise,
        shippingPaise: order.shippingPaise,
        discountPaise: order.discountPaise,
        totalPaise: order.totalPaise,
        courierName: order.courierName,
        trackingNumber: order.trackingNumber,
        shippingAddress: order.shippingAddress,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items: itemRows.map((item) => ({
          productSlug: item.productSlug,
          productName: item.productName,
          size: item.size,
          quantity: item.quantity,
          unitPricePaise: item.unitPricePaise,
          lineTotalPaise: item.lineTotalPaise,
          imageUrl: item.imageUrl ?? null,
        })),
        payments: paymentRows,
        statusHistory: historyRows,
      };
    }),

  advanceStatus: adminProcedure
    .input(
      z.object({
        orderNumber: z.string().trim().min(1).max(20),
        to: z.enum(ORDER_STATUS_VALUES),
        note: z.string().trim().max(300).optional(),
        courierName: z.string().trim().max(80).optional(),
        trackingNumber: z.string().trim().max(64).optional(),
      })
    )
    .mutation(async ({ input }) => {
      if (input.to === "shipped") {
        if (!input.courierName || !input.trackingNumber) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Courier name and tracking number are required when shipping an order.",
          });
        }
      }

      try {
        return await db.transaction(async (tx) => {
          const [order] = await tx
            .select({
              id: orders.id,
              orderNumber: orders.orderNumber,
              status: orders.status,
              paymentMethod: orders.paymentMethod,
              courierName: orders.courierName,
              trackingNumber: orders.trackingNumber,
            })
            .from(orders)
            .where(eq(orders.orderNumber, input.orderNumber))
            .limit(1);

          if (!order) {
            throw new TRPCError({
              code: "NOT_FOUND",
              message: "Order not found.",
            });
          }

          const allowedNext = ALLOWED_TRANSITIONS[order.status] ?? [];
          if (!allowedNext.includes(input.to)) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Invalid status change",
            });
          }

          const now = new Date();
          const nextCourierName =
            input.to === "shipped" ? input.courierName! : order.courierName;
          const nextTrackingNumber =
            input.to === "shipped" ? input.trackingNumber! : order.trackingNumber;

          await tx
            .update(orders)
            .set({
              status: input.to,
              courierName: nextCourierName,
              trackingNumber: nextTrackingNumber,
              updatedAt: now,
            })
            .where(eq(orders.id, order.id));

          await tx.insert(orderStatusHistory).values({
            orderId: order.id,
            fromStatus: order.status,
            toStatus: input.to,
            changedByUserId: null,
            note: input.note || null,
          });

          if (order.paymentMethod === "cod" && input.to === "delivered") {
            await tx
              .update(payments)
              .set({
                status: "cod_collected",
                updatedAt: now,
              })
              .where(
                and(
                  eq(payments.orderId, order.id),
                  eq(payments.provider, "cod")
                )
              );
          }

          await tx.insert(adminAuditLog).values({
            actorUserId: null,
            action: "order.status_changed",
            targetType: "order",
            targetId: order.orderNumber,
            details: {
              actor: "env-admin",
              fromStatus: order.status,
              toStatus: input.to,
              ...(input.to === "shipped"
                ? {
                    courierName: nextCourierName,
                    trackingNumber: nextTrackingNumber,
                  }
                : {}),
              ...(input.note ? { note: input.note } : {}),
            },
          });

          return {
            orderNumber: order.orderNumber,
            status: input.to,
            courierName: nextCourierName,
            trackingNumber: nextTrackingNumber,
          };
        });
      } catch (err) {
        if (err instanceof TRPCError) throw err;
        console.error("Failed to advance order status:", err);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Unable to update order status.",
        });
      }
    }),
});
