"""Agricultural guidance and forecast services for the public dashboard."""
from datetime import date, timedelta, datetime, timezone
import time
from functools import lru_cache
import json
import math
from pathlib import Path
import os
from urllib.parse import urlencode, urlsplit
from urllib.request import urlopen
from urllib.error import URLError
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field
from app.services.local_history import record_result

router = APIRouter(prefix="/api", tags=["Agricultural intelligence"])

# Indicative agronomic ranges for demonstration. NPK inputs use mg/kg.
# Actual suitability depends on cultivar, local soil tests and climate.
CROPS = {
    "Rice": {"ph": (5.5, 7.0), "soil": ("clay", "loam"), "duration": 120, "rain": (1000, 2000)},
    "Wheat": {"ph": (6.0, 7.5), "soil": ("loam", "silt"), "duration": 120, "rain": (400, 800)},
    "Maize": {"ph": (5.8, 7.5), "soil": ("loam", "silt"), "duration": 100, "rain": (500, 800)},
    "Potato": {"ph": (5.0, 6.5), "soil": ("sandy", "loam"), "duration": 100, "rain": (500, 700)},
    "Tomato": {"ph": (6.0, 7.0), "soil": ("loam", "sandy"), "duration": 100, "rain": (400, 700)},
    "Onion": {"ph": (6.0, 7.0), "soil": ("loam", "sandy"), "duration": 120, "rain": (350, 600)},
}
SOILS = ("clay", "loam", "sandy", "silt", "other")

def fetched_at():
    return datetime.now(timezone.utc).isoformat()

def regional_references(state=None):
    refs = [{"name": "Government of India Soil Health Card", "url": "https://soilhealth.dac.gov.in/",
             "scope": "India", "reviewed_on": "2026-12-18"}]
    if state and state.strip().casefold() in {"tamil nadu", "tamilnadu"}:
        refs.append({"name": "TNAU Agritech crop selection", "url": "https://www.agritech.tnau.ac.in/agriculture/agri_cropselect.html",
                     "scope": "Tamil Nadu", "reviewed_on": "2026-12-18"})
    return refs

class SoilInput(BaseModel):
    soil_type: str
    ph: float = Field(ge=0, le=14, allow_inf_nan=False)
    nitrogen: float = Field(ge=0, le=10000, allow_inf_nan=False)
    phosphorus: float = Field(ge=0, le=10000, allow_inf_nan=False)
    potassium: float = Field(ge=0, le=10000, allow_inf_nan=False)
    rainfall_mm: float | None = Field(default=None, ge=0, le=20000, allow_inf_nan=False)
    temperature_c: float | None = Field(default=None, ge=-60, le=60, allow_inf_nan=False)
    location: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)

def local_crop_ranges():
    """Read optional, locally calibrated ranges supplied by the project operator."""
    path = os.getenv("AGRI_CROP_PROFILE_PATH")
    if not path:
        return {}
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError()
        allowed = {"nitrogen", "phosphorus", "potassium", "temperature_c"}
        for crop, profile in data.items():
            if crop not in CROPS or not isinstance(profile, dict) or not profile.get("source"):
                raise ValueError()
            for key, bounds in profile.items():
                if key == "source":
                    continue
                if key not in allowed or not isinstance(bounds, list) or len(bounds) != 2:
                    raise ValueError()
                if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in bounds) or bounds[0] >= bounds[1]:
                    raise ValueError()
        return data
    except (OSError, ValueError, TypeError) as exc:
        raise HTTPException(503, "Local crop profiles are unavailable or invalid.") from exc

