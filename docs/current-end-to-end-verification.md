# AgriVision end-to-end verification

## Result

The local project passed the checks below on 18 December 2026. The public Render website could not be verified from this environment. Its home and health endpoints returned HTTP 503. No deployment or Git push was performed.

## Local verification

- Backend 67/67 tests passed with zero skips.
- Frontend 18/18 tests passed and the Vite production build succeeded.
- Bandit reported zero findings and scan errors. npm audit reported zero vulnerabilities.
- A running local HTTP server returned healthy readiness for both models and the leaf validator.
- Real supplied tomato, potato and bell-pepper photos returned accepted classifications.
- India / Rice / 2012 returned a real yield result.
- Soil recommendations, crop calendar, dashboard history and marketplace reads returned successful responses.
- Open-Meteo returned a live forecast for Coimbatore.
- With credentials deliberately absent, AI chat, market prices and comparisons, and mapped shops returned HTTP 503. AI status remained available.

## Try it locally

Follow [startup and safety checks](academic-startup-checks.md). Open the Vite address printed by the frontend terminal, normally http://127.0.0.1:5173. Check http://127.0.0.1:8000/api/ready for readiness.

In Disease Detection, choose a sample from `samples/`, upload it and select Analyze leaf image. The supported classifier covers tomato, potato and bell pepper. A model score does not establish a field diagnosis.

In Yield Estimation, choose India, Rice and 2012. The result is a historical model estimate. In Dashboard, try the soil and calendar forms or request a weather forecast.

## Remaining external checks

Live AGMARKNET requires `DATA_GOV_IN_API_KEY`. Mapped shops require `GEOAPIFY_API_KEY`. Optional AI chat requires `OPENAI_API_KEY` and `OPENAI_MODEL`. Configure these privately on the backend. A configured key still needs a successful provider request to establish live access.

Browser speech requires supported hardware, browser support and permission. Disease field accuracy and local nutrient calibration still require expert validation. The hosted service requires its own deployment and verification before these local fixes can be confirmed on the public site.
