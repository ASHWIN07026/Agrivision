
# 🌱 AgriVision — AI-Based Precision Agriculture Platform

### 🌿 Crop Disease Detection | 🌾 Crop Yield Prediction | 📈 Market Intelligence

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.x-blue?logo=python" alt="Python"/>
  <img src="https://img.shields.io/badge/React-Vite-61DAFB?logo=react" alt="React"/>
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" alt="FastAPI"/>
  <img src="https://img.shields.io/badge/Machine%20Learning-AI-orange" alt="AI"/>
  <img src="https://img.shields.io/badge/Docker-Deployment-2496ED?logo=docker" alt="Docker"/>
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License"/>
</p>

<p align="center">
  <strong>An AI-powered agricultural decision-support platform integrating Computer Vision, Machine Learning, and Market Intelligence.</strong>
</p>

<p align="center">
  <a href="https://agrivision-6o2f.onrender.com">🌐 Live Demo</a> |
  <a href="https://github.com/ASHWIN07026/Agrivision">💻 GitHub Repository</a>
</p>

---

## 📖 1. Abstract

Agriculture faces several challenges, including crop diseases, unpredictable crop yields, changing weather conditions, and fluctuating market prices.

Traditional agricultural practices often rely on manual disease identification, historical experience, and limited market information. These challenges can result in delayed decisions, reduced crop productivity, and financial losses.

**AgriVision — AI-Based Precision Agriculture Platform** is designed to integrate three major agricultural decision-support capabilities into a unified web application:

1. Crop Disease Detection using Computer Vision and Deep Learning.
2. Crop Yield Estimation using Machine Learning.
3. Agricultural Market Intelligence for crop price analysis.

The platform aims to support farmers by providing accessible, data-driven agricultural information.

The current prototype implements leaf disease classification and historical crop-yield estimation. Live market data integration and additional advanced agricultural features are planned for future development.

---

## 🎯 2. Project Objectives

- Detect supported crop diseases from uploaded leaf images.
- Reduce delays in identifying potential plant diseases.
- Estimate crop yields using machine learning.
- Support agricultural planning through historical crop data.
- Provide a unified platform for disease detection, yield estimation, and market information.
- Improve the accessibility of AI-based agricultural decision-support tools.
- Explore integration with real-time agricultural information services.

---

## 🚀 3. Key Features

### 🌐 Language options

- English, Tamil, Hindi, and Tanglish translations; Telugu, Kannada, Malayalam, and Bengali are partially translated with English fallback.
- The dashboard opens directly on web, Windows and Android. Login, logout, sign-up and account-only history have been removed. After deploying main on Render, reopen or reload the existing apps to receive this interface; reinstalling the EXE/APK is not required. See [account-free access](docs/authentication.md).

### 🌿 3.1 Crop Disease Detection

The Crop Disease Detection module uses computer vision and deep learning to identify supported diseases from plant leaf images.

**Features:**
- Leaf image upload.
- AI-based image classification.
- Identification of supported plant disease categories.
- Prediction results displayed in the dashboard.
- MobileNetV2-based disease classification.
- LiteRT inference in the deployed application.

**Current support:** 15 PlantVillage disease/healthy categories.

The model does not currently support every agricultural crop or disease.
The API validates image format, dimensions, selected crop, and an independent offline CLIP content gate **before** disease inference. Rejected images have no disease label or confidence. The existing disease confidence floor and crop consistency check still apply after content validation. The gate passed the three supplied leaf samples and independent person, cat and bus photos; this small regression set is not broad accuracy validation. See `docs/verification-2026-10-22.md` for setup, tests and limitations.

### 🌾 3.2 Crop Yield Estimation

The Crop Yield Estimation module uses machine learning to estimate agricultural yield from historical records.

**Features:**
- Crop selection.
- Country or region selection.
- Historical year selection.
- Random Forest-based yield estimation.
- Yield results displayed in kg/ha.

**Current supported years:** 2012–2016.

The current implementation provides historical yield estimates rather than validated future-season forecasts.

### 📈 3.3 Market Intelligence

The Market Intelligence module is intended to help farmers understand agricultural commodity prices and market trends.

**Proposed features:**
- Crop-wise market prices.
- Market price comparison.
- Agricultural commodity trends.
- Government agricultural data integration.
- Price and demand analysis.
- Market decision support.

**Current status:** A server-side AGMARKNET/data.gov.in lookup is wired for published market observations. It is not real-time and remains unavailable until the provider credential has been registered and configured.

