import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { languages, translate } from '../i18n/farmTranslations';
import { plantNames } from '../i18n/plantNames';
import { readJsonResponse } from '../utils/apiResponse';

const symptoms = ['spots','yellow','wilt','insects','unknown'];
const advice = ['spotAdvice','yellowAdvice','wiltAdvice','insectAdvice','otherAdvice'];
const speechLocales = {en:'en-IN',ta:'ta-IN',tanglish:'ta-IN',hi:'hi-IN',te:'te-IN',kn:'kn-IN',ml:'ml-IN',bn:'bn-IN'};
export default function PlantAssistant() {
  const { language } = useI18n();
  const f = key => translate(key, language);
  const index = Math.max(0, languages.indexOf(language));
  const [plant,setPlant] = useState('tomato');
  const [symptom,setSymptom] = useState('spots');
  const [answer,setAnswer] = useState(null);
  const [error,setError] = useState('');
  const [listening,setListening] = useState(false);
  const [configured,setConfigured] = useState(false);
  const [question,setQuestion] = useState('');
  const [consent,setConsent] = useState(false);
  const [messages,setMessages] = useState([]);
  const [sending,setSending] = useState(false);
  const recognition = useRef(null);
  const pending = useRef(null);
  useEffect(() => {
    const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
    fetch(base + '/api/assistant/status').then(r => r.ok ? readJsonResponse(r) : {}).then(r => setConfigured(!!r.configured)).catch(() => {});
  }, []);
  useEffect(() => () => { recognition.current?.abort(); pending.current?.abort(); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { pending.current?.abort(); setSending(false); setAnswer(null); setError(''); setMessages([]); setQuestion(''); setConsent(false); recognition.current?.abort(); window.speechSynthesis?.cancel(); }, [language]);
  function show(s = symptom, p = plant) {
    setAnswer({plant:p, symptom:s}); setError('');
  }
  function listen(mode) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setError(f('voiceError')); return; }
    recognition.current?.abort();
    const r = new Recognition(); recognition.current = r;
    r.lang = speechLocales[language]; r.interimResults = false; r.continuous = false;
    r.onstart = () => { setListening(true); setError(''); };
    r.onend = () => setListening(false);
    r.onerror = () => { setError(f('voiceError')); setListening(false); };
    r.onresult = e => {
      const text = e.results[0][0].transcript.toLocaleLowerCase();
      if (mode === 'question') { setQuestion(e.results[0][0].transcript.slice(0, 500)); return; }
      const p = Object.keys(plantNames).find(k => plantNames[k].some(v => text.includes(v.toLocaleLowerCase())) || text.includes(k));
      const s = symptoms.find(k => text.includes(k) || languages.some(l => translate(k,l).toLocaleLowerCase().split(' ').some(w => w.length > 2 && text.includes(w))));
      if (!p && !s) { setError(f('voiceError')); return; }
      if (p) setPlant(p); if (s) setSymptom(s);
      show(s || symptom, p || plant);
    };
    try { r.start(); } catch { setError(f('voiceError')); setListening(false); }
  }
  function speak() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { setError(f('voiceError')); return; }
    const u = new SpeechSynthesisUtterance(f(advice[symptoms.indexOf(answer.symptom)]));
    u.lang = speechLocales[language]; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
  }
  async function ask(e) {
    e.preventDefault();
    if (!consent || !question.trim() || !configured) return;
    const next = [...messages, {role:'user', content:question.trim()}].slice(-7);
    setSending(true); setError('');
    const controller = new AbortController(); pending.current = controller;
    try {
      const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
      const response = await fetch(base + '/api/assistant/chat', {method:'POST', signal:controller.signal, headers:{'Content-Type':'application/json'}, body:JSON.stringify({language, messages:next})});
      if (!response.ok) throw new Error();
      const data = await readJsonResponse(response);
      if (!controller.signal.aborted) { setMessages([...next, {role:'assistant', content:data.answer, references:data.reference_links}]); setQuestion(''); }
    } catch { if (!controller.signal.aborted) setError(f('aiUnavailable')); } finally { if (pending.current === controller) setSending(false); }
  }
  return <section className="card module-card" aria-labelledby="plant-assistant-title">
    <h2 className="card-title" id="plant-assistant-title">{f('assistant')}</h2>
    <p>{f('intro')}</p>
    <div className="form-grid">
      <label className="form-group">{f('crop')}<select className="form-control" value={plant} onChange={e => {setPlant(e.target.value);setAnswer(null);}}>
        {Object.entries(plantNames).map(([key,names]) => <option key={key} value={key}>{names[index]}</option>)}
      </select></label>
      <label className="form-group">{f('symptom')}<select className="form-control" value={symptom} onChange={e => {setSymptom(e.target.value);setAnswer(null);}}>
        {symptoms.map(s => <option key={s} value={s}>{f(s)}</option>)}
      </select></label>
    </div>
    <p><button className="btn btn-primary" onClick={() => show()}>{f('guidance')}</button>{' '}
      <button className="btn btn-secondary" onClick={() => listen('guide')} disabled={listening}>{f('listen')}</button></p>
    <p className="result-note">{f('voiceNote')}</p>
    {error && <p role="alert">{error}</p>}
    {answer && <div className="result-box" aria-live="polite"><h3>{plantNames[answer.plant][index]} · {f(answer.symptom)}</h3>
      <p>{f(advice[symptoms.indexOf(answer.symptom)])}</p>
      <p>{f('source')}: <a href="https://soilhealth.dac.gov.in/" target="_blank" rel="noopener noreferrer">Soil Health Card</a> · {f('soilNote')}</p>
      <button className="btn btn-secondary" onClick={speak}>{f('speak')}</button>
    </div>}
    <details className="disclosure"><summary>{f('askAI')}</summary>
      {!configured ? <p>{f('aiUnavailable')}</p> : <form onSubmit={ask}>
        <label className="form-group">{f('question')}<textarea className="form-control" value={question} maxLength={500} required onChange={e => setQuestion(e.target.value)} /></label>
        <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> {f('consent')}</label>
        <p><button className="btn btn-primary" disabled={!consent || sending}>{f(sending?'loading':'send')}</button>{' '}
          <button type="button" className="btn btn-secondary" disabled={listening} onClick={() => listen('question')}>{f('listen')}</button></p>
      </form>}
      <div aria-live="polite">{messages.map((m,i) => <div key={i}><p>{m.content}</p>{m.role === 'assistant' && <><p className="result-note">{f('aiNote')}</p>{m.references?.map(ref=><a key={ref.url} href={ref.url} target="_blank" rel="noopener noreferrer">{ref.name} </a>)}</>}</div>)}</div>
      {messages.length > 0 && window.speechSynthesis && <button className="btn btn-secondary" onClick={() => {
        const u = new SpeechSynthesisUtterance(messages[messages.length-1].content); u.lang = speechLocales[language];
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }}>{f('speak')}</button>}
    </details>
  </section>;
}
