# Phase 2 quality report — current verification

The earlier report is retained below for history. Current results supersede its pending validator and security findings.

- Backend: 57 tests passed, zero skipped, using the updated deployment dependencies.
- Frontend: 4 Node tests and 5 UI tests passed. Vite production build passed.
- Uvicorn readiness, health, dashboard history and crop calendar returned HTTP 200. The server was stopped.
- Real pinned validator, LiteRT disease classifier and yield artifact exercised. Negative photographs were checked with the real validator. Explanation tests use genuine classifier interventions with screening stubbed, while the separate prediction tests exercise real screening.
- Known mask geometry verifies arithmetic. Field accuracy and thresholds require expert review.
- Soil ranking covers six illustrative profiles. Local nutrient and temperature scoring requires complete operator-supplied calibration.
- Market and weather error handling tested with fixtures. No live market key was available.
- Bandit reported zero unreviewed findings after reviewing the three fixed-host URL calls. npm audit reported zero after toolchain updates. pip-audit reported no known vulnerabilities in the installed isolated environment after updating Pillow and pip.
- This is an automated and source-level review. Independent professional security certification remains outstanding.

See phase2-issue-tracker.md and phase2-final-completion-report.md for scope and remaining requirements.

## Previous report

# Phase 2 functional quality report

## Scope and outcome

Functional verification and targeted fixes were completed in the existing project. Security auditing and certificate remediation were not performed. No deployment or push was made. The full disease pipeline remains unverified because the leaf validator artifact is missing in this checkout.

## Issues discovered and fixed

- Local nutrient ranges previously affected rankings even when only some crops had ranges. Rankings now score a local dimension only when all six crops have a range and the input is present. The API reports per-crop coverage and scored dimensions. Partial ranges remain advisory.
- History writes previously failed silently. Successful prediction responses now include history_saved, and the UI warns when saving fails. Prediction results remain available when history storage fails.
- Added tests for known mask geometry, real classifier interventions, persistence reopening and failure, full and partial profile coverage, and existing classifier predictions with screening stubbed.

## Disease area

The manually counted synthetic fixture has 16 leaf pixels and 4 affected pixels, giving 25% affected and 75% remaining. The API returned those values. This verifies the arithmetic for that fixture. It does not establish field accuracy. Color proposals can include shadows, soil and natural discoloration. No expert-annotated field masks were supplied, so segmentation accuracy and disease severity thresholds remain unvalidated.

## Model explanation

The test wraps the actual LiteRT classifier and observes one original inference plus 16 altered-image inferences. It confirms the altered inputs differ and at least one reduces the selected class score. The returned image is derived from those score changes. Screening was stubbed in this test. Occlusion sensitivity depends on the masking method and does not identify disease boundaries or establish causal disease evidence.

## Soil profiles

No locally calibrated nutrient or temperature profiles are included in the supplied data. Rice, wheat, maize, potato, tomato and onion therefore all require local calibration data for these dimensions. Existing pH, soil and rainfall ranges are illustrative. An operator-supplied source citation is recorded in the response, but the application cannot verify its scientific validity. The optional profile must cover all compared crops before a dimension affects ranking.

## Market data

The environment had no DATA_GOV_IN_API_KEY. A real local HTTP request to the trend endpoint returned 503 with market_api_not_configured and no invented comparisons. Fixture tests covered published records and provider failure responses. Live AGMARKNET retrieval remains untested.

## Database

SQLite history uses a history table with id, kind, result JSON text and created_at. A second connection successfully read a saved result. An unavailable path produced an unavailable history response and a failed write result. History is shared across the instance and is ephemeral on a Render free instance. No migration was needed for the existing schema.

## Tests and startup

- Intelligence tests: 13 passed.
- Market service tests: 8 passed.
- Selected marketplace functional tests: 6 passed.
- Selected shop provider functional tests: 4 passed.
- Existing yield and missing-market-key tests: 2 passed.
- Existing readiness and disease-screening tests: 3 test methods failed. Readiness returned 503 and disease requests reported leaf_validator_unavailable. The supported-crop subtests also failed. These failures remain open.
- Frontend Node tests: 4 passed. UI tests: 5 passed. Vite production build passed.
- Uvicorn started locally. HTTP checks for health, history, calendar and soil returned 200. The server was stopped afterward.
- Existing UI tests covered navigation. Stylesheets were unchanged in this phase. No pixel-by-pixel comparison or complete manual browser walkthrough was performed.

