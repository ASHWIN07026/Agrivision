import io
import json
import os
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient
from app.main import app

class PlantAssistantTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_missing_configuration(self):
        with patch.dict(os.environ, {'OPENAI_API_KEY':'','OPENAI_MODEL':''}):
            self.assertFalse(self.client.get('/api/assistant/status').json()['configured'])
            r=self.client.post('/api/assistant/chat',json={'language':'ta','messages':[{'role':'user','content':'வாடுதல்'}]})
            self.assertEqual(r.status_code,503)

    def test_invalid_language_rejected(self):
        with patch.dict(os.environ, {'OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen') as fetch:
            r=self.client.post('/api/assistant/chat',json={'language':'xx','messages':[{'role':'user','content':'hello'}]})
            self.assertEqual(r.status_code,422)
            fetch.assert_not_called()

    def test_response_and_language(self):
        raw=json.dumps({'output':[{'type':'message','content':[{'type':'output_text','text':'Check moisture.'}]}]}).encode()
        with patch.dict(os.environ, {'OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen',return_value=io.BytesIO(raw)) as fetch:
            r=self.client.post('/api/assistant/chat',json={'language':'ta','messages':[{'role':'user','content':'question'}]})
        self.assertEqual(r.json()['answer'],'Check moisture.')
        payload=json.loads(fetch.call_args.args[0].data)
        self.assertIn('Tamil',payload['instructions'])
        self.assertFalse(payload['store'])

    def test_provider_failure_is_sanitized(self):
        with patch.dict(os.environ, {'OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen',side_effect=OSError('private')):
            r=self.client.post('/api/assistant/chat',json={'language':'en','messages':[{'role':'user','content':'question'}]})
        self.assertEqual(r.status_code,503)
        self.assertNotIn('private',r.text)
