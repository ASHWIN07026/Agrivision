// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { test, expect, vi } from 'vitest';
import PlantAssistant from '../src/components/PlantAssistant';
import { I18nProvider } from '../src/i18n/I18nContext';

test('voice selection and read aloud use the selected language', async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host=document.createElement('div'); document.body.append(host); const root=createRoot(host);
  let recognition;
  class Recognition { constructor(){recognition=this;} start() { this.onstart?.(); } abort() {} }
  class Utterance { constructor(text){this.text=text;} }
  const speak=vi.fn(), cancel=vi.fn();
  vi.stubGlobal('SpeechRecognition',Recognition);
  vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
  vi.stubGlobal('speechSynthesis',{speak,cancel,getVoices:()=>[{lang:'en-IN'}]});
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({configured:false})})));
  try {
    await act(async()=>root.render(<I18nProvider><PlantAssistant/></I18nProvider>));
    const buttons=()=>[...host.querySelectorAll('button')];
    await act(async()=>buttons().find(b=>b.textContent==='Speak a crop or symptom').click());
    expect(recognition.lang).toBe('en-IN');
    await act(async()=>{recognition.onresult({results:[[{transcript:'Tomato leaf spots'}]]}); recognition.onend();});
    expect(host.querySelector('.result-box').textContent).toContain('Leaf spots');
    await act(async()=>buttons().find(b=>b.textContent==='Read aloud').click());
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0].lang).toBe('en-IN');
  } finally {
    await act(async()=>root.unmount()); host.remove(); vi.unstubAllGlobals();
  }
});

async function mount(fetcher, language = 'en') {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.setItem('agrivision-language', language);
  vi.stubGlobal('fetch', fetcher);
  const host = document.createElement('div'); document.body.append(host);
  const root = createRoot(host);
  await act(async () => root.render(<I18nProvider><PlantAssistant /></I18nProvider>));
  return {
    host,
    button: text => [...host.querySelectorAll('button')].find(b => b.textContent === text),
    click: async element => act(async () => element.click()),
    close: async () => {
      await act(async () => root.unmount()); host.remove();
      localStorage.removeItem('agrivision-language'); vi.unstubAllGlobals();
    },
  };
}
const response = data => ({ok:true, json:async () => data});
function recognitionStub() {
  let current;
  class Recognition {
    constructor() { current = this; }
    start() {}
    stop() { this.onend?.(); }
    abort() {}
  }
  vi.stubGlobal('SpeechRecognition', Recognition);
  return () => current;
}
async function typeQuestion(element, value) {
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set.call(element, value);
    element.dispatchEvent(new Event('input', {bubbles:true}));
  });
}

test('typed Ask AI requires consent, displays and speaks the answer, and has no recording control', async () => {
  const speak = vi.fn(), cancel = vi.fn();
  class Utterance { constructor(text) { this.text = text; } }
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', {speak, cancel, getVoices:() => [{lang:'ta-IN'}]});
  const fetcher = vi.fn(async url => url.endsWith('/status')
    ? response({configured:true, provider:'groq'})
    : response({answer:'Check soil moisture.', reference_links:[]}));
  const ui = await mount(fetcher, 'ta');
  try {
    const form = ui.host.querySelector('form');
    expect(form.querySelector('button[type="button"]')).toBeNull();
    expect(form.textContent).not.toContain('Speak a question');
    expect(form.textContent).not.toContain('கேள்வியைப் பேசுங்கள்');
    const input = form.querySelector('textarea');
    await typeQuestion(input, 'இலை ஏன் மஞ்சளாகிறது? Check moisture?');
    expect(form.querySelector('button').disabled).toBe(true);
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await act(async () => form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(fetcher.mock.calls[1][0]).toMatch(/\/api\/assistant\/chat$/);
    expect(fetcher.mock.calls.some(([url]) => String(url).includes('/transcribe'))).toBe(false);
    expect(JSON.parse(fetcher.mock.calls[1][1].body).messages[0].content).toContain('Check moisture?');
    expect(ui.host.textContent).toContain('Check soil moisture.');
    expect(speak).not.toHaveBeenCalled();
    const speakButton = [...ui.host.querySelectorAll('button')].at(-1);
    await ui.click(speakButton);
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0].text).toBe('Check soil moisture.');
    expect(speak.mock.calls[0][0].lang).toBe('ta-IN');
    await ui.click(speakButton);
    expect(cancel).toHaveBeenCalled();
    await ui.click(speakButton);
    expect(speak).toHaveBeenCalledTimes(2);
    expect(form.querySelector('input[type="checkbox"]').checked).toBe(false);
  } finally { await ui.close(); }
});

