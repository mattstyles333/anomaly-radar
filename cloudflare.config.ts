import { bindings, defineConfig, triggers } from "cf/config";
import { SITE_HOST } from "./src/site.ts";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "anomaly-academy",
    domains: [SITE_HOST],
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
        "/signal",
        "/playbook",
        "/playbook/*",
        "/team/*",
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
      VERSION: bindings.text(process.env.GITHUB_SHA || "local"),
      LIVE_KV: bindings.kv({
        id: "6dfce9eff5e142938b898e66dd0ced91",
      }),
    },
    triggers: [
      triggers.scheduled({
        schedule: "0 */6 * * *",
      }),
    ],
  },
});
