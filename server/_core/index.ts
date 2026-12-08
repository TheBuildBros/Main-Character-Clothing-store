import "dotenv/config";
import express from "express";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { publicPlatformScript } from "./publicConfig";
import { appRouter } from "../routers";
import { closeDb } from "../db";
import { createContext } from "./context";
import { resolveDistPublicPath, serveStatic } from "./static";

function validateProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;
  const missing: string[] = [];
  if (!process.env.DATABASE_URL?.trim()) missing.push("DATABASE_URL");
  if (!process.env.JWT_SECRET?.trim()) missing.push("JWT_SECRET");
  if (missing.length > 0) {
    console.error(
      `Missing required production environment variables: ${missing.join(", ")}`
    );
    process.exit(1);
  }
}

async function startServer() {
  validateProductionEnv();
  console.log("Starting server...");
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (process.env.NODE_ENV === "production") {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=31536000; includeSubDomains"
      );
    }
    next();
  });

  app.use(cookieParser());
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => {
    res.set("Cache-Control", "no-store").json({
      status: "ok",
      uptime: Math.round(process.uptime()),
    });
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res
      .set("Cache-Control", "no-store")
      .type("application/javascript")
      .send(publicPlatformScript());
  });
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // Compiled dist/index.js serves static dist/public even if host env overrides NODE_ENV
  const isCompiledBundle =
    import.meta.url.endsWith(".js") || import.meta.url.endsWith(".mjs");
  const shouldServeStatic =
    process.env.NODE_ENV === "production" ||
    (isCompiledBundle && resolveDistPublicPath() !== null);

  if (shouldServeStatic) {
    serveStatic(app);
  } else {
    const devViteModule = "./vite";
    const { setupVite } = (await import(devViteModule)) as typeof import("./vite");
    await setupVite(app, server);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Invalid PORT");
  }
  server.on("error", (error) => {
    console.error("Server failed:", error.message);
    process.exit(1);
  });

  let shuttingDown = false;
  const shutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}, closing server gracefully...`);
    const forceTimer = setTimeout(() => {
      console.error("Graceful shutdown timed out; forcing exit.");
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    server.close(async () => {
      try {
        await closeDb();
      } catch (err) {
        console.error("Error closing database pool:", err);
      }
      clearTimeout(forceTimer);
      process.exit(0);
    });
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  server.listen(port, "0.0.0.0", () =>
    console.log(`Server listening on port ${port}`)
  );
}

startServer().catch((error) => {
  console.error("Server failed to start:", error);
  process.exit(1);
});