@router.post("/soil/recommend")
def recommend_soil(body: SoilInput):
    soil = body.soil_type.strip().lower()
    if soil not in SOILS:
        raise HTTPException(422, "Choose clay, loam, sandy, silt or other.")
    results = []
    local_ranges = local_crop_ranges()
    fields = ("nitrogen", "phosphorus", "potassium", "temperature_c")
    # Compare crops on the same dimensions when local coverage is incomplete.
    scored_fields = [field for field in fields
                     if all(field in local_ranges.get(crop, {}) for crop in CROPS)
                     and getattr(body, field) is not None]
    for crop, profile in CROPS.items():
        low, high = profile["ph"]
        ph_fit = max(0.0, 1 - max(low - body.ph, body.ph - high, 0) / 3)
        soil_fit = 1.0 if soil in profile["soil"] else 0.4
        components = [(0.6, ph_fit), (0.4, soil_fit)]
        reasons = [f"Indicative pH range {low}–{high}", f"Preferred soils: {', '.join(profile['soil'])}"]
        if body.rainfall_mm is not None:
            rlow, rhigh = profile["rain"]
            rain_fit = max(0.0, 1 - max(rlow - body.rainfall_mm, body.rainfall_mm - rhigh, 0) / max(rhigh, 1))
            components.append((0.3, rain_fit))
            reasons.append(f"Indicative seasonal rainfall {rlow}–{rhigh} mm")
        local = local_ranges.get(crop, {})
        for field in fields:
            value = getattr(body, field)
            if field not in local or value is None:
                continue
            low_value, high_value = local[field]
            distance = max(low_value - value, value - high_value, 0)
            fit = max(0.0, 1 - distance / (high_value - low_value))
            if field in scored_fields:
                components.append((0.15, fit))
                reasons.append(f"{field} compared with local range {low_value}–{high_value} ({local['source']})")
            else:
                reasons.append(f"{field} local range {low_value}–{high_value} ({local['source']}) is advisory only because coverage is incomplete.")
        results.append({"crop": crop, "score": round(100 * sum(w * v for w, v in components) / sum(w for w, _ in components)),
                        "reasons": reasons, "soil_conditions": {"ph": [low, high], "soil_types": profile["soil"]}})
    results.sort(key=lambda item: (-item["score"], item["crop"]))
    saved = record_result("soil", {"recommendations": [{"crop": r["crop"], "score": r["score"]} for r in results[:3]]})
    return {"method": "rule_based", "recommendations": results[:3], "history_saved": saved,
            "references": regional_references(body.state), "calibration_scope": "Operator profiles only; location does not select calibrated ranges.",
            "generated_at": fetched_at(),
            "profile_coverage": {crop: [field for field in fields if field in local_ranges.get(crop, {})] for crop in CROPS},
            "scored_local_fields": scored_fields,
            "limitations": "Indicative ranking using pH, soil type and optional seasonal rainfall. NPK and temperature are scored only when local ranges cover every compared crop. Partial ranges are advisory. Confirm with a local agronomist.",
            "suggestions": ["Use a local soil test and extension guidance before applying fertilizer.",
                            "Check drainage and organic matter before planting."]}

def _fetch_json(url, params):
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.netloc not in {'geocoding-api.open-meteo.com', 'api.open-meteo.com'}:
        raise HTTPException(503, "Weather service configuration is invalid.")
    try:
        # HTTPS host allowlist is checked above.
        with urlopen(url + "?" + urlencode(params), timeout=8) as response:  # nosec B310
            data = response.read(2_000_001)
        if len(data) > 2_000_000:
            raise ValueError("Response too large")
        payload = json.loads(data)
        if not isinstance(payload, dict):
            raise ValueError("Invalid provider response")
        return payload
    except (URLError, TimeoutError, ValueError, OSError) as exc:
        raise HTTPException(503, "Weather service unavailable. Please try again later.") from exc

