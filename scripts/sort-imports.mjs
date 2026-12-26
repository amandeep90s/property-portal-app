import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

for (const app of ["api", "web", "worker"]) {
  const appDirectory = resolve(root, "apps", app);
  const requireFromApp = createRequire(resolve(appDirectory, "package.json"));
  const oxlintDirectory = dirname(requireFromApp.resolve("oxlint/package.json"));

  console.log(`Sorting imports in ${app}`);
  const result = spawnSync(
    process.execPath,
    [resolve(oxlintDirectory, "bin/oxlint"), "--fix", "-A", "all", "-D", "simple-import-sort/imports", "."],
    { cwd: appDirectory, stdio: "inherit" },
  );

  if (result.error) console.error(result.error.message);
  if (result.status !== 0) process.exit(result.status ?? 1);
}
