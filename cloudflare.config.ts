export default {
  worker: {
    name: "anomaly-radar",
    compatibilityDate: "2026-12-07",
    assets: {
      notFoundHandling: "single-page-application",
    },
    triggers: [
      {
        type: "fetch",
        pattern: "anomaly.minpeter.com/*",
      },
    ],
  },
};
