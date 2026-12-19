# AgriVision presentation and viva preparation

## Suggested presentation

1. **Title and motivation** — Introduce agricultural decision support and the intended users.
2. **Problem and objectives** — Explain the need for accessible crop, weather and market information.
3. **Existing and proposed systems** — Compare separate information sources with the integrated prototype.
4. **Architecture** — Show the browser, FastAPI service, local models, SQLite and external providers.
5. **Data and models** — Explain PlantVillage, MobileNetV2, the CLIP screening gate and FAOSTAT Random Forest.
6. **Modules** — Cover soil rules, calendar, weather, market, guidance, AI and shops.
7. **Demonstration** — Follow the [demonstration sequence](academic-demo-sequence.md).
8. **Testing** — Present recorded test results and distinguish software tests from field evaluation.
9. **Advantages and limitations** — Discuss accessibility, source visibility, limited crop coverage and external dependencies.
10. **Conclusion** — Present supervised demonstration readiness and future validation work.

## Architecture and data flow

The React interface collects inputs and sends REST requests to FastAPI. The backend validates inputs, chooses a local model, rule or external provider and returns JSON. The interface renders results and error states. Local SQLite stores selected result summaries or administrator-managed marketplace records.

For a leaf image, the backend checks the file and runs the independent content gate. The LiteRT MobileNetV2 classifier then produces scores for supported labels. The service checks the crop and confidence before returning an accepted label. An explanation can obscure regions and measure changes in the predicted score. The result needs expert confirmation.

For yield, the backend checks country, crop and year against the saved pipeline's supported inputs. The Random Forest combines tree outputs to estimate kg/ha. The model was trained through 2011 and evaluated on later historical years. It does not include current field conditions.

## Database explanation

SQLite is an embedded relational database. History stores timestamps and result summaries locally. The marketplace has separate shop and listing records, with administrator-only writes. Public reads can be empty. Local files need durable storage and backups for persistence. The current prototype is not a multi-user account system.

## API integration

FastAPI exposes typed endpoints and an interactive OpenAPI page. Weather uses Open-Meteo. Published market observations require data.gov.in credentials. Mapped shops require Geoapify credentials. Optional AI uses OpenAI with user consent. Failures and missing keys should produce unavailable states. Review [the API guide](academic-api-guide.md) for exact paths.

## Advantages and limitations

The prototype combines useful workflows, multilingual controls, local model inference and visible source information. The classifier covers only three crops, and field accuracy is unvalidated. Yield is an aggregate historical estimate. Soil recommendations need local calibration. External data may be incomplete, delayed or unavailable. Translation and speech quality vary by language and device.

## Possible viva questions

**Why MobileNetV2?**
It uses efficient convolutional operations and supports a lightweight image-classification pipeline. The saved model uses a frozen pretrained backbone and a trained classification head.

**What does a confidence score mean?**
It reflects the model's preference among its supported classes. It is not proof of disease or a calibrated probability of field correctness.

**Why use a CLIP gate?**
It helps reject unrelated uploads before classification. It can make mistakes and is not a species identification model.

**How was disease performance evaluated?**
The saved original evaluation reports 83.45% accuracy and macro F1 about 0.835 on 731 PlantVillage test images. The LiteRT conversion was checked on three supplied images. Independent field accuracy remains unmeasured.

**Why use a Random Forest?**
It combines many decision trees for regression and can model nonlinear relationships. Its inputs here are country, crop and year.

**What are MAE, RMSE and R²?**
MAE is average absolute error. RMSE penalizes larger errors more heavily. R² compares squared error with a mean-based reference. The saved holdout metrics describe aggregate performance.

**Can the yield model forecast a particular farm?**
No. It lacks current soil, weather and management inputs. Predictions beyond observed years are experimental, and trees do not extrapolate a trend beyond learned splits.

**Why use a time-based split?**
Training on earlier years and evaluating later years better reflects the direction of a future-use question. It still cannot prove future performance.

**Is every plant supported by photo detection?**
No. General guidance covers 12 plants. Photo classification supports tomato, potato and bell pepper.

**Is the soil ranking a fertilizer prescription?**
No. It is an indicative rule-based comparison. Local nutrient ranges affect scores only with complete configured coverage. A soil test and local expert advice are needed.

**Are market prices live?**
They are published observations with dates. Availability depends on the provider and key, and price changes do not establish demand or profit.

**Why is AI advice labelled separately?**
Generated text can be wrong. General references do not verify an individual answer. The user must consent before sending a chat request.

**What did the software tests establish?**
The prior full review passed 65 backend and 14 frontend tests and the production build. Tests cover selected workflows and failure cases. They do not establish field accuracy.

**What should be improved next?**
Collect expert-labelled field data, calibrate local soil profiles and verify government market access with a valid key. Validate translations and speech with users.
