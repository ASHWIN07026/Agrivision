# AgriVision Phase 2 final verification

## Outcome

**COMPLETED AND VERIFIED** for the locally testable software gate described below. External scientific and provider validation remains open. No Phase 3 work, deployment or Git push was performed.

## Initial errors and corrections

The validator artifact was absent and downloading it produced `SSL: CERTIFICATE_VERIFY_FAILED: unable to get local issuer certificate`. Readiness returned 503 and disease requests returned `leaf_validator_unavailable`. Approved network access retrieved the pinned artifact with normal TLS verification and SHA-256 verification. No trust checks were disabled.

The negative-photo fixture downloader failed on Windows with `FileNotFoundError: [WinError 3]` for `/tmp/agrivision-validation`. It now uses the system temporary directory. Downloaded fixture hashes were verified.

Preprocessing resized before cropping, risking excessive allocation for narrow images. It now crops before resizing. Market results now verify provider filters locally. Weather requests restrict destination hosts to the two expected HTTPS services.

The frontend advisory scan reported six affected packages including critical Vite and Vitest advisories. The updated toolchain passed tests and build and npm audit reported zero vulnerabilities. Pillow 12.3.0 had 42 advisory entries in the pinned dependency scan. Pillow 13.0.0 passed the full suite. The isolated environment's pip installer also required an update before the installed-tree audit passed.

## Files modified

- models/validation/vision_model_quantized.onnx
- scripts/download_validation_fixtures.py
- backend/app/services/image_validation.py
- backend/app/services/market_service.py
- backend/app/services/agricultural_intelligence.py
- backend/app/services/shop_provider.py
- backend/tests/test_security_regressions.py
- backend/requirements.txt and backend/requirements-deploy.txt
- frontend/package.json and frontend/package-lock.json
- .dockerignore
- docs/phase2-issue-tracker.md, docs/phase2-quality-report.md and this report

## Tests and evidence

From backend, set AGRIVISION_NEGATIVE_FIXTURES to the directory printed by scripts/download_validation_fixtures.py, then run `python -m unittest discover -s tests -v`. The deployment dependency environment passed 57 tests with zero skips. Tests covered real screened predictions for tomato, potato and pepper, real negative photographs, invalid uploads, classifier explanations, mask geometry and invalid masks, soil profiles, yield, market fixtures, weather fixtures, calendar, history, marketplace and shop provider behavior.

From frontend, `npm test` passed four Node and five UI tests. `npm run build` passed. Existing UI styling and navigation were retained. Automated UI coverage does not establish every translation or viewport visually.

Uvicorn started and /api/ready, /api/health, /api/dashboard/summary and /api/crop-calendar returned 200. SQLite persistence and unavailable-storage behavior passed tests.

## Security findings

Reviewed upload limits and image formats, input validation, parameterized SQLite queries, CORS settings, admin publishing authorization, environment-based secrets, provider error handling and HTTPS endpoints. Bandit on backend/app reported three B310 URL warnings before review. Weather now validates its HTTPS host, and market and shop requests use fixed HTTPS hosts. These reviewed calls carry scoped annotations. The final scan reported zero unreviewed findings. npm audit and pip-audit on the installed isolated environment reported no known vulnerabilities at test time. This does not constitute an independent professional security audit. Shared history and ephemeral storage remain deployment considerations.

## Software completion gate

One point per verified local requirement, with a maximum of 12. The percentage measures this defined software gate only.

| Requirement | Result |
|---|---|
| Full backend suite | Pass |
| Full frontend suite | Pass |
| Production frontend build | Pass |
| Backend startup | Pass |
| SQLite persistence | Pass |
| Real disease screening and classification | Pass |
| Severity arithmetic and invalid masks | Pass |
| Genuine classifier explanation output | Pass |
| Soil ranking and validation | Pass |
| Market comparison and failure handling | Pass |
| Weather and calendar handling | Pass |
| Security checks and documented findings | Pass |

Final local software completion is 12/12, or 100%. This score excludes external validation and does not measure scientific accuracy.

## Remaining external requirements and manual steps

- **IMPLEMENTED BUT EXTERNAL VALIDATION REQUIRED** — Obtain expert-reviewed field masks and independent labels across crops and lighting conditions. Compare proposed masks and thresholds with those references before making field-accuracy claims.
- **IMPLEMENTED BUT EXTERNAL VALIDATION REQUIRED** — Obtain local crop-response ranges with documented soil test methods. Supply a complete profile via AGRI_CROP_PROFILE_PATH as described in README.md. Until then, NPK and temperature are not used for ranking.
- **BLOCKED BY USER CREDENTIALS** — Obtain an authorized data.gov.in key. Set DATA_GOV_IN_API_KEY in the backend process environment, restart, then request /api/market/trends?crop=Tomato. Check observation dates, units and source records. Never commit the key.
- **BLOCKED BY USER CREDENTIALS** — Set GEOAPIFY_API_KEY in the backend environment for live mapped shop search. Verify provider coverage and key restrictions.
- Arrange an independent professional security review before deployment. No security certification or live market validation is claimed.
- To repeat frontend checks run `npm ci`, `npm test` and `npm run build` in frontend. To start the backend run `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000` in backend. For a manual UI walkthrough run `npm run dev` in frontend.

## Market credential setup on Windows

In the PowerShell session used to launch the backend, run the following and restart the server in that same session. The prompt accepts the authorized key. Avoid sharing terminal recordings containing credentials.

```powershell
$env:DATA_GOV_IN_API_KEY = Read-Host "Enter data.gov.in API key"
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

From a second terminal, request `http://127.0.0.1:8000/api/market/trends?crop=Tomato`. On a hosted service use its server-side secret settings and restart the process.
