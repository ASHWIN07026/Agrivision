import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiResponseError, apiErrorText, readJsonResponse } from '../src/utils/apiResponse.js';
import { yieldCropLabel, yieldCountryLabel } from '../src/i18n/yieldLabels.js';

test('empty, HTML and non-object responses have a safe error', async () => {
  for (const json of [
    async () => { throw new SyntaxError('Unexpected end of JSON input'); },
    async () => { throw new SyntaxError('<html>Unavailable</html>'); },
    async () => null,
    async () => [],
  ]) {
    await assert.rejects(readJsonResponse({ status: 502, json }), error => {
      assert.ok(error instanceof ApiResponseError);
      assert.equal(error.code, 'invalid_response');
      assert.equal(error.status, 502);
      assert.doesNotMatch(apiErrorText(error, 'en'), /JSON|html/);
      assert.match(apiErrorText(error, 'ta'), /சேவை/);
      return true;
    });
  }
  assert.deepEqual(await readJsonResponse({ json: async () => ({ status: 'ok' }) }), { status: 'ok' });
});

test('yield labels preserve API values and localize familiar names', () => {
  assert.equal(yieldCountryLabel('India', 'ta'), 'இந்தியா');
  assert.equal(yieldCropLabel('Rice', 'ta'), 'நெல்');
  assert.equal(yieldCropLabel('Potatoes', 'en'), 'Potatoes');
  assert.equal(yieldCropLabel('Untranslated FAO label', 'ta'), 'Untranslated FAO label');
});