## Security findings

No security assessment was performed. Input and upload security, API security, CORS, SQL injection prevention, secret handling, error exposure, dependency vulnerabilities and certificate remediation remain unassessed. A qualified reviewer should complete these separately. The complete backend test suite was not run because it includes tests outside this functional review.

## Manual actions

1. Have the environment administrator resolve the certificate verification problem through your approved process and provide the expected leaf validator artifact. Do not disable certificate verification.
2. From the backend directory, run python -m unittest discover -s tests after the validator is available. Confirm /api/ready returns 200.
3. For field accuracy, obtain expert-reviewed leaf and affected masks with independent reference labels. Compare proposed masks against those labels across lighting conditions and crops.
4. Set DATA_GOV_IN_API_KEY in the backend process environment to an authorized data.gov.in key. Restart the backend and query /api/market/trends?crop=Tomato.
5. Obtain locally calibrated crop nutrient ranges and soil test method documentation. Supply the JSON file through AGRI_CROP_PROFILE_PATH as described in README.md.
6. From frontend, run npm ci, npm test and npm run build. Start the backend with python -m uvicorn app.main:app --port 8000 from backend and npm run dev from frontend for a manual browser walkthrough.
7. Arrange an independent security review before any deployment.

## Final functional verification

### Additional fixes

- Market trend dates are now normalized before counting distinct observations. Equivalent dates in different formats no longer imply a trend.
- Added five test methods covering nine area percentages, empty and mismatched masks, segmentation failure, all six crop profiles, invalid soil values and equivalent market dates.

### Results

- Intelligence tests: 13 passed.
- Additional phase-two cases: 5 passed.
- Market service tests: 8 passed.
- Selected marketplace tests: 6 passed.
- Selected shop-provider tests: 4 passed.
- Existing yield and missing-market-key tests: 2 passed.
- Existing readiness and disease-screening tests: 3 methods failed because the validator remains unavailable. Disease classifier tests with screening stubbed passed for tomato, potato and pepper.
- Frontend tests: 4 Node tests and 5 UI tests passed. Production build passed.
- Uvicorn startup succeeded. Health and history returned HTTP 200. The local server was stopped.

### Commands

Run from the backend directory using the project environment's Python interpreter

```powershell
python -m unittest discover -s tests -p test_intelligence.py -v
python -m unittest discover -s tests -p test_phase2_cases.py -v
python -m unittest discover -s tests -p test_market_service.py -v
python -m uvicorn app.main:app --host 127.0.0.1 --port 8765
```

Selected existing test methods were run with tests on the Python import path. The selected marketplace methods covered empty results, publishing and persistence, offers and expiry, nearby shops, and pagination. Shop tests covered mapped records, geocoding, empty results and provider failures. The complete backend suite was not run.

From the frontend directory

```powershell
npm test
npm run build
```

### Calibration references

All six crops still need locally calibrated nutrient data. FAO describes the importance of local soil and crop-response information for fertilizer recommendations. These references support the need for calibration and do not validate the application's numeric ranges.

- [FAO soil and plant testing](https://www.fao.org/4/ar118e/ar118e.pdf)
- [FAO fertilizer guidance](https://www.fao.org/fileadmin/user_upload/bodies/COAG_Sessions/COAG_26/MX544_12/MX544_COAG_2018_12_en.pdf)
- [FAO EcoCrop](https://ecocrop.apps.fao.org/ecocrop/srv/en/home)

### Outstanding work

Certificate remediation and security auditing were not performed. No security conclusions or dependency vulnerability assessment are available. Have an appropriate administrator or qualified reviewer handle those tasks. The validator still blocks end-to-end disease screening. Expert-reviewed field masks, local crop calibration and a market API credential remain external requirements. No deployment or GitHub push occurred.
