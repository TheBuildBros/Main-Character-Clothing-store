import { desc, eq } from "drizzle-orm";
import { orders } from "../drizzle/schema";
import { protectedProcedure, router } from "./_core/trpc";
import { db } from "./db";

export const customerOrdersRouter = router({
  listMine: protectedProcedure.query(async ({ ctx }) => {
    const rows = await db
      .select({
        orderNumber: orders.orderNumber,
        status: orders.status,
        createdAt: orders.createdAt,
        totalPaise: orders.totalPaise,
        courierName: orders.courierName,
        trackingNumber: orders.trackingNumber,
      })
      .from(orders)
      .where(eq(orders.userId, ctx.user.id))
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(20);

    return rows;
  }),
});
