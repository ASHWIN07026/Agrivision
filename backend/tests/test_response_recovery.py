import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app

class ResponseRecoveryTests(unittest.TestCase):
    def test_screenshot_yield_inputs_return_json(self):
        with TestClient(app) as client:
            response = client.post('/api/yield/predict', data={
                'country': 'India', 'crop': 'Rice', 'year': '2012'
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()['status'], 'ok')
        self.assertGreater(response.json()['expected_yield_kg_per_hectare'], 0)

    def test_unexpected_failure_has_safe_json_response(self):
        with patch('app.main.get_yield_metadata', side_effect=RuntimeError('private-value')):
            with TestClient(app, raise_server_exceptions=False) as client:
                response = client.post('/api/yield/predict', data={
                    'country': 'India', 'crop': 'Rice', 'year': '2012'
                })
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json()['code'], 'internal_error')
        self.assertNotIn('private-value', response.text)
