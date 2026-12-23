import test from 'node:test';
import assert from 'node:assert/strict';
import { marketErrorMessage } from '../src/utils/marketErrors.js';
import { languages } from '../src/i18n/farmTranslations.js';

test('market errors distinguish authentication, rate limits and invalid responses in every language', () => {
  for (const language of languages) {
    const messages = ['market_api_authentication_failed', 'market_api_rate_limited', 'market_api_invalid_response']
      .map(code => marketErrorMessage(code, language));
    assert.equal(new Set(messages).size, 3);
    assert.ok(messages.every(Boolean));
    assert.equal(marketErrorMessage('untrusted provider text', language), null);
  }
});
