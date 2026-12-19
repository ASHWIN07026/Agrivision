# Semester 8 verification

## Feature status

| Feature | Status | Evidence and limitations |
| --- | --- | --- |
| Existing disease classifier | IMPLEMENTED BUT NOT FULLY TESTED | Real LiteRT inference returned the expected tomato label with screening mocked. Full screening requires the missing validator artifact. |
| Disease area analysis | PARTIALLY IMPLEMENTED | Color proposals and mask area calculation pass fixture tests. Manual correction is required. No field-validated disease segmentation model is available. |
| Yield prediction | COMPLETED AND TESTED | Existing saved pipeline returned a positive prediction for India and potatoes. Invalid inputs were checked. Estimates use historical training data. |
| Soil recommendations | PARTIALLY IMPLEMENTED | Rule-based ranking and SQLite persistence pass tests. Nutrient and temperature scoring requires optional locally calibrated profiles. |
| Market trends and selling | IMPLEMENTED BUT NOT FULLY TESTED | Fixture tests cover price comparison and trend calculation. Live AGMARKNET requires a key. Demand is not estimated without volume data. |
| Weather and alerts | COMPLETED AND TESTED | Fixture tests passed and a live Open-Meteo forecast for Pune returned HTTP 200. Alerts are indicative. |
| Dashboard history | COMPLETED AND TESTED | SQLite write and read tested using a temporary database. History is shared and storage may be ephemeral. |
| Crop calendar | PARTIALLY IMPLEMENTED | Date calculation tested. Generic durations and stage offsets need local calibration. |
| Model explanation | IMPLEMENTED BUT NOT FULLY TESTED | Real classifier occlusion produced a heatmap with screening mocked. Grad-CAM is unavailable in the deployed LiteRT runtime. |
| Marketplace and shops | COMPLETED AND TESTED | Existing fixture-based marketplace and shop tests passed. Live provider access was not verified. |
| Existing navigation and language selection | IMPLEMENTED BUT NOT FULLY TESTED | Existing UI tests passed. New intelligence cards currently use English labels. |
| Render deployment | BLOCKED — USER ACTION REQUIRED | Configuration inspected. No deployment was requested or performed. |

## Test results

- Backend intelligence tests: 8 passed.
- Existing market service tests: 8 passed.
- Existing marketplace tests: 9 passed.
- Existing shop provider tests: 8 passed.
- Existing yield and missing market-key tests: 2 passed.
- Frontend Node tests: 4 passed. UI tests: 5 passed. Production build passed.
- Full disease screening regression was not completed. The validator download failed certificate verification in this environment. The classifier and explanation tests used a mocked screening decision.
- The live Render URL could not be opened by the browsing tool. No deployed revision was verified.

## Corrections and decisions

- Exposed the previously unmounted market card in the active dashboard.
- Added local history for successful disease, yield and soil results.
- Guarded language storage access when browser storage is unavailable.
- Corrected the frontend test command to use a portable Vitest filter.
- Added source-labelled weather and market results, with explicit unavailable states.
- Retained model artifacts and existing styling. No changes were pushed or deployed.
