import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const webRoot = path.join(root, "apps", "web");
const envFile = path.join(root, ".env.playwright");
const requireFromWeb = createRequire(path.join(webRoot, "package.json"));
const nextCli = requireFromWeb.resolve("next/dist/bin/next");

if (!existsSync(envFile)) {
  throw new Error("Copy .env.playwright.example to .env.playwright and fill in the test-only values first.");
}
process.loadEnvFile(envFile);

const webUrl = "http://127.0.0.1:3002";
const apiPort = process.env.PLAYWRIGHT_TEST_API_PORT || "3101";
const apiUrl = `http://127.0.0.1:${apiPort}`;
const children = [];
let stopping = false;

function start(command, args, options) {
  const child = spawn(command, args, { stdio: "inherit", ...options });
  children.push(child);
  return child;
}

async function stopChildren() {
  if (stopping) return;
  stopping = true;
  const active = children.filter((child) => child.exitCode === null && child.signalCode === null);
  for (const child of active) child.kill("SIGTERM");
  await Promise.all(
    active.map(async (child) => {
      await Promise.race([
        new Promise((resolve) => child.once("exit", resolve)),
        new Promise((resolve) => setTimeout(resolve, 3_000)),
      ]);
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    }),
  );
}

process.on("SIGINT", () => {
  process.exitCode = 130;
  void stopChildren();
});
process.on("SIGTERM", () => {
  process.exitCode = 143;
  void stopChildren();
});

async function waitFor(url, child, label) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`${label} exited before becoming ready (code ${child.exitCode ?? child.signalCode}).`);
    }
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The local server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${label} did not become ready at ${url}.`);
}

try {
  const api = start(process.execPath, ["--env-file=.env.playwright", "apps/api/test/playwright-api.mjs"], {
    cwd: root,
    env: { ...process.env, NODE_ENV: "test" },
  });
  const web = start(process.execPath, [nextCli, "dev", "--hostname", "127.0.0.1", "--port", "3002"], {
    cwd: webRoot,
    env: {
      ...process.env,
      API_BASE_URL: apiUrl,
      NEXT_DIST_DIR: ".next-playwright",
      PLAYWRIGHT_OTP_INBOX_URL: `${apiUrl}/__playwright/otp`,
      PLAYWRIGHT_BASE_URL: webUrl,
    },
  });

  await Promise.all([
    waitFor(new URL("/api/v1/health/live", apiUrl), api, "Playwright API"),
    waitFor(`${webUrl}/login`, web, "Playwright web app"),
  ]);

  const playwrightCli = requireFromWeb.resolve("@playwright/test/cli");
  const result = await new Promise((resolve, reject) => {
    const runner = start(process.execPath, [playwrightCli, "test", "--project=protected", "--workers=1"], {
      cwd: webRoot,
      env: {
        ...process.env,
        PLAYWRIGHT_OTP_INBOX_URL: `${apiUrl}/__playwright/otp`,
        PLAYWRIGHT_BASE_URL: webUrl,
      },
    });
    runner.once("error", reject);
    runner.once("exit", (code, signal) => {
      if (signal) reject(new Error(`Playwright stopped by ${signal}.`));
      else resolve(code ?? 1);
    });
  });
  process.exitCode = result;
} finally {
  await stopChildren();
}