Set `DATA_GOV_IN_API_KEY` in the backend environment (or in Render's environment settings) using an API key issued by data.gov.in. Do not expose it in the frontend or commit it. The lookup supports crop, optional state/district/market and optional observation date, and reports the source arrival date and min/max/modal prices without unit conversion. Empty results, provider authentication failures, and rate limits are reported explicitly. Live provider access still needs verification with an issued key.

### 💡 3.4 Agricultural Recommendations

Future versions aim to provide additional guidance, including:

- Crop disease prevention.
- Natural disease management practices.
- Integrated pest management.
- Agricultural treatment recommendations.
- Crop management guidance.

These features require verified agricultural information and further implementation.

---

## 🏗️ 4. System Architecture

```text
                   +----------------------+
                   |    FARMER / USER     |
                   +----------+-----------+
                              |
                              v
                   +----------------------+
                   |   REACT + VITE UI    |
                   |  AGRIVISION DASHBOARD|
                   +----------+-----------+
                              |
                              v
                   +----------------------+
                   |    FASTAPI BACKEND   |
                   |     PYTHON REST API  |
                   +----------+-----------+
                              |
             +----------------+----------------+
             |                |                |
             v                v                v
    +----------------+ +----------------+ +----------------+
    | CROP DISEASE   | | CROP YIELD     | | MARKET         |
    | DETECTION      | | ESTIMATION     | | INTELLIGENCE   |
    +----------------+ +----------------+ +----------------+
             |                |                |
             v                v                v
    +----------------+ +----------------+ +----------------+
    | MobileNetV2    | | Random Forest  | | Market API     |
    | LiteRT         | | Regressor      | | Integration    |
    +----------------+ +----------------+ | (Planned)      |
             |                |           +----------------+
             v                v
    +----------------+ +----------------+
    | PlantVillage   | | FAOSTAT        |
    | Dataset        | | Dataset        |
    +----------------+ +----------------+
```

The project presentation also proposes PostgreSQL for storing user information, prediction history, and results. Database integration is not yet verified in the deployed prototype.

---

## 🛠️ 5. Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | React.js, Vite |
| Backend | Python, FastAPI |
| Deep Learning | MobileNetV2 |
| Deployed AI Inference | LiteRT |
| Machine Learning | Random Forest Regressor |
| ML Libraries | TensorFlow/Keras, scikit-learn |
| Disease Dataset | PlantVillage |
| Yield Dataset | FAOSTAT |
| Database (Proposed) | PostgreSQL |
| Containerization | Docker |
| Deployment | Render |
| API Architecture | REST API |

---

## 📂 6. Repository Structure

```text
Agrivision/
│
├── AgriVision_Render_Free.zip
│   └── Application source code,
│       trained model files,
│       and supporting project files
│
├── Dockerfile
│   └── Docker build configuration
│
├── .gitignore
│
├── LICENSE
│
└── README.md
```

The application source code and supporting files are packaged inside `AgriVision_Render_Free.zip`.

---

## 📊 7. Dataset Details

### PlantVillage Dataset

The PlantVillage dataset contains images of healthy and diseased plant leaves.

It is used for training and evaluating crop disease classification models.

**Application:**
- Leaf image classification.
- Healthy and diseased plant identification.
- Computer vision model development.

The project presentation highlights tomato, potato, and pepper leaf disease identification.

### FAOSTAT Dataset

FAOSTAT provides historical agricultural production and yield information.

**Application:**
- Historical crop yield analysis.
- Crop and region-based yield estimation.
- Machine learning model training.

### Future Data Sources

Additional datasets and APIs may include:

- Soil characteristics.
- Rainfall records.
- Temperature data.
- Government agricultural statistics.
- AGMARKNET-type market information.
- Data.gov.in agricultural datasets.

These additional data sources are proposed integrations and are not all part of the current deployed workflow.

---

## 🤖 8. Machine Learning Models

### 8.1 Disease Detection — MobileNetV2

MobileNetV2 is a convolutional neural network architecture designed for efficient image classification.

**Workflow:**

```text
Leaf Image
    |
    v
Image Preprocessing
    |
    v
MobileNetV2 Model
    |
    v
Disease Classification
    |
    v
Prediction Result
```

### Disease Model Evaluation

| Evaluation Metric | Result |
|-------------------|--------|
| Test Accuracy | 83.45% |
| Macro F1 Score | 83.47% |
| Test Images | 731 |
| Supported Categories | 15 |

These results refer to the original MobileNetV2 model.

The converted LiteRT model has been checked using three sample images. Full test-set evaluation of the converted model remains pending.

### 8.2 Yield Estimation — Random Forest

The Random Forest Regressor is used to estimate historical agricultural crop yield.

**Workflow:**

```text
Country / Region
       +
      Crop
       +
      Year
       |
       v
Data Preprocessing
       |
       v
Random Forest Regressor
       |
       v
Estimated Crop Yield
       |
       v
Result in kg/ha
```

### Yield Model Evaluation

| Evaluation Metric | Result |
|-------------------|--------|
| R² Score | 0.657 |
| MAE | 7,202.85 kg/ha |
| RMSE | 13,220.11 kg/ha |

**Example Output:**

```text
Country: India
Crop: Maize (corn)
Year: 2016

Estimated Yield: 5,949.99 kg/ha
```

The result represents a historical estimate, not a guaranteed future harvest.

---

## ⚙️ 9. Working Methodology

### Step 1: User Input

The user interacts with the AgriVision dashboard.

The user can:
- Upload a crop leaf image.
- Select a crop.
- Choose a country or region.
- Enter a supported historical year.

### Step 2: Backend Processing

The React frontend communicates with the Python FastAPI backend.

The backend routes requests to the appropriate machine learning model.

### Step 3: AI Prediction

For disease detection:

```text
Leaf Image → MobileNetV2 → Disease Classification
```

For yield estimation:

```text
Historical Crop Data → Random Forest → Yield Estimate
```

### Step 4: Result Display

The dashboard presents the corresponding prediction to the user.

### Step 5: Future Expansion

Future development can connect additional modules for:

- Live market prices.
- Weather information.
- Soil analysis.
- Crop treatment recommendations.
- Farmer accounts.
- Prediction history.

---

## 💻 10. Installation and Setup

### Prerequisites

- Git
- Docker
- Internet connection

### Step 1: Clone the Repository

```bash
git clone https://github.com/ASHWIN07026/Agrivision.git
```

### Step 2: Open the Project

```bash
cd Agrivision
```

### Step 3: Build the Docker Image

```bash
docker build -t agrivision .
```

### Step 4: Run the Application

Check the `Dockerfile` for the configured application port and required environment variables.

Then run the Docker image using the corresponding port mapping.

For local frontend or backend development, extract `AgriVision_Render_Free.zip` and follow the configuration and dependency files included inside the archive.

Do not expose API keys, database credentials, or service-role secrets in source code.

---

## 🌐 11. Live Demo

The project is deployed on Render.

### 🔗 Website

https://agrivision-6o2f.onrender.com

### 🔗 GitHub Repository

https://github.com/ASHWIN07026/Agrivision

**Note:** The deployed application requires an internet connection.

---

## 📈 12. Results and Discussion

The prototype demonstrates the integration of computer vision and machine learning with a web-based agricultural dashboard.

### Demonstrated Results

- Leaf disease classification using a MobileNetV2-based model.
- Historical crop-yield estimation using Random Forest.
- React frontend connected to a FastAPI backend.
- Container-based deployment using Docker.
- Web application hosted on Render.

### Observations

The project demonstrates how AI models can be integrated into a common agricultural interface.

However, model evaluation results should not be interpreted as guaranteed accuracy for field conditions.

The system requires additional real-world validation before use as a dependable agricultural advisory tool.

---

## ⚠️ 13. Current Limitations

- Disease classification is limited to 15 supported categories.
- Performance on real-world field photographs remains unverified.
- Yield estimation currently supports historical years 2012–2016.
- The yield model is not validated for future-season forecasting.
- Live market data integration is pending.
- Database connectivity and persistent prediction history are unverified.
- Full LiteRT model evaluation remains pending.
- Offline AI inference is not currently supported by the deployed website.
- Agricultural recommendations require further verification.

---

## 🔮 14. Future Enhancements

### Advanced Disease Detection

- Expand supported crop species and disease categories.
- Improve performance using field-collected images.
- Add disease severity estimation.
- Explore explainable AI for leaf disease classification.

### Improved Yield Prediction

- Integrate rainfall data.
- Include soil properties.
- Use temperature and seasonal information.
- Develop and validate future-season yield forecasting.

### Market Intelligence

- Integrate agricultural commodity price APIs.
- Display verified mandi prices.
- Compare market prices across locations.
- Provide historical price trends.

### Smart Farmer Assistance

- Tamil, English, and Hindi language support.
- Voice-based agricultural assistance.
- Mobile camera-based disease detection.
- Natural and integrated crop management recommendations.
- Weather-aware agricultural suggestions.

### Platform Improvements

- Secure farmer authentication.
- PostgreSQL/Supabase database integration.
- Prediction history.
- Mobile-first interface.
- Optional offline model inference.
- Improved accessibility.

These are planned enhancements rather than completed features.

---

## 📚 15. Research and References

### Research Areas

The project is informed by research into:

1. Plant leaf disease classification using fine-tuned convolutional neural networks.
2. Crop yield prediction using machine learning techniques.
3. Computer vision applications in precision agriculture.
4. Agricultural market intelligence and decision-support systems.

### Dataset and Information Sources

**PlantVillage Dataset**

https://www.kaggle.com/datasets?search=plantvillage

**FAOSTAT**

https://www.fao.org/faostat/en/

**Open Government Data Platform India**

https://www.data.gov.in/

**IEEE Xplore Digital Library**

https://ieeexplore.ieee.org/

---

## 👨‍💻 16. Project Team

### Department of Artificial Intelligence and Data Science

| Name | Register Number | Role |
|------|-----------------|------|
| NITYASREE | 732523AD035 | Team Leader |
| JANANI S | 732523AD019 | Team Member |
| ASHWIN S | 732523AD002 | Team Member |

**Project Guide:** S. SABITHA, AP/AI&DS

**Project Type:** Mini Project

**Course Code:** 23ADL72

**Project Title:** AI-Based Precision Agriculture Platform

---

## 📄 17. License

This project is distributed under the license included in the repository.

See the [LICENSE](LICENSE) file for details.

---

## 🙏 18. Acknowledgements

We express our gratitude to our project guide, faculty members, and the Department of Artificial Intelligence and Data Science for their guidance and support.

We also acknowledge the developers and maintainers of the open-source frameworks, datasets, and tools used in this project.

---

## ⭐ Support the Project

If you find AgriVision useful, consider giving the repository a star.

**GitHub:** https://github.com/ASHWIN07026/Agrivision

---

<p align="center">
  <strong>🌱 AgriVision — Detect • Estimate • Decide</strong>
</p>

<p align="center">
  Developed as an academic AI-Based Precision Agriculture Mini Project.
</p>

## Agriculture marketplace API

AgriVision now includes its own agriculture-only listings, expiring seller offers and nearby registered-shop API, with an integrated supplies-page panel. It does not require a data.gov.in key. See [Marketplace API setup and limitations](docs/marketplace-api.md). Real submissions are required; no products, offers or shops are fabricated.

## Semester 8 agricultural intelligence extension

The active React dashboard retains the original navigation and styling. Its additional cards expose weather, soil guidance, a crop calendar, published market comparisons and shared local activity. The disease panel includes mask proposals, area calculation and an optional model explanation.

```mermaid
flowchart LR
  UI[React and Vite dashboard] --> API[FastAPI]
  API --> ML[Existing LiteRT and yield models]
  API --> DB[Local SQLite history]
  API --> Weather[Open-Meteo]
  API --> Market[AGMARKNET via data.gov.in]
  API --> Guidance[Rule-based crop guidance]
```

### Local setup

Use Python 3.12 and Node 22. From the repository root in PowerShell

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-deploy.txt httpx
.\.venv\Scripts\python.exe scripts/download_leaf_validator.py
Set-Location backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

In a second terminal from the repository root

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the Vite address shown in the terminal. The Vite proxy forwards API requests to port 8000. FastAPI serves its interactive API documentation at /docs. The validator download requires access to the public artifact URL in models/validation/metadata.json.

### Configuration

Copy .env.example to .env for reference and set variables in the backend process environment before starting it. The application does not automatically load this file.

- DATA_GOV_IN_API_KEY enables published AGMARKNET records. Obtain a key from data.gov.in with access to the configured resource.
- GEOAPIFY_API_KEY enables existing mapped shop lookup.
- AGRI_CROP_PROFILE_PATH optionally selects a locally calibrated JSON crop profile file.
- AGRI_HISTORY_DB optionally selects the SQLite file. The default is backend/history.sqlite3.
- AGRI_HEAT_C and AGRI_HEAVY_RAIN_MM configure indicative daily alert thresholds, defaulting to 38 °C and 50 mm.
- Open-Meteo requires no key for eligible non-commercial use. Check its usage terms before commercial deployment.
- Existing marketplace configuration remains as documented in docs/marketplace-api.md.

History is shared by everyone using the same instance. Only selected result fields are stored, without uploaded images or location inputs. The SQLite history table has id, kind, result JSON text and created_at columns. It is created on first access. Render free instances have ephemeral storage, so history can disappear after restarts. Configure durable storage or a suitable database before relying on retention.

### Additional API routes

| Method | Route | Input and result |
| --- | --- | --- |
| POST | /api/soil/recommend | JSON soil_type, ph, nitrogen, phosphorus, potassium and optional rainfall_mm, temperature_c, location. Returns three rule-based rankings. Nutrients use mg/kg. |
| GET | /api/weather/forecast | location query. Returns current conditions, seven daily forecasts and indicative alerts. |
| GET | /api/crop-calendar | crop, location, planting_date and optional duration in days. Returns approximate stages. |
| GET | /api/market/trends | crop and optional state, district, market. Compares available published observations by market and variety. |
| GET | /api/dashboard/summary | Recent shared local results and availability. |
| POST | /api/disease/segment | Multipart file. Returns proposed leaf and discoloration masks for manual review when possible. |
| POST | /api/disease/severity | Multipart leaf_mask and affected_mask PNGs. Returns affected area percentage and illustrative category. |
| POST | /api/disease/explain | Multipart file. Returns an occlusion sensitivity overlay from the existing LiteRT classifier. |

Existing disease, yield, market price, marketplace and shop routes remain available. See /docs for request schemas.

### Interpretation and limitations

The disease classifier supports its saved PlantVillage classes. Its softmax score is not disease severity. Color proposals can include shadows, soil and natural discoloration. Correct the masks manually before calculating area. Severity categories are illustrative and lack field validation. The explanation uses occlusion sensitivity because the deployed LiteRT interpreter does not expose the gradients needed for Grad-CAM. Red indicates a score decrease when a region is obscured.

Soil rankings use indicative pH and soil-type ranges, with optional seasonal rainfall. Nutrient and temperature inputs are scored only when locally calibrated ranges are supplied. The ranking is not a trained model. Calendar dates use generic durations and should be adjusted for cultivar and local conditions. Fertilizer quantities require local soil testing and extension advice.

Published market data may contain too few dates for a trend. Price changes cannot establish demand without volume data. Selling comparisons exclude transport costs and profit. Weather alerts are planning suggestions and are not official warnings. Location search uses the first geocoding match, so check the returned country.

Useful references include [Open-Meteo forecast documentation](https://open-meteo.com/en/docs), [geocoding documentation](https://open-meteo.com/en/docs/geocoding-api), [FAO crop calendar](https://cropcalendar.apps.fao.org/) and [FAO crop water needs guidance](https://www.fao.org/4/s2022e/s2022e02.htm). The demonstration soil ranges and stage offsets are not locally validated agronomic recommendations.

### Optional local crop profiles

Set AGRI_CROP_PROFILE_PATH to a JSON file keyed by supported crop names. Each crop entry must include a source citation and may include nitrogen, phosphorus, potassium and temperature_c ranges as two-number arrays. Nutrient ranges use mg/kg and temperature uses °C. Obtain ranges from local agronomic guidance for the relevant soil test method. No nutrient targets are supplied by default.

### Verification and deployment

From backend, run `python -m unittest discover -s tests` after installing the validator and test dependency httpx. From frontend, run `npm test` and `npm run build`. The new tests include mask calculations, segmentation proposals, real classifier occlusion, soil history, calendar, weather fixtures and market comparisons.

Render uses the existing Dockerfile and render.yaml. The Docker build installs inference dependencies, downloads the verified leaf validator and builds the frontend. Configure the optional provider keys in Render environment settings. The existing readiness endpoint requires both models and the leaf validator. No deployment was performed for this extension.

See docs/functional-audit.md and docs/semester8-verification.md for findings, feature status and verification limits.

### Phase 2 quality review

See docs/phase2-quality-report.md for functional findings, test results, remaining limitations and manual verification steps. Partial local crop profile coverage is advisory. Local nutrient dimensions affect ranking only when every compared crop has a range.

Final functional checks and the remaining external requirements are recorded in docs/phase2-quality-report.md.

## Verified local setup

From the repository root, create a Python 3.12 virtual environment and install the test requirements.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements-test.txt
Set-Location frontend
npm ci
npm test
npm run build
Set-Location ..
python scripts/download_validation_fixtures.py
$env:AGRIVISION_NEGATIVE_FIXTURES = Join-Path $env:TEMP 'agrivision-validation'
Set-Location backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -v
..\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Run `npm run dev` in a separate terminal from `frontend` for the development interface. The Vite proxy forwards API requests to port 8000. For the combined production image, use the Dockerfile and its configured health endpoint `/api/ready`.

Optional provider credentials belong in server-side environment variables. Government market prices require `DATA_GOV_IN_API_KEY`, mapped shops require `GEOAPIFY_API_KEY`, and the optional assistant requires `OPENAI_API_KEY` and `OPENAI_MODEL`. Never commit their values.
