import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { users, type User } from "../../drizzle/schema";
import { verifySessionToken } from "./session";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "./admin-session";
import { COOKIE_NAME } from "../../shared/const";

export type AdminSessionUser = {
  userId: number;
  username: string;
  name: string;
  email: string;
};

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
  admin: AdminSessionUser | null;
};

export async function createContext(opts: CreateExpressContextOptions): Promise<TrpcContext> {
  let user: User | null = null;
  const token = opts.req.cookies?.[COOKIE_NAME];

  if (token) {
    const openId = verifySessionToken(token);
    if (openId) {
      const [found] = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
      user = found ?? null;
    }
  }

  let admin: AdminSessionUser | null = null;
  const adminToken = opts.req.cookies?.[ADMIN_COOKIE_NAME];

  if (adminToken) {
    const adminSub = verifyAdminSessionToken(adminToken);
    if (adminSub === "env-admin") {
      const envUsername = process.env.ADMIN_USERNAME?.trim().toLowerCase();
      const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
      if (envUsername && envEmail) {
        admin = {
          userId: 0,
          username: envUsername,
          name: "Admin",
          email: envEmail,
        };
      }
    }
  }

  return { req: opts.req, res: opts.res, user, admin };
}
