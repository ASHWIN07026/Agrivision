# Functional inspection — 2026-12-18

## Scope
Inspected the extracted source in this directory and listed the supplied Render archive. The extracted tree includes the MobileNetV2 Keras and TFLite artifacts, class metadata, and a FAOSTAT yield pipeline. No Git metadata is present in the supplied directory.

## Findings
- FastAPI main.py registers disease, yield, market price, marketplace and shop routes. The separate disease and yield helper modules are not registered by main.py.
- Disease inference validates images and crop selection and returns a softmax score. It does not measure affected leaf area. The saved TFLite model is used through the model loader.
- Yield inference uses saved country and crop options and a year policy. Results include historical context.
- The market service retrieves dated AGMARKNET records with a configured key. It returns up to ten records and has no trend calculation.
- Marketplace and shop routes exist. The active React dashboard exposes disease, yield and supplies. MarketCard exists but is not mounted in App.jsx.
- The active overview contains navigation tiles only. Prediction repository and Supabase integration exist separately from the active prediction routes.
- No soil recommendation dataset was found among the inspected data files. Weather, crop calendar, severity and model explanations are not exposed in the active routes.
- Docker and Render configuration build the existing Vite application and serve it from FastAPI. The archive contents differ from the extracted tree, so the extracted source is the working baseline.

## Planned functional work
Add clearly labelled, bounded agricultural guidance and real-source weather and market analysis. Integrate results into the existing visual components. Keep model artifacts and account-free navigation. Test with local fixtures and report external-service limitations.
