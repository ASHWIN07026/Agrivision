# AgriVision final-year demonstration review

Review date 18 December 2026. This review covers the existing local application and targeted improvements. No deployment or Git push was performed.

## Initial assessment and priorities

The baseline passed 61 backend and 11 frontend tests and built successfully. The review found incomplete translations in legacy care and navigation, raw model labels in activity history, missing retrieval timestamps in market and weather results, and regional references that could be mistaken for calibration. Geocoding was cached indefinitely. The existing model supports three crops and its score has not been validated in farmers' fields.

| Area | Priority and outcome |
|---|---|
| Tamil and English, other six languages | High. Added Tamil legacy care translations, localized camera and care controls, navigation and status labels. Other languages have improved controls and guidance, with an explicit English fallback for detailed legacy protocols. Native review remains necessary. |
| Regional and district guidance | High. Added national Soil Health Card and Tamil Nadu TNAU reference links with scope and review date. District-specific calibration is unavailable. References do not determine crop scores. |
| Twelve plants | High. Checked that all 12 names and five symptom guidance choices exist in every language. Guidance is general symptom triage and requires expert review. |
| Disease explanations | High. Clarified model score limitations and retained image screening and explanation tools. Field accuracy remains unmeasured. |
| Soil recommendations | High. Exposed source references, generation time and calibration scope. Existing local-profile rules remain in place. |
| Weather and alerts | High. Added source and retrieval time, bounded geocoding cache to six-hour buckets and validated provider coordinates and threshold configuration. Live Open-Meteo forecast was checked for Pune. Alerts are application thresholds, not official warnings. |
| Market comparisons | High. Restored visible trend and price-change details, with source and retrieval time. Published observation dates remain distinct from retrieval time. Live AGMARKNET requires credentials. |
| Optional AI | Medium. Added general reference links and explicit uncertainty and safety instructions. Answers remain generated guidance and are not government-verified. Live provider access requires credentials. |
| Voice | Medium. Added simulated speech recognition and synthesis coverage. Browser microphone permissions and installed voices require manual device testing. |
| Mobile | Medium. Improved minimum widths and touch target sizing while retaining branding, navigation and layout. Physical-device testing remains open. |

## Verification

- Backend 65/65 passed, zero skips. Real sample tomato, potato and bell-pepper inference and independent negative-photo rejection passed. The suite also covers missing credentials, provider failure, weather metadata, soil scope, market comparisons and security regressions.
- Frontend 14/14 passed, comprising seven Node tests and seven UI tests. Speech APIs are simulated in automated tests.
- Production Vite build passed.
- Bandit reported zero findings and zero scan errors. Fixed HTTPS provider calls have reviewed inline B310 annotations. npm audit reported zero vulnerabilities. pip-audit reported zero known vulnerabilities across 12 pinned deployment dependencies with dependency resolution disabled. These checks do not constitute a security certification.
- Local browser navigation was checked for Dashboard, Disease Detection, Yield Estimation, Products & Shops, manual care selection, plant guidance and Tamil language switching. The API health view showed both models ready. Full physical-device and microphone testing remains open.

## Sources and limitations

- [Government of India Soil Health Card](https://soilhealth.dac.gov.in/) and [TNAU crop selection](https://www.agritech.tnau.ac.in/agriculture/agri_cropselect.html) were reviewed on 18 December 2026. These are general references, not evidence for individual model predictions or district-specific rankings.
- [Open-Meteo documentation](https://open-meteo.com/en/docs) describes forecast data. Retrieval time records the request time. The provider does not supply an official warning in this integration.
- [AGMARKNET on data.gov.in](https://www.data.gov.in/) provides published market observations. Results require a valid `DATA_GOV_IN_API_KEY` and may be delayed.
- Detailed legacy protocols remain English for languages other than Tamil and English. Names and symptom guidance are translated, but translations and agronomic wording need native and expert review.
- Automatic disease screening covers tomato, potato and bell pepper only. Additional plants have general guidance. No new model accuracy or field validation is claimed.
- Live AI requires `OPENAI_API_KEY` and `OPENAI_MODEL`. Live mapped shops require `GEOAPIFY_API_KEY`. Configure secrets on the backend only.
- Local nutrient calibration requires expert-reviewed profiles. Without complete coverage, local nutrient ranges are advisory and do not affect ranking.

## Demonstration checklist

1. Start the backend and frontend using the project README instructions. Confirm model readiness on the dashboard.
2. Switch English and Tamil. Check navigation, plant guidance and detailed care text.
3. Upload a supported sample leaf. Show the score explanation and review the result with a qualified adviser before acting.
4. Try manual leaf care selection and the leaf area mask workflow. Explain that masks need review.
5. Run a soil recommendation using a real soil test. Show the reference links and calibration limitation.
6. Generate a crop calendar for a planting date and filter by month. Explain that stages are approximate.
7. Request a weather forecast for a town and show its source and retrieval time. Explain that app alerts are indicative.
8. Search published market prices and compare observations when a key is configured. Without a key, show the unavailable state.
9. Try yield estimation, shop search and marketplace controls. Live mapped shops require a key.
10. Test microphone and read-aloud on a supported browser with permission. Show the AI consent and unavailable states if no AI key is configured.
11. Check navigation, forms and scrolling on a phone. Confirm labels and results are readable.

## Readiness

Ready for a local, supervised final-year software demonstration with the limitations above. Not validated for unsupervised farm decisions. Expert-reviewed field accuracy, local nutrient calibration and live government market verification remain external requirements. Live AI and mapped shops require their separate credentials.

## Modified files

- `backend/app/api/plant_assistant.py`
- `backend/app/services/agricultural_intelligence.py`
- `backend/app/services/market_analysis.py`
- `backend/app/services/market_service.py`
- `backend/tests/test_provenance.py`
- `docs/final-year-demo-review.md`
- `docs/phase2-issue-tracker.md`
- `frontend/src/App.css`
- `frontend/src/components/CareProtocol.jsx`
- `frontend/src/components/DiseaseCard.jsx`
- `frontend/src/components/FarmIntelligence.jsx`
- `frontend/src/components/LeafCareLookup.jsx`
- `frontend/src/components/MarketCard.jsx`
- `frontend/src/components/Navbar.jsx`
- `frontend/src/components/PlantAssistant.jsx`
- `frontend/src/components/SourceNote.jsx`
- `frontend/src/data/tamilCare.js`
- `frontend/src/i18n/cameraText.js`
- `frontend/src/i18n/careLabels.js`
- `frontend/src/i18n/coreTranslations.js`
- `frontend/src/i18n/farmTranslations.js`
- `frontend/src/i18n/reviewText.js`
- `frontend/tests/careCoverage.test.js`
- `frontend/tests/plantVoice.ui.test.jsx`
