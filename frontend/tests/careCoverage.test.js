import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tamilProtocols, tamilApplication } from '../src/data/tamilCare.js';
import { plantNames } from '../src/i18n/plantNames.js';
import { languages, translate } from '../src/i18n/farmTranslations.js';
const care=JSON.parse(readFileSync(new URL('../src/data/leafCareLookup.json',import.meta.url),'utf8'));
test('Tamil care covers every existing protocol step',()=>{
  for (const [id,protocol] of Object.entries(care.protocols)) {
    const translated=tamilProtocols[id]; assert.ok(translated,id);
    for (const key of ['start_steps','organic_steps','chemical_steps','follow_up_steps']) {
      assert.equal(translated[key].length,protocol[key].length,id+key);
      assert.ok(translated[key].every(Boolean));
    }
  }
  assert.equal(tamilApplication.length,care.application_steps.length);
  assert.ok(care.entries.every(e=>care.protocols[e.protocol_id]));
});
test('all plant names and symptom advice are available in each language',()=>{
  assert.equal(Object.keys(plantNames).length,12);
  for (const names of Object.values(plantNames)) assert.equal(names.length,languages.length);
  for (const language of languages) for (const key of ['spotAdvice','yellowAdvice','wiltAdvice','insectAdvice','otherAdvice']) {
    assert.notEqual(translate(key,language),key);
  }
});
