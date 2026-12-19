import test from 'node:test';
import assert from 'node:assert/strict';
import { languages, rows, translate } from '../src/i18n/farmTranslations.js';
import { extra } from '../src/i18n/farmExtra.js';
import { ui } from '../src/i18n/uiExtra.js';
import { guidance } from '../src/i18n/calendarTranslations.js';
import { screens } from '../src/i18n/screenTranslations.js';
import { plantNames } from '../src/i18n/plantNames.js';
import { core } from '../src/i18n/coreTranslations.js';
test('farm language rows cover every supported language', () => {
  for (const [key, values] of Object.entries({...rows,...extra,...ui,...guidance,...screens,...plantNames,...core})) {
    assert.equal(values.length,languages.length,key);
    assert.ok(values.every(v=>typeof v==='string' && v.trim()),key);
  }
  for (const language of languages) assert.notEqual(translate('assistant',language),'assistant');
});
