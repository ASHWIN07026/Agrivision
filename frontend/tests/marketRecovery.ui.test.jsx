// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { test, expect, vi } from 'vitest';
import MarketCard from '../src/components/MarketCard';
import FarmIntelligence from '../src/components/FarmIntelligence';
import { I18nProvider } from '../src/i18n/I18nContext';

test('market form distinguishes provider failure from an empty published result', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('agrivision-language', 'en');
  const fetcher = vi.fn()
    .mockResolvedValueOnce({ok:false, status:503, json:async()=>({code:'market_api_rate_limited'})})
    .mockResolvedValueOnce({ok:true, status:200, json:async()=>({status:'not_found', records:[], source:'AGMARKNET'})});
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async()=>root.render(<I18nProvider><MarketCard modelStatus={{market_api_configured:true}} /></I18nProvider>));
    const form = host.querySelector('form');
    const submit = async()=>act(async()=>form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    await submit();
    expect(host.querySelector('[role="alert"]').textContent).toContain('rate limiting');
    await submit();
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.textContent).toContain('No matching');
    expect(fetcher.mock.calls[0][0]).toContain('/api/market/price?crop=Tomato');
  } finally {
    await act(async()=>root.unmount()); host.remove();
    localStorage.removeItem('agrivision-language'); vi.unstubAllGlobals();
  }
});

test('market comparison sends optional state and district filters to the supported API', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('agrivision-language', 'en');
  const fetcher = vi.fn(async url => ({ok:true, status:200, json:async()=>url.includes('/dashboard/summary')
    ? {available:true,results:[]} : {comparisons:[],source:'AGMARKNET',source_url:'https://data.gov.in/',retrieved_at:'2026-01-01T00:00:00Z'}}));
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async()=>root.render(<I18nProvider><FarmIntelligence modelStatus={{market_api_configured:true}} /></I18nProvider>));
    const forms = [...host.querySelectorAll('form')];
    const form = forms.at(-1);
    form.querySelector('[name="state"]').value = 'Tamil Nadu';
    form.querySelector('[name="district"]').value = 'Coimbatore';
    await act(async()=>form.dispatchEvent(new Event('submit', {bubbles:true,cancelable:true})));
    const requestUrl = fetcher.mock.calls.map(call=>call[0]).find(url=>String(url).includes('/api/market/trends?'));
    expect(requestUrl).toContain('state=Tamil+Nadu');
    expect(requestUrl).toContain('district=Coimbatore');
  } finally {
    await act(async()=>root.unmount()); host.remove();
    localStorage.removeItem('agrivision-language'); vi.unstubAllGlobals();
  }
});
