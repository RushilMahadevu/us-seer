import { defineConfig } from "@playwright/test";
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4145";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 2,
  timeout: 40000,
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROME_BIN },
    trace: "retain-on-failure",
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: "npm run start -- -H 127.0.0.1 -p 4145",
        url: baseURL + "/map",
        reuseExistingServer: !process.env.CI,
      },
});
