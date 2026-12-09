import assert from "node:assert/strict";
import { copyFile, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";

let fixtureDir;

before(async () => {
  fixtureDir = await mkdtemp(join(tmpdir(), "web-root-env-test-"));
  await writeFile(
    join(fixtureDir, ".env"),
    "WEB_TEST_ROOT_ONLY=root\nWEB_TEST_OVERRIDE=root\n",
  );
  await mkdir(join(fixtureDir, "apps", "web"), { recursive: true });
  await copyFile(
    new URL("../load-root-env.mjs", import.meta.url),
    join(fixtureDir, "apps", "web", "load-root-env.mjs"),
  );
  await mkdir(join(fixtureDir, "not-a-file"));
});

after(async () => {
  if (fixtureDir) await rm(fixtureDir, { recursive: true, force: true });
});

function runLoader(path, override) {
  const code = `
    import { loadRootEnv } from ${JSON.stringify(new URL("../load-root-env.mjs", import.meta.url).href)};
    loadRootEnv(process.argv[1]);
    console.log(JSON.stringify({
      rootOnly: process.env.WEB_TEST_ROOT_ONLY,
      override: process.env.WEB_TEST_OVERRIDE
    }));
  `;
  const env = { ...process.env };
  delete env.WEB_TEST_ROOT_ONLY;
  delete env.WEB_TEST_OVERRIDE;
  if (override !== undefined) env.WEB_TEST_OVERRIDE = override;
  return spawnSync(process.execPath, ["--input-type=module", "-e", code, path], {
    env,
    encoding: "utf8",
  });
}

test("loads root values without replacing existing environment values", () => {
  const result = runLoader(join(fixtureDir, ".env"), "local");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { rootOnly: "root", override: "local" });
});

test("keeps an existing empty value", () => {
  const result = runLoader(join(fixtureDir, ".env"), "");
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { rootOnly: "root", override: "" });
});

test("resolves the root relative to the web package, not the working directory", () => {
  const moduleUrl = pathToFileURL(join(fixtureDir, "apps", "web", "load-root-env.mjs"));
  const code = `
    import { loadRootEnv } from ${JSON.stringify(moduleUrl.href)};
    loadRootEnv();
    console.log(process.env.WEB_TEST_ROOT_ONLY);
  `;
  const env = { ...process.env };
  delete env.WEB_TEST_ROOT_ONLY;
  delete env.WEB_TEST_OVERRIDE;
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", code], {
    cwd: tmpdir(),
    env,
    encoding: "utf8",
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), "root");
});

test("allows an absent root env file", () => {
  const result = runLoader(join(fixtureDir, "missing.env"));
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), {});
});

test("reports other file errors", () => {
  const result = runLoader(join(fixtureDir, "not-a-file"));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /EISDIR|EPERM|EACCES|ERR_INVALID_ARG_TYPE/);
});
