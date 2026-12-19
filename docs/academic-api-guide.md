# AgriVision API guide

Start the local backend and open http://127.0.0.1:8000/docs for the exact interactive OpenAPI schema. The frontend Vite proxy forwards `/api` to port 8000. All paths below are local.

| Method and path | Inputs | Response or fallback |
|---|---|---|
| GET /api/health | None | Service and model availability, configured-provider flags. |
| GET /api/ready | None | Readiness checks for required models and validator. |
| POST /api/disease/predict | Multipart `file`, optional `crop` such as `auto` | Supported label and score when accepted. Invalid, unsupported or unavailable inputs are rejected. |
| POST /api/disease/explain | Multipart `file` | Occlusion sensitivity image when available. It is not a disease boundary. |
| POST /api/disease/segment | Multipart `file` | Color-based mask proposals for review, or an unavailable notice. |
| POST /api/disease/severity | Multipart `leaf_mask`, `affected_mask` PNG files | Area percentage from matching reviewed masks. Invalid masks return 422. |
| GET /api/yield/options | None | Supported country, crop and year options. |
| POST /api/yield/predict | Form fields `country`, `crop`, `year` | Estimated kg/ha and model context. Invalid selections are rejected. |
| POST /api/soil/recommend | JSON `soil_type`, `ph`, `nitrogen`, `phosphorus`, `potassium`; optional rainfall, temperature, location and state | Indicative ranked crops, reference links and calibration scope. Nutrient inputs use mg/kg. |
| GET /api/weather/forecast | Query `location` | Open-Meteo forecast, retrieval time and indicative precautions. Provider failure returns 503. |
| GET /api/crop-calendar | Query `crop`, `planting_date`, `location`; optional `duration` | Approximate dated stages. The month filter is applied in the UI. |
| GET /api/market/price | Query `crop`; optional state, district, market and date | Published AGMARKNET records, source and observation dates. Missing key returns 503. |
| GET /api/market/trends | Query `crop`; optional state, district and market | Comparisons of available published observations. Requires the same key. |
| GET /api/assistant/status | None | Whether AI configuration is present. |
| POST /api/assistant/chat | JSON language and messages with role and content | Optional generated guidance and general reference links. Missing configuration or provider failure returns 503. |
| GET /api/shops/nearby | Query town or latitude and longitude, optional radius in km | Mapped agricultural places from Geoapify. Missing key returns 503. |
| GET /api/marketplace/options | None | Marketplace categories. |
| GET /api/marketplace/listings | Optional filters and pagination | Published local listings, possibly empty. |
| GET /api/marketplace/offers | Optional filters | Active offers from submitted listings. |
| GET /api/marketplace/shops/nearby | Latitude, longitude and optional radius | Registered local shops, possibly empty. |
| POST /api/marketplace/shops and /api/marketplace/listings | Validated JSON and server administrator bearer key | Administrator-only publishing. Disabled without configuration. |
| DELETE /api/marketplace/listings/{id} | Administrator bearer key | Withdraws a listing. |
| GET /api/dashboard/summary | None | Recent local result summaries, or unavailable history status. |

## Example requests

These examples are inputs, not promised predictions. Use the interactive API page for multipart requests.

```powershell
Invoke-RestMethod 'http://127.0.0.1:8000/api/health'
Invoke-RestMethod 'http://127.0.0.1:8000/api/weather/forecast?location=Coimbatore'
Invoke-RestMethod 'http://127.0.0.1:8000/api/crop-calendar?crop=Rice&planting_date=2026-06-01&location=Thanjavur'
$body = @{soil_type='loam'; ph=6.5; nitrogen=50; phosphorus=50; potassium=50; state='Tamil Nadu'} | ConvertTo-Json
Invoke-RestMethod 'http://127.0.0.1:8000/api/soil/recommend' -Method Post -ContentType 'application/json' -Body $body
```

The soil numbers are demonstration inputs only. Use a real soil test for decisions. Provider availability and returned observations can vary.

## Privacy and errors

Keys stay in the backend environment. AI chat requires consent in the UI and may incur API charges. Browser speech may use the browser's speech provider. A provider key being configured does not prove that the provider accepted it. Empty records, rejected images and unavailable services are legitimate outcomes. Do not substitute invented results.
