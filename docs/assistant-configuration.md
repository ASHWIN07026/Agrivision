# Agricultural assistant and browser speech

The dashboard's Plant guidance assistant includes an optional typed Ask AI panel. General guidance remains available without an AI account. Questions and recent chat are sent to the selected provider only after the user checks the consent box and submits. Do not enter sensitive personal information.

## Groq configuration

1. Use the existing authorized AgriVision Groq API key. Do not create or replace a key. Check the account's current free-tier limits and model availability.
2. Configure `AI_ASSISTANT_PROVIDER=groq`, `GROQ_API_KEY`, and optionally `GROQ_MODEL=openai/gpt-oss-20b` as secure backend environment variables. For local development, use the backend's ignored `.env` file or the process environment; restart FastAPI after changing these values. For deployment, configure them in the hosting provider's backend environment settings.
3. Never paste API keys into source code, chat messages, screenshots, or Git commits. Keep the key server-side; never put it in frontend variables or expose it in logs.
4. `/api/assistant/status` reports whether configuration is present. A genuine response requires a separate consented request to Groq. Free-tier requests are subject to provider limits.

The backend never automatically falls back from Groq to OpenAI. If `AI_ASSISTANT_PROVIDER` is unset, the backend defaults to `openai` to preserve compatibility with existing Render settings. See the [Groq quickstart](https://console.groq.com/docs/quickstart) and [rate limits](https://console.groq.com/docs/rate-limits). These instructions do not change the live service.

## OpenAI configuration on Render

These steps require separate authorization to change the live service. No configuration is changed by this guide.

1. In the [OpenAI Platform](https://platform.openai.com/api-keys), create a project API key. Check API billing and usage limits. API usage may incur charges.
2. Open the existing AgriVision web service in Render, then **Environment**. Set `AI_ASSISTANT_PROVIDER` to `openai`. Add `OPENAI_API_KEY` with the secret key as its value. Add `OPENAI_MODEL` with a Responses API model ID available to that API project.
3. Keep both variables on the backend service. Never put the key in a `VITE_` variable, source code, a screenshot, a Docker build argument, or a Git commit.
4. When authorized, select **Save and deploy** to apply the variables to the running service. Render's **Save only** does not apply them until the next deploy.
5. Check `/api/assistant/status` for `configured: true`. This indicates both settings are present, not that the provider has accepted them. With consent and authorization for possible API charges, send a short agricultural question and verify the response. A 503 can indicate configuration, authentication or service failure, 429 indicates a request limit, and 504 indicates a timeout. Avoid sharing credentials or raw provider logs.

See [Render environment settings](https://render.com/docs/configure-environment-variables) and the [OpenAI API quickstart](https://developers.openai.com/api/docs/quickstart).

## Voice checks

The crop/symptom voice control uses browser `SpeechRecognition`; it can fail when the browser's remote speech service is unreachable. Use HTTPS or localhost, grant microphone permission, and check Windows input-device access. Use Read aloud on guidance or Ask AI responses and Stop to cancel. Installed synthesis voices and recognition languages vary by device. Typing in Ask AI remains available.

## Verification scope

Automated tests simulate provider responses and browser speech APIs. They do not establish microphone hardware, installed voices or audible playback on another device. AI guidance is general guidance and should be checked with a local agricultural specialist when diagnosis or treatment is uncertain.

## Local integration check (2026-12-19; historical)

The actual local dashboard sent a consented typed question to Groq and displayed its response. This verifies local typed chat only, not production AI. Read aloud started for that response, and Stop returned the control to Read aloud; audible output was not independently confirmed. The browser reported a secure localhost context and granted microphone permission, with `SpeechRecognition` and `SpeechSynthesis` available. Ask AI audio recording and `/api/assistant/transcribe` were subsequently removed so Ask AI remains typed-only.
