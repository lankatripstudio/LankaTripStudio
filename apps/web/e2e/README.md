# Destinations browser regression checks

These checks use the real website, Plan Builder, API proxy and Save client, with an isolated API bound to `127.0.0.1:5159`. No database, real traveller records or partner service is used. Test catalog records are confined to `fixture-api.ts`.

From the repository root, start the fixture in a terminal:

```powershell
node apps/api-node/node_modules/tsx/dist/cli.mjs --tsconfig apps/web/tsconfig.json apps/web/e2e/fixture-api.ts
```

Start the website in a second terminal (production verification uses `build`, then `start`; use `dev` for iteration):

```powershell
$env:API_INTERNAL_URL = 'http://127.0.0.1:5159'
# Only needed when node_modules junctions point outside this checkout:
$env:TURBOPACK_ROOT = 'C:/company/triplanka'
npm.cmd --prefix apps/web run build
npm.cmd --prefix apps/web run start -- --hostname 127.0.0.1 --port 3000
```

The browser runner requires Playwright and installed Chrome. You can use an existing Playwright installation, or provision it outside the application dependencies:

```powershell
npm.cmd install --prefix "$env:TEMP/lts-browser-tools" --no-save --package-lock=false playwright
$env:PLAYWRIGHT_MODULE = "$env:TEMP/lts-browser-tools/node_modules/playwright/index.mjs"
node apps/web/e2e/destinations.mjs
```

`E2E_BASE_URL`, `E2E_API_URL` and `BROWSER_CHANNEL` optionally override the default website, fixture URL and Chrome channel. Screenshots go to the system temporary directory. Errors and failed requests are inspected; the main scenario explicitly verifies two injected draft-save HTTP 503s and their successful retries.

Additional scenarios: `empty`, `partial`, `cars-error`, `standalone`. Restart the website process before **each** scenario so its existing catalog cache starts empty; do not wait for cache expiration or disable production caching. Keep the fixture running:

```powershell
$env:E2E_SCENARIO = 'partial'
node apps/web/e2e/destinations.mjs
Remove-Item Env:E2E_SCENARIO
```

All waits observe elements, state, requests or responses. There are no fixed delays. To run the complete existing unit suite plus the new ordering tests:

```powershell
node apps/api-node/node_modules/tsx/dist/cli.mjs --tsconfig apps/web/tsconfig.json --test apps/web/src/lib/destinationOrder.test.ts apps/web/src/lib/tripDates.test.ts apps/web/src/lib/modelCPlanning.test.ts apps/web/src/lib/expertEngine.test.ts apps/api-node/src/utils/routeFeasibility.test.ts apps/api-node/src/services/departureDay.test.ts apps/api-node/src/services/arrivalDay.test.ts
```

Live database persistence, authenticated server authorization and final partner booking redirects require a separately configured backend and are outside this fixture's verification boundary.
