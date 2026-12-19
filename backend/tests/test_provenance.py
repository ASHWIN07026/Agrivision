import unittest
from datetime import datetime
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app
from app.services.agricultural_intelligence import regional_references

class ProvenanceTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_regional_reference_scope(self):
        self.assertEqual(len(regional_references('Unknown')), 1)
        refs = regional_references('Tamil Nadu')
        self.assertEqual(refs[1]['scope'], 'Tamil Nadu')
        self.assertTrue(all(r['url'].startswith('https://') for r in refs))

    def test_soil_metadata_does_not_claim_local_calibration(self):
        r = self.client.post('/api/soil/recommend', json={'soil_type':'loam','ph':6.5,
            'nitrogen':50,'phosphorus':50,'potassium':50,'state':'Tamil Nadu'})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()['references']), 2)
        self.assertIsNotNone(datetime.fromisoformat(r.json()['generated_at']).tzinfo)
        self.assertIn('does not select', r.json()['calibration_scope'])

    def test_weather_metadata_and_failure(self):
        with patch('app.services.agricultural_intelligence._geocode', return_value={'latitude':1,'longitude':2,'name':'Test'}), patch(
            'app.services.agricultural_intelligence._fetch_json', return_value={'current':{'weather_code':0},'daily':{}}):
            r = self.client.get('/api/weather/forecast?location=Test')
        self.assertEqual(r.json()['source'], 'Open-Meteo')
        self.assertIsNotNone(datetime.fromisoformat(r.json()['fetched_at']).tzinfo)
        with patch('app.services.agricultural_intelligence.urlopen', side_effect=OSError('private')):
            r = self.client.get('/api/weather/forecast?location=UncachedTest')
        self.assertEqual(r.status_code, 503)
        self.assertNotIn('private', r.text)

    def test_calendar_overflow_is_validation_error(self):
        r=self.client.get('/api/crop-calendar?crop=Rice&planting_date=9999-12-31&location=Test')
        self.assertEqual(r.status_code,422)
