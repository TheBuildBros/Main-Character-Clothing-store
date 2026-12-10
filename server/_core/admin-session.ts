import jwt from "jsonwebtoken";
import type { CookieOptions, Response } from "express";

export const ADMIN_COOKIE_NAME = "mc_admin_session";

export const ADMIN_SESSION_MINUTES = 720;

function getAdminCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  };
}

export function setAdminSessionCookie(res: Response, openId: string) {
  const token = jwt.sign(
    { sub: openId, scope: "admin" },
    process.env.JWT_SECRET!,
    { expiresIn: ADMIN_SESSION_MINUTES * 60 }
  );

  res.cookie(ADMIN_COOKIE_NAME, token, {
    ...getAdminCookieOptions(),
    maxAge: ADMIN_SESSION_MINUTES * 60 * 1000,
  });
}

export function verifyAdminSessionToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET!);
    if (
      typeof payload === "object" &&
      payload !== null &&
      "scope" in payload &&
      payload.scope === "admin" &&
      typeof payload.sub === "string" &&
      payload.sub.length > 0
    ) {
      return payload.sub;
    }
    return null;
  } catch {
    return null;
  }
}

export function clearAdminSessionCookie(res: Response) {
  res.clearCookie(ADMIN_COOKIE_NAME, getAdminCookieOptions());
}
