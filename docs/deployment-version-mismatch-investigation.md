# Deployment version mismatch investigation

## Conclusion

The deployed revision lacks the agricultural intelligence and assistant implementations and the dashboard history and market-trends routes found in the local source. The live OpenAPI route list agrees with the source at the reported revision. This confirms a deployed-source versus local-source mismatch.

The local folder is not a Git repository, so its branch, HEAD and ancestry cannot be established. An incorrect local branch or the history of the uncommitted files cannot be proven.

## Revision evidence

- Local folder: `D:\Agrivision-main`. Read-only Git commands returned “not a git repository”; no root `.git` directory or file was present.
- Render `/api/health` reported `ddeb2f59b010ce85adc305cbf56532274c6d4033`.
- The public GitHub repository `ASHWIN07026/Agrivision` contains that exact commit. Its public `main` branch currently points to the same SHA. The public branch listing showed only `main`.
- Local HEAD versus Render: not comparable because local Git metadata is absent. Local source bytes differ from the deployed commit’s `backend/app/main.py`.
- The public commit’s `backend/app/services/agricultural_intelligence.py` and `backend/app/api/plant_assistant.py` returned 404 from the GitHub contents API. The files exist locally.

## Route comparison

The public `/openapi.json` exposed 14 operations. Static inspection reconstructed 24 operations from the local entry point and its registered routers. This local list was derived from decorators and prefixes without importing the application or starting models. No deployed-only operations were found.

| Local operation | Local implementation |
| --- | --- |
| GET /api/weather/forecast | backend/app/services/agricultural_intelligence.py |
| POST /api/soil/recommend | backend/app/services/agricultural_intelligence.py |
| GET /api/crop-calendar | backend/app/services/agricultural_intelligence.py |
| GET /api/dashboard/summary | backend/app/main.py |
| GET /api/market/trends | backend/app/main.py |
| GET /api/assistant/status | backend/app/api/plant_assistant.py |
| POST /api/assistant/chat | backend/app/api/plant_assistant.py |
| POST /api/disease/explain | backend/app/api/explanation.py |
| POST /api/disease/segment | backend/app/api/segmentation.py |
| POST /api/disease/severity | backend/app/api/severity.py |

The deployed API includes health, readiness, yield options and prediction, disease prediction, market price, marketplace and mapped-shop routes.

## Router and deployment configuration

Local `backend/app/main.py` imports and registers the intelligence, assistant, severity, explanation and segmentation routers with `include_router()`. Dashboard summary and market trends are registered directly on the app. The intelligence router has prefix `/api`; the assistant router has prefix `/api/assistant`.

At the deployed commit, the main file has no intelligence or assistant imports and no dashboard summary or market-trends decorators. The corresponding intelligence and assistant files are absent. This is a source-version difference, not a missing registration in the inspected local entry point.

The local Dockerfile and render.yaml matched the files at the deployed commit byte for byte. The Dockerfile copies `backend/app/` and starts `uvicorn app.main:app` from `/app/backend`. There is no observed alternate entry point or source directory in these files. Actual Render dashboard settings were not accessed.

## Smallest safe correction

First locate the intended Git checkout and compare its changes with the local folder. The public `main` branch still contains the deployed source. Review the complete local application changes and their required files, then, with approval, commit them to the intended deployment branch and deploy that reviewed revision. Do not initialize Git or overwrite an existing checkout blindly.

No code correction is indicated for the inspected local router registrations or Docker entry point. The exact set of files needing a commit requires a comparison against the intended checkout. At minimum review `backend/app/main.py`, the missing router/service modules and their dependencies, tests and corresponding frontend files. After a future approved deployment, compare the reported SHA and OpenAPI routes with the reviewed commit.

## Scope

Only read-only Git inspection, local source inspection and public GET requests were performed. No production POST requests, deployment, Git push or Render setting changes occurred. This report is the only file created.
