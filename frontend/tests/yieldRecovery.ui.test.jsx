// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { test, expect, vi } from 'vitest';
import YieldCard from '../src/components/YieldCard';
import { I18nProvider } from '../src/i18n/I18nContext';
import App from '../src/App';

test('yield shows a readable error for an empty response and can retry', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: false, status: 502, json: async () => { throw new SyntaxError(); } })
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({
      status: 'ok', country: 'India', crop: 'Rice', year: 2012,
      expected_yield_kg_per_hectare: 123, inference_ms: 1, model_id: 'test-fixture',
    }) });
  vi.stubGlobal('fetch', fetchMock);
  try {
    await act(async () => root.render(<I18nProvider><YieldCard
      modelStatus={{api_available:true, yield_model_available:true}}
      options={{model_id:'test-fixture', countries:['India'], crops:['Rice'], accepted_prediction_year_range:[2012,2031]}}
    /></I18nProvider>));
    const submit = () => host.querySelector('form').dispatchEvent(new Event('submit', {bubbles:true, cancelable:true}));
    await act(async () => { submit(); });
    expect(host.querySelector('[role=alert]').textContent).toContain('incomplete response');
    expect(host.textContent).not.toContain('Unexpected end of JSON');
    await act(async () => { submit(); });
    expect(host.querySelector('[role=alert]')).toBeNull();
    expect(host.querySelector('.yield-number').textContent).toBe('123');
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals();
  }
});

test('Tamil dashboard and navigation translate and recover from invalid health response', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  let healthy = false;
  vi.stubGlobal('fetch', vi.fn(async url => {
    if (String(url).endsWith('/api/health')) return healthy
      ? {ok:true, json:async()=>({disease_model_available:true,yield_model_available:false})}
      : {ok:false,status:503};
    return {ok:true, json:async()=>({})};
  }));
  try {
    await act(async () => root.render(<I18nProvider><App /></I18nProvider>));
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    healthy = true;
    await act(async () => host.querySelector('[role=alert] button').click());
    expect(host.querySelector('[role=alert]')).toBeNull();
    const language = host.querySelector('.language-select');
    await act(async () => {
      language.value = 'ta'; language.dispatchEvent(new Event('change', {bubbles:true}));
    });
    expect(host.querySelector('#tab-dashboard').textContent).toBe('முகப்பு');
    expect(host.querySelector('#panel-dashboard h2').textContent).toBe('பண்ணை முகப்பு');
    expect(host.querySelector('#panel-dashboard').textContent).toContain('இலையை ஆராயவும்');
  } finally {
    await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals();
    window.localStorage.clear();
  }
});
