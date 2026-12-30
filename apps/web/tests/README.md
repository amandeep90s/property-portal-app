# Playwright tests

The public suites use an already-running web app and API with the normal
database and catalog configuration. No login, specific inventory, test
credentials, contact submissions, or other data mutations are required.
Catalog and discovery API failures will cause dependent tests to fail.

On the testing machine, start the app and its required services using the
project's existing setup. The tests default to `http://localhost:3000`; set
`PLAYWRIGHT_BASE_URL` to the web origin if it differs. Run from the project root:

```powershell
pnpm test:web
```

The existing Playwright configuration selects Chromium. Browser binaries must
already be available on the testing machine. The generated `example.spec.ts`
is excluded by the Playwright configuration because it tests an external site.

## Protected workspaces

The separate protected suite signs in as the seeded demo customer, owner and
provider. The test API captures sign-in emails in memory; the real password,
single-use code, session and authorization checks still run. It does not send
email. The suite reads data but sign-in creates sessions and audit records.
Admin workspace tests are not included yet.

Use only a disposable local database with synthetic demo data. The test API
refuses non-loopback databases and database names not ending in `_playwright`
or `_e2e`. It binds to loopback, accepts only `@example.test` email recipients,
and requires a separate secret to read the in-memory inbox. Never use this
test server with production data, production secrets or a public interface.

On the testing machine, use Node 24 or newer and the existing dependencies.
Copy the root `.env.playwright.example` to `.env.playwright` and fill in the
empty values. The copy is Git-ignored; never commit it. The seed and tests use
the same demo password and the web and API use the same proxy secret from this
file. Variables already set in a terminal take precedence over the file, so
check for conflicting values before running these commands.

Create an empty disposable PostgreSQL database with PostGIS available first.
From the project root, run the setup script to validate the test URL, apply
migrations, and seed master and demo data:

```sh
node --run db:setup:playwright
```

The script uses `PLAYWRIGHT_TEST_DATABASE_URL` for the database commands,
even if `DATABASE_URL` is already set. It rejects non-loopback URLs, names
without the required suffix, and connection overrides. Existing terminal
values for `PLAYWRIGHT_TEST_DATABASE_URL` and `DEMO_ACCOUNT_PASSWORD` still
take precedence over `.env.playwright`; check them before running.

Build the API and its workspace dependencies:

```sh
pnpm --filter api... build
```

Run the protected suite from the project root:

```sh
pnpm test:web:protected
```

The command starts the loopback test API and a dedicated web dev server using
`.env.playwright`, then stops both when the suite ends. The protected web app
uses its own ignored `.next-playwright` output directory and port 3002, so it
can run while the regular development server stays open on port 3000.

`pnpm test:web` continues to run the public suite only. The protected suite is
single-worker and disables traces, screenshots and video to reduce credential
exposure. Authentication rate limits still apply; wait before rerunning if they
are reached. Browser state, test reports and process environments may still
contain sensitive test information and should not be shared.
