# Public Playwright tests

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
