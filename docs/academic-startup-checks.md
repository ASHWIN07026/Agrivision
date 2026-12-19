# AgriVision startup and safety checks

## Local setup

Use Python 3.12 and a Node.js version compatible with the installed Vite package. Run these commands in PowerShell from `D:\Agrivision-main`. Install dependencies only if the local environment needs them.

```powershell
if (!(Test-Path .venv\Scripts\python.exe)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-deploy.txt httpx
.\.venv\Scripts\python.exe scripts/download_leaf_validator.py
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In a second terminal

```powershell
Set-Location D:\Agrivision-main\frontend
npm ci
npm run dev
```

Open the Vite address printed in the terminal, normally http://127.0.0.1:5173. The proxy forwards API calls to port 8000. Open http://127.0.0.1:8000/api/ready to check model readiness and http://127.0.0.1:8000/docs for the API explorer. The validator downloader needs network access if the pinned artifact is absent. The model artifacts and metadata must remain in the project.

## Environment configuration

The backend reads process environment variables. It does not automatically load the root `.env` file. Set optional values privately in the backend process before starting it. Never put secrets in `VITE_` variables or display them during a presentation.

| Variable | Purpose and behavior |
|---|---|
| DATA_GOV_IN_API_KEY | Optional AGMARKNET access. Missing key returns 503. |
| GEOAPIFY_API_KEY | Optional mapped-shop search. Missing key returns 503. |
| OPENAI_API_KEY and OPENAI_MODEL | Both required for optional AI chat. Local guidance remains available without them. |
| MARKETPLACE_ADMIN_KEY | At least 32 characters for administrator publishing. Missing configuration disables writes. |
| MARKETPLACE_DB_PATH | Optional local SQLite marketplace path. Use a private persistent location when persistence matters. |
| AGRI_HISTORY_DB | Optional local SQLite history path. |
| AGRI_CROP_PROFILE_PATH | Optional local JSON profiles for calibrated ranges. Partial coverage is advisory. |
| AGRI_HEAT_C and AGRI_HEAVY_RAIN_MM | Optional app alert thresholds. Defaults are 38 °C and 50 mm. These are not official warnings. |
| ALLOWED_ORIGINS | Optional comma-separated CORS origins. Local Vite origins are the default. |
| DISEASE_CONFIDENCE_THRESHOLD | Optional classifier score threshold. Default 0.70. Keep the validated setting for demonstration. |

The sample environment file also contains older integration variables. Current local public workflows do not require Supabase, Gemini or Groq. `VITE_API_BASE_URL` is an optional frontend API origin override, and is normally unnecessary with the Vite proxy.

## Fallbacks and demonstration checks

| Module | Behavior when unavailable |
|---|---|
| Dashboard and yield | Model readiness is shown. Missing model or invalid inputs produce an unavailable or error state. |
| Disease | Invalid, unsupported or low-score images are rejected. A missing validator prevents classification. |
| Explanation and area | Explanation can be unavailable. Mask proposals require review. Invalid masks are rejected. |
| Plant guide | Local guidance and manual selectors work without AI or speech. |
| Soil | Without complete local profiles, nutrient scoring is limited. Invalid inputs are rejected. |
| Weather | Provider failure produces an unavailable response. Forecast precautions are app-defined. |
| Calendar | Invalid dates or unsupported crops are rejected. Dates are generic estimates. |
| Market | Missing key or provider failure produces an unavailable state. Empty results do not generate prices. |
| AI and voice | AI is unavailable without configuration. Speech requires browser support and permission. Use selectors when speech fails. |
| Shops and marketplace | Mapped search needs a key. External links remain available. Marketplace reads may be empty and unconfigured publishing is disabled. |

Browser messages and some detailed content may remain English. Device microphone and physical mobile testing still require a person using a supported device.

## Reproduce tests

From the project root, with the backend environment installed

```powershell
.\.venv\Scripts\python.exe scripts/download_validation_fixtures.py
$env:AGRIVISION_NEGATIVE_FIXTURES = Join-Path $env:TEMP 'agrivision-validation'
Set-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

In the frontend directory

```powershell
npm test
npm run build
```

The last complete review passed 65 backend and 14 frontend tests and the production build. Its security checks found no reported findings in Bandit, npm audit or the pinned deployment dependency audit. These checks have limited scope.

## Academic preparation verification

On 18 December 2026, the backend started from the project folder with both models available. The reviewed frontend copy started and its API proxy returned HTTP 200. With provider credentials removed from the test process, market price, market trends, mapped shops and AI chat returned HTTP 503. AI status returned HTTP 200, and the backend remained healthy. No live AI, market or mapped-shop verification was performed.

The existing recovery archive was preserved without modification. No deployment, Git push, UI redesign or model changes were performed during academic preparation.
