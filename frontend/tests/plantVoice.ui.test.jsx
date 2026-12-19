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
  vi.stubGlobal('speechSynthesis',{speak,cancel});
  vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>({configured:false})})));
  try {
    await act(async()=>root.render(<I18nProvider><PlantAssistant/></I18nProvider>));
    const buttons=()=>[...host.querySelectorAll('button')];
    await act(async()=>buttons().find(b=>b.textContent==='Speak a question').click());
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
