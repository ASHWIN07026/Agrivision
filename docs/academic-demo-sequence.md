# AgriVision demonstration sequence

## Before the evaluation

Start both services using [startup and safety checks](academic-startup-checks.md). Confirm both models are ready. Keep the supplied sample images available in `samples/`. Have a supported browser and microphone permission ready if demonstrating speech. Check provider configuration privately. Never show keys on screen.

The inputs below are examples for demonstrating software behavior. They are not field measurements or a promise of a specific prediction.

| Order | Demonstrate | Sample input | Expected behavior |
|---|---|---|---|
| 1 | Dashboard | Open the local Vite address | Navigation, model status and recent activity appear. An empty history is normal. |
| 2 | Language | Select Tamil, then English | Labels and much guidance change. Some older content and provider responses may remain in English. |
| 3 | Plant guidance | Select each plant in the guide, starting with tomato, rice and holy basil | Select a symptom such as leaf spots or wilting. General advice appears for the selected combination. The 12 plants are tomato, potato, bell pepper, rice, wheat, maize, onion, banana, mango, coconut, brinjal and holy basil. |
| 4 | Disease detection | Upload `samples/tomato_healthy.jpg` with auto-detect | The classifier returns an accepted supported label and score, or a clear rejection. The sample was used in regression tests. Explain that a score is not field accuracy. |
| 5 | Explain and care | Try `samples/potato_early_blight.jpg` or `samples/pepper_bacterial_spot.jpg` | Show the care guidance and optional occlusion explanation. Heatmap regions show score sensitivity. Manual care and mask review are available. |
| 6 | Yield | Choose India, Potatoes and 2016 from available options | A historical kg/ha estimate and model context appear if inference succeeds. Do not state a number before the app returns it. Later years may be marked experimental. |
| 7 | Soil | Loam, pH 6.5, N/P/K each 50 mg/kg, state Tamil Nadu | Indicative ranked crops, reference links and calibration scope appear. These numbers are illustrative. Actual nutrient scoring depends on local profiles. |
| 8 | Weather | Enter Coimbatore | If Open-Meteo is reachable, a forecast, source and retrieval time appear. Any app-defined precautions depend on the forecast. Show the unavailable state if the service fails. |
| 9 | Calendar | Rice, Thanjavur, planting date 2026-06-01, view month 2026-07 | Generic stages are calculated and filtered to the selected month. An empty month can have no scheduled stages. Location does not calibrate dates. |
| 10 | Market intelligence | Tomato, state Tamil Nadu | With a valid key, show published observations and any available comparisons. Dates and units matter. Without a key, show the unavailable message. |
| 11 | AI assistant | Ask a general question about yellow leaves | Local guidance works without a key. Optional AI chat needs configuration and consent before sending. Answers require local confirmation. |
| 12 | Voice | Speak a plant and symptom or use the selectors, then select Read aloud | Browser speech may fill the guide or read advice. If permission or speech support is unavailable, use the controls. |
| 13 | Products and shops | Search mapped shops in Tiruppur, Tamil Nadu | Geoapify results require a key and coverage. External map and supplier links are separate options. The marketplace API can be shown in OpenAPI, where listings may be empty and publishing requires an administrator key. |

## Presentation tips

- Keep sample images and an offline copy of this guide ready.
- If a provider is unavailable, show the fallback and explain the dependency.
- Do not promise a particular label, yield, price, alert, treatment or shop.
- Avoid sending private information to AI or speech providers during the demonstration.
- End by explaining the three external validation requirements and the limits of the prototype.
