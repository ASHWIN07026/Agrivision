# AgriVision academic project guide

## Overview

AgriVision is a local agricultural decision-support prototype for a B.Tech Artificial Intelligence and Data Science project. A React dashboard connects to a Python FastAPI service for leaf-image classification, historical yield estimation, rule-based soil guidance, weather, crop calendars, market information and optional assistance. Results support discussion with qualified local advisers. They do not establish a diagnosis or guarantee a harvest.

## Problem statement

Farmers may need help interpreting visible leaf symptoms, planning crop activities and locating published market information. Information is spread across sources and may be difficult to access in a preferred language. A useful prototype brings these tasks together while showing the scope and freshness of its information.

## Objectives

- Classify supported leaf images and explain the model's score and limitations.
- Estimate historical crop yield from country, crop and year.
- Present soil, calendar and weather information with appropriate caveats.
- Offer multilingual controls, general guidance for 12 plants and optional voice interaction.
- Display source information and handle missing provider credentials honestly.

## Existing and proposed systems

| Existing approaches | AgriVision prototype |
|---|---|
| Visual inspection and expert advice | Image screening and a limited classifier can provide a preliminary label for expert review. |
| Separate historical records and planning tools | A shared dashboard exposes yield estimates, generic calendars and soil guidance. |
| Market bulletins and map searches | Published price lookup and mapped-shop search connect to providers when configured. |
| Language or accessibility barriers | Eight language modes and browser speech controls are available, with some English fallback. |

Expert consultation and official advisories remain important in both approaches.

## Architecture

```mermaid
flowchart TD
  U[User] --> UI[React and Vite dashboard]
  UI --> API[FastAPI REST service]
  API --> V[Local CLIP screening and LiteRT classifier]
  API --> Y[Scikit-learn yield pipeline]
  API --> R[Soil rules and calendar]
  API --> DB[Local SQLite history and marketplace]
  API --> W[Open-Meteo]
  API --> M[AGMARKNET via data.gov.in]
  API --> S[Geoapify places]
  API --> A[Optional OpenAI Responses API]
```

The browser sends form fields or image files to FastAPI. Local inference checks artifacts and returns structured results. External providers are contacted only for the relevant requests. Market, mapped-shop and AI services need server-side credentials. The speech service depends on the browser and may process audio externally.

## Modules

| Module | Implemented behavior |
|---|---|
| Dashboard | Navigation, model readiness and recent local activity. |
| Disease detection | JPG/PNG upload, independent content screening, crop consistency and confidence checks; 15 labels across tomato, potato and bell pepper. |
| Explanation and area | Occlusion heatmap measures score sensitivity. Leaf-area calculation uses reviewed masks; color-based proposals require correction. |
| Plant guidance | General symptom triage for tomato, potato, bell pepper, rice, wheat, maize, onion, banana, mango, coconut, brinjal and holy basil. |
| Yield | Random Forest pipeline estimates kg/ha from country, crop and year. Later years are experimental. |
| Soil | Indicative rules compare pH, soil type and optional rainfall. Nutrient scoring requires complete operator-supplied local profiles. |
| Weather | Open-Meteo forecast and app-defined heat/rain precautions with retrieval time. |
| Calendar | Approximate stages based on planting date and duration, with optional month filtering. |
| Market | Published AGMARKNET observations and comparisons when configured. Dates are observation dates, and prices do not establish demand or profit. |
| Assistant | Local symptom guidance and optional consent-based AI chat. Browser speech can read guidance or enter a question. |
| Products and shops | Mapped places via Geoapify, external map and supplier links. A separate administrator-managed marketplace API supports actual submissions. No checkout. |

## Technology stack

React, Vite, CSS and browser APIs implement the UI. Python, FastAPI, Pydantic and Uvicorn serve the API. LiteRT runs the converted MobileNetV2 model, ONNX Runtime runs the CLIP gate, and scikit-learn and joblib serve the yield pipeline. NumPy and Pillow handle arrays and images. SQLite stores local history and marketplace data.

## Datasets and models

### Disease classification

The saved metadata identifies PlantVillage images from Mendeley Data, DOI [10.17632/tywbtsjrjv.1](https://doi.org/10.17632/tywbtsjrjv.1). The training record describes 2,337 training, 585 validation and 731 test images across 15 healthy/disease labels. Exact and perceptual duplicates were grouped before splitting. Images enter the model as 160 × 160 RGB values.

The original MobileNetV2 uses an ImageNet-pretrained frozen backbone, global average pooling, dropout and a softmax classification head. Saved evaluation reports accuracy 83.45% and macro F1 0.835 on the 731-image test set. These are recorded original evaluation results. The float32 LiteRT conversion was checked against three supplied images only and the full evaluation was not rerun for it. Scores express model preference among supported labels and are not field accuracy. The separate CLIP content gate is a rejection aid, not a botanical species identifier.

### Yield estimation

The saved FAOSTAT Production dataset metadata records 822,845 yield rows, 244 country/region labels and 169 crops after filtering. The observation span is 1961–2024. The model uses country, crop and year, with a Random Forest regressor of 100 trees. Training covers years through 2011 and the time holdout covers 2012–2024.

The saved holdout report gives MAE 7,202.85 kg/ha, RMSE 13,220.11 kg/ha and R² 0.6572 for the forest. These aggregate metrics do not guarantee accuracy for an individual farm. The model does not use current weather or soil, and trees cannot extrapolate a time trend beyond learned splits. See [FAOSTAT](https://www.fao.org/faostat/) and the saved metadata and reports under `models/` and `reports/`.

## Database

Local SQLite history stores result summaries and timestamps without uploaded images. A separate SQLite marketplace stores administrator-published shops and listings. Publishing needs a server-side key and public-contact consent. These files are local to the server and require durable storage and backups if persistence matters. The current public application does not require Supabase or user accounts. Older architecture documents include earlier proposals.

## Testing and limitations

The last complete review passed 65 backend tests with zero skips and 14 frontend tests. The production build passed. Bandit, npm audit and an audit of pinned deployment dependencies reported no findings within their scopes. See [the review](final-year-demo-review.md) for evidence and limitations. The final academic preparation smoke checks are in [startup and safety checks](academic-startup-checks.md).

Field validation, locally calibrated nutrient profiles and live AGMARKNET verification remain external requirements. Live AI and mapped shops require separate credentials. Full translation quality, speech on real devices and district-level suitability need review.

## Future enhancements

Prioritize expert-labelled field evaluation, local soil calibration and credentialed provider checks. Later work could evaluate more crops, expand native-language review and test accessibility on devices. These are proposed improvements and have not been implemented in this academic preparation.
