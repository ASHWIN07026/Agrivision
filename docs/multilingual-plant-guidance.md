# Multilingual plant guidance update

## Included

The dashboard has localized farm controls, calendar stages, weather alerts, plant guidance and core navigation for English, Tamil, Tanglish, Hindi, Telugu, Kannada, Malayalam and Bengali. The original layout and model features remain available. Some legacy care protocols, provider text, model details and error messages still use English. Translation quality should be reviewed by native speakers.

The crop calendar accepts a planting date and an optional month filter. The filter shows scheduled stages in that month. Yield predictions remain annual because the saved model uses annual data. Market searches fetch published observations on request and format prices in INR. They do not convert currencies or invent current prices.

The plant guide supports twelve plant names and general guidance for five symptom choices. This guide does not identify diseases from photos. The existing image classifier supports tomato, potato and bell pepper. Additional image classes require labelled training and independent validation.

## Voice

Use Speak a question or Read aloud in the plant guide. Browser speech support and available voices vary. The browser may send audio to its speech provider. Microphone access requires permission. Tanglish speech uses Tamil recognition and synthesis where available.

## Optional AI chat

The local guide works without an AI key. To enable the optional OpenAI Responses API chat, set OPENAI_API_KEY and OPENAI_MODEL in the backend process environment, then restart the backend. Choose a model available to your API project. Never put the key in frontend code or commit it. API use may incur charges. The user must opt in before sending a question and recent conversation to OpenAI. Chat is held in browser memory until the language changes or the page reloads.

The endpoint has a process-local request budget. Add authentication, per-user quotas and operational monitoring before any public deployment. AI guidance requires local expert confirmation. No live OpenAI request was made during verification.

## Market and weather

Configure DATA_GOV_IN_API_KEY for AGMARKNET. Live market access remains unverified without a valid key. CEDA's Agri-Market Data portal is an additional reference for manual checks at https://agmarknet.ceda.ashoka.edu.in/ . Its API was not verified or integrated. Open-Meteo provides weather forecasts under its applicable usage terms. Geoapify mapped shops still require GEOAPIFY_API_KEY.

## Verification

Backend suite passed 61 tests including mocked AI provider tests and real existing disease screening. Frontend passed 5 Node tests and 6 UI tests. Production build passed. Live AI, additional crop image accuracy and live government prices remain unverified.
