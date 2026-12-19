# AgriVision post-deployment verification

Checked 18 December 2026, approximately 18:43 UTC (19 December in India).

Public service [AgriVision](https://agrivision-6o2f.onrender.com/). The health response reported revision `ddeb2f59b010ce85adc305cbf56532274c6d4033`. These observations apply to the time of the checks.

## Passed

| Check | Evidence |
| --- | --- |
| Homepage and static assets | HTTP 200 for HTML, JavaScript, CSS and favicon. Browser displayed dashboard and navigation. |
| Health and readiness | HTTP 200, ready true, disease and yield models available, leaf validator available, no model-load errors reported. |
| Yield options | HTTP 200 with supported countries and crops. Yield form rendered in browser. |
| Disease interface | Browser displayed upload controls and supported-crop notice. |
| Marketplace interface | Browser displayed shop search and external retailer links. Marketplace options returned HTTP 200. |
| Mapped shop lookup | Coordinates near Coimbatore returned HTTP 200, not_found, zero records, with Geoapify / OpenStreetMap attribution. This does not establish shop coverage or stock. |

## Failed or unavailable

| Check | Evidence |
| --- | --- |
| Weather forecast | GET /api/weather/forecast for Coimbatore returned 404. |
| Crop calendar | GET /api/crop-calendar for Rice returned 404. |
| Soil recommendations | /api/soil/recommend absent from public OpenAPI; GET returned 404. |
| History | GET /api/dashboard/summary returned 404. |
| Market comparisons | GET /api/market/trends returned 404. |
| Live government prices | GET /api/market/price for Rice, Tamil Nadu returned 503 with market_api_not_configured. |
| Optional AI assistant | GET /api/assistant/status returned 404. |

## Not tested

Actual disease and yield inference were not submitted. The local implementations save successful predictions to history, so sending sample POST requests could change hosted data. Readiness and options do not prove prediction success. No live prediction value or accuracy is asserted.

Marketplace listing persistence, checkout, external retailer transactions, voice hardware and full browser console/network diagnostics were not tested. The marketplace explicitly reports no checkout. No provider secrets were inspected or supplied.

## Comparison with local verification

The [local report](current-end-to-end-verification.md) records 67/67 backend and 18/18 frontend tests, a production build, sample inference, soil, calendar, history and a live weather forecast. Those suites were not rerun against the deployed service. The public OpenAPI route list lacks several routes present locally, and the browser dashboard showed only the three primary tool sections. This establishes a capability difference between the inspected local source and the live service. The exact relationship between the deployed revision and the local files was not established.

## Scope

Only public GET requests and browser navigation were performed. No source, model, configuration, dependency or UI changes were made. No deployment or Git push was performed. No API keys were exposed.