def _geocode(location):
    return _cached_geocode(location, int(time.time() // 21600))

@lru_cache(maxsize=128)
def _cached_geocode(location, time_bucket):
    payload = _fetch_json("https://geocoding-api.open-meteo.com/v1/search",
                          {"name": location, "count": 1, "language": "en", "format": "json"})
    matches = payload.get("results") or []
    if not isinstance(matches, list):
        raise HTTPException(503, "Location service returned an invalid response.")
    if not matches:
        raise HTTPException(404, "Location not found. Try a nearby town or city.")
    place = matches[0]
    if not isinstance(place, dict) or not all(isinstance(place.get(k), (int, float)) and math.isfinite(place[k])
                                               for k in ("latitude", "longitude")):
        raise HTTPException(503, "Location service returned invalid coordinates.")
    if not (-90 <= place['latitude'] <= 90 and -180 <= place['longitude'] <= 180):
        raise HTTPException(503, "Location service returned invalid coordinates.")
    return place

def alert_thresholds():
    try:
        rain = float(os.getenv("AGRI_HEAVY_RAIN_MM", "50"))
        heat = float(os.getenv("AGRI_HEAT_C", "38"))
        wind = float(os.getenv("AGRI_HIGH_WIND_KMH", "40"))
        if not math.isfinite(rain) or not math.isfinite(heat) or not math.isfinite(wind) or rain <= 0 or wind <= 0 or not -60 <= heat <= 60:
            raise ValueError()
        return {"heavy_rain_mm": rain, "heat_c": heat, "high_wind_kmh": wind}
    except ValueError:
        raise HTTPException(503, "Weather alert thresholds are not configured correctly.") from None

def weather_description(code):
    if code is None:
        return "Conditions unavailable"
    if code == 0:
        return "Clear sky"
    if code in (1, 2, 3):
        return "Partly cloudy or overcast"
    if code in (45, 48):
        return "Fog"
    if code in (51, 53, 55, 56, 57):
        return "Drizzle"
    if code in (61, 63, 65, 66, 67, 80, 81, 82):
        return "Rain"
    if code in (71, 73, 75, 77, 85, 86):
        return "Snow"
    if code in (95, 96, 99):
        return "Thunderstorm"
    return "Conditions unavailable"

def weather_alerts(daily):
    alerts = []
    thresholds = alert_thresholds()
    rain = daily.get("precipitation_sum") or []
    heat = daily.get("temperature_2m_max") or []
    wind = daily.get("wind_speed_10m_max") or []
    codes = daily.get("weather_code") or []
    if not all(isinstance(values, list) for values in (daily.get("time") or [], rain, heat, wind, codes)):
        raise HTTPException(503, "Weather service returned an invalid forecast.")
    for i, day in enumerate(daily.get("time") or []):
        for values, threshold, level, reason, precaution in (
            (rain, thresholds['heavy_rain_mm'], "high", "Heavy rainfall forecast", "Check drainage and postpone field work if soil is saturated."),
            (heat, thresholds['heat_c'], "high", "High temperature forecast", "Check crop moisture and plan work during cooler hours."),
            (wind, thresholds['high_wind_kmh'], "medium", "High wind forecast", "Secure crop supports and postpone spraying during strong winds."),
        ):
            if i < len(values) and isinstance(values[i], (float, int)) and not isinstance(values[i], bool) and values[i] >= threshold:
                alerts.append({"date": day, "level": level, "reason": reason, "precaution": precaution})
        if i < len(codes) and codes[i] in (95, 96, 99):
            alerts.append({
                "date": day, "level": "high", "reason": "Thunderstorm risk forecast",
                "precaution": "Avoid open fields and postpone spraying or irrigation work during thunderstorms.",
            })
    return alerts

@router.get("/weather/forecast")
def forecast(location: str = Query(min_length=2, max_length=100)):
    place = _geocode(location.strip())
    payload = _fetch_json("https://api.open-meteo.com/v1/forecast", {
        "latitude": place["latitude"], "longitude": place["longitude"],
        "current": "temperature_2m,relative_humidity_2m,precipitation,rain,weather_code",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,rain_sum,precipitation_probability_max,wind_speed_10m_max,weather_code",
        "timezone": "auto", "forecast_days": 7})
    daily = payload.get("daily") or {}
    if not isinstance(daily, dict):
        raise HTTPException(503, "Weather service returned an invalid forecast.")
    current = payload.get("current")
    if isinstance(current, dict):
        current["conditions"] = weather_description(current.get("weather_code"))
    return {"location": place.get("name"), "country": place.get("country"), "current": current,
            "daily": daily, "alerts": weather_alerts(daily), "source": "Open-Meteo",
            "source_url": "https://open-meteo.com/en/docs", "fetched_at": fetched_at(),
            "notice": "Indicative farm precautions, not official disaster warnings.",
            "thresholds": alert_thresholds()}

@router.get("/crop-calendar")
def crop_calendar(crop: str, planting_date: date, location: str = Query(min_length=2, max_length=100),
                  duration: int | None = Query(default=None, ge=30, le=365)):
    name = next((c for c in CROPS if c.lower() == crop.strip().lower()), None)
    if name is None:
        raise HTTPException(422, "Choose a supported crop.")
    days = duration or CROPS[name]["duration"]
    stages = [
        (-14, "Land preparation", "Prepare drainage and check soil test results."),
        (0, "Sowing / planting", "Use locally recommended planting depth and spacing."),
        (max(1, round(days * .08)), "Germination", "Check emergence and moisture."),
        (max(2, round(days * .20)), "Irrigation and nutrition review", "Check soil moisture and follow locally calibrated nutrient advice."),
        (max(3, round(days * .45)), "Vegetative growth", "Monitor crop growth, weeds, pests and disease."),
        (max(4, round(days * .70)), "Flowering / development", "Monitor stress and pest pressure."),
        (days, "Expected harvest window", "Check maturity locally before harvesting."),
    ]
    try:
        scheduled = [{"date": str(planting_date + timedelta(days=offset)), "stage": title, "guidance": guidance}
                     for offset, title, guidance in stages]
    except OverflowError:
        raise HTTPException(422, "Planting date is outside the supported calendar range.") from None
    return {"crop": name, "location": location, "duration_days": days,
            "stages": scheduled, "generated_at": fetched_at(),
            "notice": "Approximate planning dates based on a generic duration. Local climate and cultivar can change timing.",
            "supported_crops": list(CROPS)}
