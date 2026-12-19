import io
import os
import unittest
from unittest.mock import patch
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app
from app.services.agricultural_intelligence import CROPS
from app.services.market_analysis import analyze_market

def png(values, size=(10, 10)):
    image = Image.new("L", size)
    image.putdata(values)
    stream = io.BytesIO()
    image.save(stream, format="PNG")
    return stream.getvalue()

class PhaseTwoCases(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_area_percentages(self):
        leaf = png([255] * 100)
        for count in (0, 1, 9, 10, 29, 30, 59, 60, 99, 100):
            with self.subTest(count=count):
                affected = png([255] * count + [0] * (100-count))
                r = self.client.post("/api/disease/severity", files={
                    "leaf_mask": ("leaf.png", leaf, "image/png"),
                    "affected_mask": ("affected.png", affected, "image/png")})
                self.assertEqual(r.status_code, 200)
                self.assertEqual(r.json()["severity_percent"], count)
                self.assertEqual(r.json()["remaining_leaf_percent"], 100-count)

    def test_mask_and_proposal_failures(self):
        full = png([255] * 100)
        empty = png([0] * 100)
        partial = png([255] * 50 + [0] * 50)
        for leaf, affected in [(empty, empty), (partial, full), (full, png([0]*4, (2,2))), (b"bad", full)]:
            r = self.client.post("/api/disease/severity", files={
                "leaf_mask": ("leaf.png", leaf, "image/png"),
                "affected_mask": ("affected.png", affected, "image/png")})
            self.assertEqual(r.status_code, 422)
        r = self.client.post("/api/disease/segment", files={"file": ("empty.png", empty, "image/png")})
        self.assertEqual(r.json()["status"], "unavailable")
        self.assertEqual(self.client.post("/api/disease/segment", files={"file": ("bad.png", b"bad", "image/png")}).status_code, 422)

    def test_all_crop_ph_ranges_rank_consistently(self):
        with patch.dict(os.environ, {"AGRI_CROP_PROFILE_PATH": ""}), patch(
                "app.services.agricultural_intelligence.record_result", return_value=True):
            for crop, profile in CROPS.items():
                ph = sum(profile["ph"]) / 2
                for soil in profile["soil"]:
                    with self.subTest(crop=crop, soil=soil):
                        body = {"soil_type": soil, "ph": ph, "nitrogen": 10, "phosphorus": 10, "potassium": 10}
                        r = self.client.post("/api/soil/recommend", json=body)
                        self.assertEqual(r.status_code, 200)
                        self.assertEqual(r.json()["scored_local_fields"], [])
                        scores = [x["score"] for x in r.json()["recommendations"]]
                        self.assertEqual(scores, sorted(scores, reverse=True))
                        self.assertEqual(scores[0], 100)

    def test_soil_invalid_values(self):
        base = {"soil_type": "loam", "ph": 6.5, "nitrogen": 10, "phosphorus": 10, "potassium": 10}
        for change in ({"ph": -1}, {"ph": 15}, {"nitrogen": -1}, {"phosphorus": 10001},
                       {"potassium": "unknown"}, {"soil_type": "unknown"}, {"rainfall_mm": -1}, {"temperature_c": 61}):
            with self.subTest(change=change):
                self.assertEqual(self.client.post("/api/soil/recommend", json={**base, **change}).status_code, 422)

    def test_same_date_formats_do_not_make_a_trend(self):
        records = [{"state": "S", "district": "D", "market": "M", "variety": None,
                    "arrival_date": d, "modal_price": p} for d,p in [("01/01/2026", 100), ("2026-01-01", 120)]]
        with patch("app.services.market_analysis.get_market_price", return_value={"status": "ok", "source": "fixture", "records": records}):
            result = analyze_market("Rice")
        self.assertEqual(result["comparisons"][0]["trend"], "insufficient_data")
        self.assertIsNone(result["comparisons"][0]["change_inr_per_quintal"])

if __name__ == "__main__":
    unittest.main()
