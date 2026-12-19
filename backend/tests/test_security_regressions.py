import io
import json
import os
import unittest
from unittest.mock import patch

from PIL import Image
from app.services.image_validation import _pixels
from app.services.market_service import get_market_price
from app.services.agricultural_intelligence import _fetch_json
from fastapi import HTTPException


class SecurityRegressionTests(unittest.TestCase):
    def test_extreme_aspect_ratio_has_bounded_preprocessing(self):
        pixels = _pixels(Image.new('RGB', (64000, 64), 'green'))
        self.assertEqual(pixels.shape, (1, 3, 224, 224))

    def test_provider_filter_is_verified_locally(self):
        base = dict(commodity='Tomato', state='Tamil Nadu', district='Coimbatore',
                    market='Pollachi', arrival_date='17/06/2026',
                    min_price='100', max_price='300', modal_price='200')
        records = [base, {**base, 'commodity':'Potato'}, {**base, 'state':'Other'},
                   {**base, 'arrival_date':'18/06/2026'}]
        with patch.dict(os.environ, {'DATA_GOV_IN_API_KEY':'test'}), patch(
            'app.services.market_service.urlopen', return_value=io.BytesIO(json.dumps({'records':records}).encode())
        ):
            result = get_market_price('Tomato', state='Tamil Nadu', observed_date='2026-06-17')
        self.assertEqual(len(result['records']), 1)

    def test_weather_rejects_unapproved_hosts(self):
        with self.assertRaises(HTTPException), patch('app.services.agricultural_intelligence.urlopen') as fetch:
            _fetch_json('file:///etc/passwd', {})
        fetch.assert_not_called()
