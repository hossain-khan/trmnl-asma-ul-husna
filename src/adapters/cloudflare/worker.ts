import { serveBorderArtwork } from "../../core/border-art.js";
import hbWasm from "harfbuzzjs/hb.wasm";
import amiriBold from "../../../assets/fonts/Amiri-Bold.ttf";
import { createNameRenderer, serveNameArtwork, type NameRenderer } from "../../core/name-art.js";
import { createApp } from "../../core/app.js";
import type { AppConfig } from "../../core/trmnl/types.js";
import { CloudflareKvStore } from "./kv-store.js";

export interface CloudflareEnv {
  PLUGIN_KV: KVNamespace;
  PLUGIN_NAME?: string;
  PLUGIN_DESCRIPTION?: string;
  TRMNL_BASE_URL?: string;
  TRMNL_CLIENT_ID?: string;
  TRMNL_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  ALLOW_DEV_PREVIEW?: string;
  DEV_ACCESS_TOKEN?: string;
  SHOW_DEBUG_INSPECTOR?: string;
}

function buildConfig(env: CloudflareEnv): AppConfig {
  return {
    pluginName: env.PLUGIN_NAME || "Asma ul Husna",
    pluginDescription: env.PLUGIN_DESCRIPTION || "The 99 Beautiful Names of Allah",
    trmnlBaseUrl: env.TRMNL_BASE_URL || "https://trmnl.com",
    clientId: env.TRMNL_CLIENT_ID || "",
    sessionSecret: env.SESSION_SECRET || "",
    allowDevPreview: env.ALLOW_DEV_PREVIEW === "true",
    devAccessToken: env.DEV_ACCESS_TOKEN,
    showDebugInspector: env.SHOW_DEBUG_INSPECTOR === "true",
  };
}

let renderer: Promise<NameRenderer> | undefined;

export default {
  async fetch(request: Request, env: CloudflareEnv, ctx: ExecutionContext): Promise<Response> {
    const path = new URL(request.url).pathname;
    if ((request.method === "GET" || request.method === "HEAD") && path.startsWith("/art/") && path.endsWith(".svg")) {
      const cache = (caches as CacheStorage & { default: Cache }).default;
      const waitUntil = (task: Promise<unknown>) => ctx.waitUntil(task);
      if (path.startsWith("/art/borders/")) return serveBorderArtwork(request, cache, waitUntil);
      return serveNameArtwork(
        request,
        () => renderer ??= createNameRenderer(hbWasm, amiriBold),
        cache,
        waitUntil,
      );
    }
    const store = new CloudflareKvStore(env.PLUGIN_KV);
    const app = createApp({
      config: buildConfig(env),
      store,
    });
    return app.fetch(request, env, ctx);
  },
};
