const score = ["error", { minScore: 0.9 }];

module.exports = {
  ci: {
    collect: {
      startServerCommand: "node scripts/lighthouse-server.mjs",
      startServerReadyPattern: "Lighthouse server ready",
      url: [
        "http://127.0.0.1:9123/third_place/",
        "http://127.0.0.1:9123/third_place/?visit=returning",
        "http://127.0.0.1:9123/third_place/city/jp/tokyo/",
      ],
      numberOfRuns: 1,
      puppeteerScript: "scripts/lighthouse-visit.cjs",
      puppeteerLaunchOptions: {
        args: [
          "--no-sandbox",
          "--disable-dev-shm-usage",
          "--enable-unsafe-swiftshader",
          "--use-angle=swiftshader",
        ],
      },
      settings: {
        formFactor: "mobile",
        screenEmulation: {
          mobile: true,
          width: 360,
          height: 640,
          deviceScaleFactor: 2,
          disabled: false,
        },
        throttlingMethod: "simulate",
        disableStorageReset: true,
        onlyCategories: ["performance", "accessibility", "best-practices", "seo"],
      },
    },
    assert: {
      assertions: {
        "categories:performance": score,
        "categories:accessibility": score,
        "categories:best-practices": score,
        "categories:seo": score,
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "/tmp/third-place-lighthouse",
    },
  },
};
