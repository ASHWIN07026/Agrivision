// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, test, vi } from 'vitest';
import FarmIntelligence from '../src/components/FarmIntelligence';
import { I18nProvider } from '../src/i18n/I18nContext';

test('weather defaults to today-only with animated risk icons and toggles to 7-day forecast', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('agrivision-language', 'en');
  const d = new Date();
  const today = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  const tomorrowDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  const tomorrow = [tomorrowDate.getFullYear(), String(tomorrowDate.getMonth() + 1).padStart(2, '0'), String(tomorrowDate.getDate()).padStart(2, '0')].join('-');
  vi.stubGlobal('fetch', vi.fn(async url => ({
    ok: true,
    json: async () => String(url).includes('/api/dashboard/summary')
      ? { available: true, results: [] }
      : {
          location: 'Erode',
          country: 'India',
          current: { weather_code: 0, temperature_2m: 31, relative_humidity_2m: 45, precipitation: 0 },
          daily: {
            time: [today, tomorrow],
            temperature_2m_min: [21, 22],
            temperature_2m_max: [39, 32],
            precipitation_sum: [55, 0],
            wind_speed_10m_max: [42, 12],
          },
          alerts: [
            { date: today, reason: 'Heavy rainfall forecast' },
            { date: today, reason: 'High temperature forecast' },
            { date: today, reason: 'High wind forecast' },
            { date: today, reason: 'Thunderstorm risk forecast' },
            { date: tomorrow, reason: 'High temperature forecast' },
          ],
          source: 'Open-Meteo',
          source_url: 'https://open-meteo.com/en/docs',
          fetched_at: new Date().toISOString(),
        },
  })));
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<I18nProvider><FarmIntelligence /></I18nProvider>));
    const section = [...host.querySelectorAll('section')].find(s => s.querySelector('h2')?.textContent === 'Weather and farm alerts');
    const form = section.querySelector('form');
    form.elements.location.value = 'Erode';
    await act(async () => form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(section.textContent).toContain('42 km/h');
    expect(section.textContent).not.toContain('12 km/h');
    expect(section.querySelectorAll('.weather-alert-row')).toHaveLength(4);
    expect(section.querySelectorAll('.weather-anim-icon svg').length).toBeGreaterThanOrEqual(5);
    const toggle = [...section.querySelectorAll('button')].find(b => b.textContent === '7-day forecast');
    await act(async () => toggle.click());
    expect(section.textContent).toContain('12 km/h');
    expect(section.querySelectorAll('.weather-alert-row')).toHaveLength(5);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    localStorage.removeItem('agrivision-language');
    vi.unstubAllGlobals();
  }
});

test('recent farm activity is hidden until clicked and supports deleting items and clearing all', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('agrivision-language', 'en');
  const fetchMock = vi.fn(async (_url, options) => ({
    ok: true,
    json: async () => options?.method === 'DELETE'
      ? { deleted: true }
      : {
          available: true,
          results: [
            { id: 101, kind: 'yield', result: { crop: 'Rice' }, created_at: '2026-12-22T09:00:00Z' },
            { id: 102, kind: 'disease', result: { disease: 'Tomato___healthy' }, created_at: '2026-12-22T09:01:00Z' },
          ],
        },
  }));
  vi.stubGlobal('fetch', fetchMock);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(<I18nProvider><FarmIntelligence /></I18nProvider>));
    const section = [...host.querySelectorAll('section')].find(s => s.querySelector('h2')?.textContent === 'Recent farm activity');
    expect(section.textContent).not.toContain('Rice');
    await act(async () => [...section.querySelectorAll('button')].find(b => b.textContent === 'Show history').click());
    expect(section.textContent).toContain('Rice');
    expect(section.querySelectorAll('.history-item-row')).toHaveLength(2);
    await act(async () => section.querySelectorAll('.history-item-row button')[0].click());
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/dashboard/summary/101'), expect.objectContaining({ method: 'DELETE' }));
    expect(section.querySelectorAll('.history-item-row')).toHaveLength(1);
    await act(async () => [...section.querySelectorAll('button')].find(b => b.textContent === 'Clear all').click());
    expect(fetchMock).toHaveBeenCalledWith(expect.stringMatching(/\/api\/dashboard\/summary$/), expect.objectContaining({ method: 'DELETE' }));
    expect(section.querySelectorAll('.history-item-row')).toHaveLength(0);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    localStorage.removeItem('agrivision-language');
    vi.unstubAllGlobals();
  }
});
