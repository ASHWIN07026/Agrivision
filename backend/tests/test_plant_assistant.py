import io
import json
import os
import unittest
from unittest.mock import patch
from urllib.error import HTTPError, URLError
from fastapi.testclient import TestClient
from app.main import app

class PlantAssistantTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)
        provider = patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'openai'})
        provider.start()
        self.addCleanup(provider.stop)
        budget = patch('app.api.plant_assistant.check_budget')
        budget.start()
        self.addCleanup(budget.stop)

    def test_missing_configuration(self):
        with patch.dict(os.environ, {'OPENAI_API_KEY':'','OPENAI_MODEL':''}):
            status = self.client.get('/api/assistant/status').json()
            self.assertFalse(status['configured'])
            self.assertEqual(status['reason'], 'api_key_missing')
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

    def test_configured_status_requires_both_settings(self):
        for key, model, expected in [('test', 'test-model', True), ('test', '', False), ('', 'test-model', False)]:
            with patch.dict(os.environ, {'OPENAI_API_KEY':key, 'OPENAI_MODEL':model}):
                status = self.client.get('/api/assistant/status').json()
                self.assertEqual(status['configured'], expected)
                self.assertEqual(status['provider'], 'openai')
                self.assertEqual(status['reason'], 'configuration_complete' if expected else ('model_missing' if key else 'api_key_missing'))

    def test_status_reports_unrecognized_provider_without_secret_values(self):
        with patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'unexpected-provider'}):
            status = self.client.get('/api/assistant/status').json()
        self.assertEqual(status, {
            'configured': False,
            'provider': 'unconfigured',
            'reason': 'provider_not_configured',
        })

    def test_groq_request_and_response(self):
        raw = json.dumps({'choices':[{'message':{'content':'Check soil moisture.'}}]}).encode()
        with patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'groq', 'GROQ_API_KEY':'test-key', 'GROQ_MODEL':''}), patch('app.api.plant_assistant.urlopen', return_value=io.BytesIO(raw)) as fetch:
            status = self.client.get('/api/assistant/status').json()
            self.assertEqual(status, {'configured':True, 'provider':'groq', 'reason':'configuration_complete'})
            r = self.client.post('/api/assistant/chat', json={'language':'ta','messages':[{'role':'user','content':'question'}]})
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.json()['answer'], 'Check soil moisture.')
            request = fetch.call_args.args[0]
            self.assertEqual(request.full_url, 'https://api.groq.com/openai/v1/chat/completions')
            self.assertEqual(request.get_header('User-agent'), 'AgriVision/1.0')
            self.assertEqual(request.get_header('Authorization'), 'Bearer test-key')
            payload = json.loads(request.data)
            self.assertEqual(payload['model'], 'openai/gpt-oss-20b')
            self.assertIn('Tamil', payload['messages'][0]['content'])
            self.assertFalse(payload['include_reasoning'])
            fetch.assert_called_once()

    def test_transcribe_endpoint_is_removed(self):
        with patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'groq','GROQ_API_KEY':'test-key'}), patch(
            'app.api.plant_assistant.urlopen'
        ) as fetch:
            response = self.client.post(
                '/api/assistant/transcribe',
                files={'file':('question.webm', b'audio', 'audio/webm')},
            )
        self.assertEqual(response.status_code, 404)
        fetch.assert_not_called()

    def test_groq_missing_key_never_falls_back_to_openai(self):
        with patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'groq','GROQ_API_KEY':'','OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen') as fetch:
            self.assertEqual(
                self.client.get('/api/assistant/status').json(),
                {'configured':False,'provider':'groq','reason':'api_key_missing'},
            )
            r = self.client.post('/api/assistant/chat', json={'messages':[{'role':'user','content':'question'}]})
            self.assertEqual(r.status_code, 503)
            fetch.assert_not_called()

    def test_groq_invalid_response_is_sanitized(self):
        for raw in [b'{"choices":[]}', b'{"choices":[{"message":{"content":null}}]}', b'not json']:
            with self.subTest(raw=raw), patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'groq','GROQ_API_KEY':'test'}), patch('app.api.plant_assistant.urlopen', return_value=io.BytesIO(raw)):
                r = self.client.post('/api/assistant/chat', json={'messages':[{'role':'user','content':'question'}]})
                self.assertEqual(r.status_code, 503)

    def test_provider_errors_are_classified_without_secrets(self):
        cases = [
            (HTTPError('https://example.com', 429, 'private', {}, None), 429),
            (HTTPError('https://example.com', 401, 'private', {}, None), 503),
            (TimeoutError('private'), 504),
            (URLError(TimeoutError('private')), 504),
            (URLError('private'), 503),
        ]
        for error, expected in cases:
            with self.subTest(error=type(error).__name__), patch.dict(os.environ, {'OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen', side_effect=error), patch('app.api.plant_assistant.check_budget'):
                r = self.client.post('/api/assistant/chat', json={'language':'en','messages':[{'role':'user','content':'question'}]})
                self.assertEqual(r.status_code, expected)
                self.assertNotIn('private', r.text)

    def test_groq_provider_errors_have_safe_actionable_codes(self):
        cases = [
            (401, 503, 'assistant_provider_authentication_failed'),
            (403, 503, 'assistant_provider_permission_denied'),
            (429, 429, 'assistant_provider_rate_limited'),
            (500, 503, 'assistant_provider_unavailable'),
        ]
        for provider_status, expected_status, expected_code in cases:
            error = HTTPError('https://api.groq.com/openai/v1/chat/completions',
                              provider_status, 'private-provider-body', {}, None)
            with self.subTest(provider_status=provider_status), patch.dict(
                os.environ, {'AI_ASSISTANT_PROVIDER':'groq','GROQ_API_KEY':'test-key','GROQ_MODEL':'openai/gpt-oss-20b'}
            ), patch('app.api.plant_assistant.urlopen', side_effect=error):
                response = self.client.post('/api/assistant/chat', json={
                    'language':'en','messages':[{'role':'user','content':'question'}],
                })
            self.assertEqual(response.status_code, expected_status)
            self.assertEqual(response.json()['detail']['code'], expected_code)
            self.assertNotIn('private-provider-body', response.text)

    def test_groq_network_error_has_safe_actionable_code(self):
        with patch.dict(os.environ, {'AI_ASSISTANT_PROVIDER':'groq','GROQ_API_KEY':'test-key'}), patch(
            'app.api.plant_assistant.urlopen', side_effect=URLError('private-network-detail')
        ):
            response = self.client.post('/api/assistant/chat', json={
                'language':'en','messages':[{'role':'user','content':'question'}],
            })
        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json()['detail']['code'], 'assistant_provider_network_error')
        self.assertNotIn('private-network-detail', response.text)

    def test_invalid_provider_payloads_do_not_become_answers(self):
        for raw in [b'not json', b'null', b'[]', b'{"output":null}', b'{"output":[{"type":"message","content":null}]}', b'{"output":[]}']:
            with self.subTest(raw=raw), patch.dict(os.environ, {'OPENAI_API_KEY':'test','OPENAI_MODEL':'test-model'}), patch('app.api.plant_assistant.urlopen', return_value=io.BytesIO(raw)), patch('app.api.plant_assistant.check_budget'):
                r = self.client.post('/api/assistant/chat', json={'language':'en','messages':[{'role':'user','content':'question'}]})
                self.assertEqual(r.status_code, 503)
