import express from "express";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerStorageProxy } from "./storageProxy";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { ENV } from "./env";

export function createApp() {
  const app = express();

  // Keep the existing upload contract for non-Vercel deployments.
  // Vercel's platform request-size ceiling still applies to serverless requests.
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  registerStorageProxy(app);
  registerOAuthRoutes(app);

  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  );


  app.get("/api/health", (_req: any, res: any) => {
    res.status(200).json({
      status: "ok",
      service: "pro-video-studio",
      databaseConfigured: Boolean(ENV.databaseUrl),
      authConfigured: Boolean(ENV.oAuthServerUrl && ENV.appId && ENV.cookieSecret),
      mediaConfigured: Boolean(ENV.forgeApiUrl && ENV.forgeApiKey),
    });
  });

  return app;
}
