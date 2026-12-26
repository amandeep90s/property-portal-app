import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [app, ...files] = process.argv.slice(2);
if (!["api", "web", "worker"].includes(app) || files.length === 0) {
  console.error("Expected an app name and at least one staged file.");
  process.exit(1);
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const appDirectory = resolve(root, "apps", app);
const requireFromApp = createRequire(resolve(appDirectory, "package.json"));
const oxlintDirectory = dirname(requireFromApp.resolve("oxlint/package.json"));
const result = spawnSync(process.execPath, [resolve(oxlintDirectory, "bin/oxlint"), "--fix", ...files], {
  cwd: appDirectory,
  stdio: "inherit",
});

if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