test('permission denial and unsupported recognition are reported without sending', async () => {
  const recognition = recognitionStub();
  const ui = await mount(vi.fn(async () => response({configured:false})));
  try {
    await ui.click(ui.button('Speak a crop or symptom'));
    await act(async () => recognition().onerror({error:'not-allowed'}));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('permission');
    vi.stubGlobal('SpeechRecognition', undefined);
    vi.stubGlobal('webkitSpeechRecognition', undefined);
    await ui.click(ui.button('Speak a crop or symptom'));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('unavailable');
    expect(ui.host.querySelector('form')).toBeNull();
  } finally { await ui.close(); }
});

test('unavailable language voice does not speak', async () => {
  const speak = vi.fn();
  vi.stubGlobal('SpeechSynthesisUtterance', class {});
  vi.stubGlobal('speechSynthesis', {speak, cancel:vi.fn(), getVoices:() => [{lang:'en-IN'}]});
  const ui = await mount(vi.fn(async () => response({configured:false})), 'ta');
  try {
    await ui.click(ui.button('வழிகாட்டலைக் காண்க'));
    await ui.click(ui.button('உரக்கப் படிக்கவும்'));
    expect(speak).not.toHaveBeenCalled();
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('குரல்');
  } finally { await ui.close(); }
});

test('empty asynchronous voice list uses the browser default voice', async () => {
  const speak = vi.fn();
  class Utterance { constructor(text) { this.text = text; } }
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance);
  vi.stubGlobal('speechSynthesis', {speak, cancel:vi.fn(), getVoices:() => []});
  const ui = await mount(vi.fn(async () => response({configured:false})), 'en');
  try {
    await ui.click(ui.button('Show guidance'));
    await ui.click(ui.button('Read aloud'));
    expect(speak).toHaveBeenCalledOnce();
    expect(speak.mock.calls[0][0].text).toContain('Check both sides of leaves');
    expect(speak.mock.calls[0][0].lang).toBe('en-IN');
  } finally { await ui.close(); }
});

test('provider failure does not create an assistant answer', async () => {
  const fetcher = vi.fn(async url => url.endsWith('/status')
    ? response({configured:true}) : {ok:false, status:504});
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    await typeQuestion(form.querySelector('textarea'), 'How often should I water?');
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await act(async () => form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('timed out');
    expect(ui.host.textContent).not.toContain('Read aloud');
  } finally { await ui.close(); }
});

test.each([
  [503, {detail:{code:'assistant_provider_authentication_failed'}}, 'credentials'],
  [503, {detail:{code:'assistant_provider_permission_denied'}}, 'denied access to this model'],
  [429, {detail:{code:'assistant_provider_rate_limited'}}, 'limit was reached'],
  [503, {detail:{code:'assistant_provider_network_error'}}, 'Could not reach the AI provider'],
  [503, {detail:{code:'assistant_provider_invalid_response'}}, 'invalid response'],
  [503, {detail:{code:'assistant_provider_unavailable'}}, 'could not complete the request'],
])('provider error %s is explained without creating an answer', async (status, body, expected) => {
  const fetcher = vi.fn(async url => url.endsWith('/status')
    ? response({configured:true, provider:'groq'})
    : {ok:false, status, json:async () => body});
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    await typeQuestion(form.querySelector('textarea'), 'Why are leaves yellow?');
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await act(async () => form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain(expected);
    expect(ui.host.textContent).not.toContain('Read aloud');
  } finally { await ui.close(); }
});

