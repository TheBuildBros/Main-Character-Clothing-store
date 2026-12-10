import crypto from "crypto";
import bcrypt from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from "./_core/admin-session";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";

const INVALID_CREDENTIALS_MSG = "Incorrect username, email, or password.";
const LOCKED_OUT_MSG = "Too many attempts. Try again in 10 minutes.";
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 10 * 60 * 1000;
const ENV_ADMIN_SUBJECT = "env-admin";

let failedAttempts = 0;
let lockedUntilMs: number | null = null;

function readAdminEnvConfig() {
  const rawUsername = process.env.ADMIN_USERNAME?.trim();
  const rawEmail = process.env.ADMIN_EMAIL?.trim();
  const rawPasswordHash = process.env.ADMIN_PASSWORD_HASH?.trim();

  const missing: string[] = [];
  if (!rawUsername) missing.push("ADMIN_USERNAME");
  if (!rawEmail) missing.push("ADMIN_EMAIL");
  if (!rawPasswordHash) missing.push("ADMIN_PASSWORD_HASH");

  if (missing.length > 0) {
    console.error(`Admin sign-in is not configured: missing ${missing.join(", ")}`);
    throw new TRPCError({
      code: "INTERNAL_SERVER_ERROR",
      message: "Admin sign-in is not configured",
    });
  }

  return {
    username: rawUsername!.toLowerCase(),
    email: rawEmail!.toLowerCase(),
    passwordHash: rawPasswordHash!,
  };
}

function timingSafeEqualNormalized(a: string, b: string): boolean {
  const digestA = crypto
    .createHash("sha256")
    .update(a.toLowerCase(), "utf8")
    .digest();
  const digestB = crypto
    .createHash("sha256")
    .update(b.toLowerCase(), "utf8")
    .digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export const adminAuthRouter = router({
  login: publicProcedure
    .input(
      z.object({
        username: z
          .string()
          .trim()
          .toLowerCase()
          .min(3, INVALID_CREDENTIALS_MSG)
          .max(40, INVALID_CREDENTIALS_MSG),
        email: z
          .string()
          .trim()
          .toLowerCase()
          .email(INVALID_CREDENTIALS_MSG),
        password: z
          .string()
          .min(1, INVALID_CREDENTIALS_MSG)
          .max(128, INVALID_CREDENTIALS_MSG),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const config = readAdminEnvConfig();

      const nowMs = Date.now();
      if (lockedUntilMs !== null && lockedUntilMs > nowMs) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: LOCKED_OUT_MSG,
        });
      }
      if (lockedUntilMs !== null && lockedUntilMs <= nowMs) {
        lockedUntilMs = null;
      }

      const usernameMatch = timingSafeEqualNormalized(
        input.username,
        config.username
      );
      const emailMatch = timingSafeEqualNormalized(input.email, config.email);

      let passwordMatch = false;
      try {
        passwordMatch = await bcrypt.compare(
          input.password,
          config.passwordHash
        );
      } catch {
        passwordMatch = false;
      }

      if (!usernameMatch || !emailMatch || !passwordMatch) {
        failedAttempts += 1;
        if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
          lockedUntilMs = nowMs + LOCKOUT_MS;
          failedAttempts = 0;
        }
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: INVALID_CREDENTIALS_MSG,
        });
      }

      failedAttempts = 0;
      lockedUntilMs = null;

      setAdminSessionCookie(ctx.res, ENV_ADMIN_SUBJECT);
      return {
        name: "Admin",
        username: input.username,
      };
    }),

  me: adminProcedure.query(({ ctx }) => ({
    username: ctx.admin.username,
    name: "Admin",
  })),

  logout: publicProcedure.mutation(({ ctx }) => {
    clearAdminSessionCookie(ctx.res);
    return { success: true } as const;
  }),
});
