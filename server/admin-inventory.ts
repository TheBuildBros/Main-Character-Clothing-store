import { desc } from "drizzle-orm";
import { z } from "zod";
import {
  adminAuditLog,
  productCategoryEnum,
  productSizeEnum,
} from "../drizzle/schema";
import { adminProcedure, router } from "./_core/trpc";
import {
  getInventoryList,
  getStockHistory,
  runAdjustStock,
} from "./admin-products";
import { db } from "./db";

const CATEGORY_VALUES = productCategoryEnum.enumValues;
const SIZE_VALUES = productSizeEnum.enumValues;

export const adminInventoryRouter = router({
  inventory: adminProcedure
    .input(
      z
        .object({
          category: z.enum(CATEGORY_VALUES).optional(),
          stock: z.enum(["all", "low", "out"]).default("all"),
          search: z.string().trim().max(120).optional(),
          limit: z.number().int().min(1).max(50).default(50),
          cursor: z.number().int().positive().optional(),
        })
        .default({ stock: "all", limit: 50 })
    )
    .query(async ({ input }) => getInventoryList(input)),

  adjustStock: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive(),
        size: z.enum(SIZE_VALUES),
        newStock: z
          .number()
          .int("Stock must be a whole number")
          .min(0, "Stock cannot be negative")
          .max(100_000, "Stock cannot exceed 100,000"),
        reason: z.enum(["restock", "manual_adjustment", "return"]),
        note: z
          .string()
          .trim()
          .min(3, "Note must be at least 3 characters")
          .max(200, "Note cannot exceed 200 characters"),
      })
    )
    .mutation(async ({ input }) => runAdjustStock(input)),

  stockHistory: adminProcedure
    .input(
      z.object({
        productId: z.number().int().positive(),
        limit: z.number().int().min(1).max(50).default(20),
      })
    )
    .query(async ({ input }) => getStockHistory(input)),

  activityLog: adminProcedure.query(async () => {
    const rows = await db
      .select({
        id: adminAuditLog.id,
        action: adminAuditLog.action,
        targetType: adminAuditLog.targetType,
        targetId: adminAuditLog.targetId,
        createdAt: adminAuditLog.createdAt,
      })
      .from(adminAuditLog)
      .orderBy(desc(adminAuditLog.createdAt), desc(adminAuditLog.id))
      .limit(100);

    return rows;
  }),
});