test('backend connection failures are distinguished from provider failures', async () => {
  const fetcher = vi.fn(async url => {
    if (url.endsWith('/status')) return response({configured:true, provider:'groq'});
    throw new TypeError('Failed to fetch');
  });
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    await typeQuestion(form.querySelector('textarea'), 'Why are leaves yellow?');
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await act(async () => form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('backend could not be reached');
  } finally { await ui.close(); }
});

test('recognition can stop and empty or failed speech is not sent', async () => {
  const recognition = recognitionStub();
  const fetcher = vi.fn(async () => response({configured:true}));
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    await ui.click(ui.button('Speak a crop or symptom'));
    await ui.click([...ui.host.querySelectorAll('button')].find(b => b.textContent === 'Stop'));
    expect(recognition().onend).toBeDefined();
    await ui.click(ui.button('Speak a crop or symptom'));
    await act(async () => recognition().onresult({results:[[{transcript:'  '}]]}));
    expect(ui.host.querySelector('[role="alert"]').textContent).toContain('not recognized');
    await act(async () => recognition().onerror({error:'network'}));
    expect(form.querySelector('textarea').value).toBe('');
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally { await ui.close(); }
});

test('editing a consented question requires consent again', async () => {
  const fetcher = vi.fn(async () => response({configured:true}));
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    const input = form.querySelector('textarea');
    await typeQuestion(input, 'How should I water?');
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await typeQuestion(input, 'Why are leaves yellow?');
    expect(form.querySelector('input[type="checkbox"]').checked).toBe(false);
    expect(form.querySelector('button:not([type])').disabled).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
  } finally { await ui.close(); }
});

test('assistant status can be retried after a temporary failure', async () => {
  let attempts = 0;
  const fetcher = vi.fn(async () => ++attempts === 1 ? {ok:false, status:503} : response({configured:true}));
  const ui = await mount(fetcher);
  try {
    expect(ui.host.querySelector('form')).toBeNull();
    await ui.click(ui.button('Try again'));
    expect(ui.host.querySelector('form')).not.toBeNull();
    expect(fetcher).toHaveBeenCalledTimes(2);
  } finally { await ui.close(); }
});

test('assistant status displays a safe missing-key diagnostic', async () => {
  const ui = await mount(vi.fn(async () => response({
    configured:false, provider:'groq', reason:'api_key_missing',
  })));
  try {
    expect(ui.host.textContent).toContain('no API key configured on the backend');
    expect(ui.host.textContent).not.toContain('GROQ_API_KEY');
  } finally { await ui.close(); }
});

test('Groq consent names the selected provider before sending', async () => {
  const fetcher = vi.fn(async url => url.endsWith('/status')
    ? response({configured:true, provider:'groq'}) : response({answer:'Check soil moisture.'}));
  const ui = await mount(fetcher);
  try {
    const form = ui.host.querySelector('form');
    expect(form.textContent).toContain('Groq');
    expect(form.textContent).not.toContain('OpenAI');
    await typeQuestion(form.querySelector('textarea'), 'Why are tomato leaves yellow?');
    expect(form.querySelector('button:not([type])').disabled).toBe(true);
    await ui.click(form.querySelector('input[type="checkbox"]'));
    await act(async () => form.dispatchEvent(new Event('submit', {bubbles:true, cancelable:true})));
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(ui.host.textContent).toContain('Check soil moisture.');
  } finally { await ui.close(); }
});

test('speech errors explain device, network and language failures separately', async () => {
  const recognition = recognitionStub();
  const ui = await mount(vi.fn(async () => response({configured:false})));
  try {
    for (const [error, expected] of [['audio-capture','microphone audio'], ['network','could not connect'], ['language-not-supported','speech language']]) {
      await ui.click(ui.button('Speak a crop or symptom'));
      await act(async () => recognition().onerror({error}));
      expect(ui.host.querySelector('[role="alert"]').textContent).toContain(expected);
    }
  } finally { await ui.close(); }
});
