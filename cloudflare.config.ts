import { bindings, defineConfig, triggers } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "anomaly-radar",
    entrypoint,
    compatibilityDate: "2026-12-07",
    workersDev: false,
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
      logs: {
        enabled: true,
        headSamplingRate: 0.1,
        invocationLogs: true,
        persist: true,
      },
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: [
        "/",
        "/p/*",
        "/feed",
        "/team",
        "/media",
        "/stack",
        "/graph",
        "/api/*",
        "/og/*",
      ],
    },
    env: {
      ASSETS: bindings.assets(),
      LIVE_KV: bindings.kv({
        id: "68dd96d1c0d34766a7efd7a56008e963",
      }),
    },
    triggers: [
      triggers.fetch({
        pattern: "anomaly.minpeter.com/*",
      }),
      triggers.scheduled({
        schedule: "0 */6 * * *",
      }),
    ],
  },
});
