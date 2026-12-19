# Phase 2 issue tracker

| Issue | Root Cause | Files Modified | Fix Applied | Test Result | Status |
|---|---|---|---|---|---|
| Validator readiness and leaf predictions returned 503 | Pinned ONNX artifact absent; local Python HTTPS could not verify issuer | models/validation/vision_model_quantized.onnx | Retrieved with approved network access and verified pinned SHA-256; retained TLS verification | Readiness and real tomato, potato, pepper inference pass | COMPLETED AND VERIFIED |
| Negative-photo test skipped | Fixture downloader used Unix-only /tmp path and fixtures were absent | scripts/download_validation_fixtures.py | Use system temporary directory; downloaded checksum-pinned photos | Real person, cat, bus rejection passes | COMPLETED AND VERIFIED |
| Extreme aspect ratio could allocate excessive memory | Resize preceded center crop | backend/app/services/image_validation.py | Crop square before resizing | Bounded preprocessing regression passes | COMPLETED AND VERIFIED |
| Market results could include unrelated records | Provider filtering was trusted | backend/app/services/market_service.py | Verify returned commodity, location and date filters | Filter regression and market suite pass | COMPLETED AND VERIFIED |
| Weather URL helper accepted arbitrary schemes | Helper had no host restriction | backend/app/services/agricultural_intelligence.py | Restrict to known HTTPS hosts | Host rejection regression passes | COMPLETED AND VERIFIED |
| Frontend tooling advisories | Older Vite and Vitest dependencies | frontend/package.json, frontend/package-lock.json | Updated development toolchain | 9 frontend tests and build pass, npm audit reports zero | COMPLETED AND VERIFIED |
| Pillow advisories | Pinned 12.3.0 | backend/requirements.txt, backend/requirements-deploy.txt | Updated to 13.0.0 | 57 backend tests pass, installed dependency audit clean | COMPLETED AND VERIFIED |
| Source URL audit findings | Bandit flagged three urllib calls | agricultural_intelligence.py, market_service.py, shop_provider.py | Restricted weather host; reviewed fixed HTTPS provider URLs and annotated B310 | Bandit reports zero unreviewed findings | COMPLETED AND VERIFIED |
| Local nutrient calibration | No expert-reviewed local profiles supplied | None | Preserve transparent fallback; score local dimensions only with full crop coverage | Six profiles and invalid inputs tested | IMPLEMENTED BUT EXTERNAL VALIDATION REQUIRED |
| Field severity accuracy | No expert-reviewed field masks supplied | None | Verify mask arithmetic and retain review warnings | Known geometry and invalid masks pass | IMPLEMENTED BUT EXTERNAL VALIDATION REQUIRED |
| Live AGMARKNET | No DATA_GOV_IN_API_KEY available | None | Explicit unavailable response and fixture-based tests | Credential-independent tests pass | BLOCKED BY USER CREDENTIALS |
| Live mapped shops | No GEOAPIFY_API_KEY available | None | Retain explicit unavailable response | Provider fixture tests pass | BLOCKED BY USER CREDENTIALS |

The isolated test environment also required a pip installer upgrade after its dependency audit. This does not change application dependencies. The previous frontend test attempt failed because sandbox access prevented esbuild from reading its configuration. Running the local test and build with approved access resolved it.

## Final-year demonstration review — 18 December 2026

| Issue | Action and evidence | Status |
|---|---|---|
| Legacy English care and navigation | Tamil protocols, localized controls and navigation; translation coverage and browser checks passed | Improved; other detailed translations and native review remain open |
| Missing source freshness | Weather and market retrieval times, soil reference scope and generated time displayed | Verified by tests |
| Long-lived geocoding cache | Six-hour cache buckets and provider response validation | Verified by tests |
| Regional advice | Added national and Tamil Nadu references with review dates | Reference links only; district calibration remains open |
| Disease confidence | Explained model scores and field limitations | Verified in UI; field validation remains open |
| Voice and mobile | Simulated speech tests and responsive sizing improvements | Device and microphone testing remain open |
| Final verification | 65 backend and 14 frontend tests passed, build passed, security scans clean within their scope | Local demonstration ready |

See [final-year demonstration review](final-year-demo-review.md) for evidence, limitations and the demonstration checklist.
