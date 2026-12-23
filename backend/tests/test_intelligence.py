import io
import os
import tempfile
import unittest
from unittest.mock import patch
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app
from app.services.agricultural_intelligence import weather_alerts, weather_description
from app.services.market_analysis import analyze_market
from app.services.local_history import record_result, recent_results

def mask(values):
    image = Image.new("L", (2, 2))
    image.putdata(values)
    data = io.BytesIO()
    image.save(data, format="PNG")
    return data.getvalue()

class IntelligenceTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.env = patch.dict(os.environ, {"AGRI_HISTORY_DB": os.path.join(self.temp.name, "history.db")})
        self.env.start()
        self.client = TestClient(app)

    def tearDown(self):
        self.env.stop()
        self.temp.cleanup()

    def test_soil_and_history(self):
        response = self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 6.5,
            "nitrogen": 20, "phosphorus": 10, "potassium": 30})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["method"], "rule_based")
        self.assertEqual(len(response.json()["recommendations"]), 3)
        self.assertEqual(recent_results()["results"][0]["kind"], "soil")
        self.assertEqual(self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 20}).status_code, 422)

    def test_known_mask_geometry(self):
        # Manually counted fixture: 4 x 4 leaf, 2 x 2 affected region.
        leaf_rows = ["000000", "011110", "011110", "011110", "011110", "000000"]
        affected_rows = ["000000", "011000", "011000", "000000", "000000", "000000"]
        def png(rows):
            image = Image.new("L", (6, 6))
            image.putdata([255 if pixel == "1" else 0 for row in rows for pixel in row])
            stream = io.BytesIO()
            image.save(stream, format="PNG")
            return stream.getvalue()
        response = self.client.post("/api/disease/severity", files={
            "leaf_mask": ("leaf.png", png(leaf_rows), "image/png"),
            "affected_mask": ("affected.png", png(affected_rows), "image/png")})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["severity_percent"], 25.0)
        self.assertEqual(response.json()["remaining_leaf_percent"], 75.0)

    def test_existing_classifier_with_screening_stub(self):
        from pathlib import Path
        root = Path(__file__).resolve().parents[2]
        samples = [("tomato", "tomato_healthy.jpg", "Tomato___healthy"),
                   ("potato", "potato_early_blight.jpg", "Potato___Early_blight"),
                   ("pepper", "pepper_bacterial_spot.jpg", "Pepper,_bell___Bacterial_spot")]
        with patch("app.main.validate_leaf_candidate", return_value=None):
            for crop, name, expected in samples:
                with self.subTest(crop=crop):
                    r = self.client.post("/api/disease/predict", data={"crop": crop},
                        files={"file": (name, (root / "samples" / name).read_bytes(), "image/jpeg")})
                    self.assertEqual(r.status_code, 200, r.text)
                    self.assertEqual(r.json()["disease"], expected)

    def test_explanation_uses_classifier_interventions(self):
        from pathlib import Path
        import numpy as np
        from app.ml.model_loader import get_disease_model
        sample = Path(__file__).resolve().parents[2] / "samples" / "tomato_healthy.jpg"
        actual = get_disease_model()
        inputs, outputs = [], []
        class ObservedModel:
            def predict(self, x):
                inputs.append(x.copy())
                result = actual.predict(x)
                outputs.append(result.copy())
                return result
        with patch("app.api.explanation.get_disease_model", return_value=ObservedModel()), patch(
                "app.api.explanation.validate_leaf_candidate", return_value=None):
            response = self.client.post("/api/disease/explain", files={"file": ("leaf.jpg", sample.read_bytes(), "image/jpeg")})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(inputs), 17)
        index = int(np.argmax(outputs[0][0]))
        self.assertTrue(any(float(o[0][index]) < float(outputs[0][0][index]) for o in outputs[1:]))
        self.assertTrue(all(not np.array_equal(inputs[0], x) for x in inputs[1:]))
        self.assertTrue(response.json()["heatmap"].startswith("data:image/png;base64,"))

    def test_history_reopens_and_reports_unavailable(self):
        from app.services.local_history import record_result, recent_results
        self.assertTrue(record_result("yield", {"crop": "Rice"}))
        self.assertEqual(recent_results()["results"][0]["result"]["crop"], "Rice")
        with patch.dict(os.environ, {"AGRI_HISTORY_DB": self.temp.name}):
            self.assertFalse(record_result("yield", {"crop": "Rice"}))
            self.assertFalse(recent_results()["available"])

    def test_local_nutrient_profile(self):
        import json
        path = os.path.join(self.temp.name, "profiles.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"Maize": {"source": "test fixture", "nitrogen": [10, 30]}}, f)
        with patch.dict(os.environ, {"AGRI_CROP_PROFILE_PATH": path}):
            response = self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 6.5,
                "nitrogen": 20, "phosphorus": 10, "potassium": 30})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["scored_local_fields"], [])
        self.assertIn("nitrogen", response.json()["profile_coverage"]["Maize"])
        self.assertTrue(any("test fixture" in reason for item in response.json()["recommendations"] for reason in item["reasons"]))

    def test_complete_profile_coverage_and_save_failure(self):
        import json
        from app.services.agricultural_intelligence import CROPS
        path = os.path.join(self.temp.name, "complete.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({crop: {"source": "fixture", "nitrogen": [10, 30]} for crop in CROPS}, f)
        with patch.dict(os.environ, {"AGRI_CROP_PROFILE_PATH": path}), patch(
                "app.services.agricultural_intelligence.record_result", return_value=False):
            response = self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 6.5,
                "nitrogen": 20, "phosphorus": 10, "potassium": 30})
        self.assertEqual(response.json()["scored_local_fields"], ["nitrogen"])
        self.assertFalse(response.json()["history_saved"])

    def test_masks(self):
        files = {"leaf_mask": ("leaf.png", mask([255, 255, 255, 255]), "image/png"),
                 "affected_mask": ("affected.png", mask([255, 0, 0, 0]), "image/png")}
        result = self.client.post("/api/disease/severity", files=files)
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json()["severity_percent"], 25)
        files["leaf_mask"] = ("leaf.png", mask([0, 0, 0, 0]), "image/png")
        self.assertEqual(self.client.post("/api/disease/severity", files=files).status_code, 422)

    def test_calendar(self):
        r = self.client.get("/api/crop-calendar", params={"crop": "Rice", "location": "Pune", "planting_date": "2026-06-01"})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["stages"][1]["date"], "2026-06-01")

    def test_weather(self):
        self.assertEqual(weather_description(95), "Thunderstorm")
        with patch("app.services.agricultural_intelligence._geocode", return_value={"latitude": 1, "longitude": 2, "name": "Test"}), patch(
            "app.services.agricultural_intelligence._fetch_json",
            return_value={"current": {"weather_code": 0}, "daily": {"time": ["2026-01-01"], "precipitation_sum": [60], "temperature_2m_max": [40], "wind_speed_10m_max": [45], "weather_code": [95]}}):
            r = self.client.get("/api/weather/forecast?location=Test")
            self.assertEqual(r.status_code, 200)
            self.assertEqual(len(r.json()["alerts"]), 4)
            self.assertEqual(r.json()["current"]["conditions"], "Clear sky")

    def test_history_delete_and_clear(self):
        self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 6.5, "nitrogen": 50, "phosphorus": 30, "potassium": 40})
        summary = self.client.get("/api/dashboard/summary").json()
        self.assertTrue(summary["available"])
        self.assertEqual(len(summary["results"]), 1)
        item_id = summary["results"][0]["id"]
        self.assertEqual(self.client.delete(f"/api/dashboard/summary/{item_id}").status_code, 200)
        self.assertEqual(self.client.delete(f"/api/dashboard/summary/{item_id}").status_code, 404)
        self.assertEqual(self.client.get("/api/dashboard/summary").json()["results"], [])
        self.client.post("/api/soil/recommend", json={"soil_type": "loam", "ph": 6.5, "nitrogen": 50, "phosphorus": 30, "potassium": 40})
        cleared = self.client.delete("/api/dashboard/summary")
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(cleared.json()["deleted_count"], 1)

    def test_segmentation_proposal(self):
        from PIL import ImageDraw
        image = Image.new("RGB", (100, 100), "white")
        ImageDraw.Draw(image).ellipse((15, 10, 85, 90), fill=(30, 150, 40))
        stream = io.BytesIO()
        image.save(stream, format="PNG")
        response = self.client.post("/api/disease/segment", files={"file": ("leaf.png", stream.getvalue(), "image/png")})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "review_required")
        self.assertTrue(response.json()["leaf_mask"].startswith("data:image/png"))

    def test_model_explanation_with_real_classifier(self):
        from pathlib import Path
        sample = Path(__file__).resolve().parents[2] / "samples" / "tomato_healthy.jpg"
        with patch("app.api.explanation.validate_leaf_candidate", return_value=None):
            response = self.client.post("/api/disease/explain", files={"file": ("leaf.jpg", sample.read_bytes(), "image/jpeg")})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["method"], "occlusion_sensitivity")

    def test_market_comparison(self):
        records = [{"state": "S", "district": "D", "market": "M", "variety": None,
                    "arrival_date": d, "modal_price": p} for d,p in [("01/01/2026", 100), ("02/01/2026", 120)]]
        with patch("app.services.market_analysis.get_market_price", return_value={"status": "ok", "source": "fixture", "records": records}):
            result = analyze_market("rice")
        self.assertEqual(result["comparisons"][0]["trend"], "rising")
        self.assertEqual(result["comparisons"][0]["change_inr_per_quintal"], 20)

if __name__ == "__main__":
    unittest.main()
