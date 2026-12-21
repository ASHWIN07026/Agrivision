import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { languages, translate } from '../i18n/farmTranslations';
import { plantNames } from '../i18n/plantNames';
import { assistantMessage } from '../i18n/assistantMessages';
import { readJsonResponse } from '../utils/apiResponse';

const symptoms = ['spots','yellow','wilt','insects','unknown'];
const advice = ['spotAdvice','yellowAdvice','wiltAdvice','insectAdvice','otherAdvice'];
const speechLocales = {en:'en-IN',ta:'ta-IN',tanglish:'ta-IN',hi:'hi-IN',te:'te-IN',kn:'kn-IN',ml:'ml-IN',bn:'bn-IN'};
const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export default function PlantAssistant() {
  const { language } = useI18n();
  const f = key => translate(key, language);
  const msg = key => assistantMessage(key, language);
  const index = Math.max(0, languages.indexOf(language));
  const [plant,setPlant] = useState('tomato');
  const [symptom,setSymptom] = useState('spots');
  const [answer,setAnswer] = useState(null);
  const [error,setError] = useState('');
  const [listening,setListening] = useState(null);
  const [speaking,setSpeaking] = useState(null);
  const [configured,setConfigured] = useState(null);
  const [configurationReason,setConfigurationReason] = useState('');
  const [provider,setProvider] = useState('openai');
  const [statusAttempt,setStatusAttempt] = useState(0);
  const [question,setQuestion] = useState('');
  const [consent,setConsent] = useState(false);
  const [messages,setMessages] = useState([]);
  const [sending,setSending] = useState(false);
  const recognition = useRef(null);
  const speechTimer = useRef(null);
  const utterance = useRef(null);
  const pending = useRef(null);

  useEffect(() => {
    // Some browsers populate the voice list asynchronously after this call.
    window.speechSynthesis?.getVoices?.();
    const controller = new AbortController();
    const timer = setTimeout(() => { setConfigured('error'); controller.abort(); }, 10000);
    fetch(base + '/api/assistant/status', {signal:controller.signal})
      .then(r => { if (!r.ok) throw new Error(); return readJsonResponse(r); })
      .then(r => {
        if (!controller.signal.aborted) {
          setProvider(r.provider === 'groq' ? 'groq' : 'openai');
          setConfigurationReason(typeof r.reason === 'string' ? r.reason : '');
          setConfigured(r.configured === true && (!r.provider || ['groq','openai'].includes(r.provider)));
        }
      })
      .catch(() => { if (!controller.signal.aborted) setConfigured('error'); })
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, [statusAttempt]);
  useEffect(() => {
    pending.current?.abort(); setSending(false);
    setAnswer(null); setError(''); setMessages([]); setQuestion(''); setConsent(false);
    clearTimeout(speechTimer.current);
    const r = recognition.current; recognition.current = null; r?.abort(); setListening(null);
    utterance.current = null; window.speechSynthesis?.cancel(); setSpeaking(null);
  }, [language]);
  useEffect(() => () => {
    clearTimeout(speechTimer.current);
    const r = recognition.current; recognition.current = null; r?.abort();
    pending.current?.abort();
    utterance.current = null; window.speechSynthesis?.cancel();
  }, []);

  function show(s = symptom, p = plant) {
    setAnswer({plant:p, symptom:s}); setError('');
  }
  function stopListening() {
    const r = recognition.current;
    if (!r) return;
    clearTimeout(speechTimer.current);
    try { r.stop(); } catch { recognition.current = null; r.abort(); setListening(null); }
  }
  function listen(mode) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setError(msg('speechUnavailable')); return; }
    if (window.isSecureContext === false) { setError(msg('speechUnavailable')); return; }
    clearTimeout(speechTimer.current);
    const old = recognition.current; recognition.current = null; old?.abort();
    let r;
    try { r = new Recognition(); } catch { setError(msg('speechUnavailable')); return; }
    recognition.current = r;
    r.lang = speechLocales[language] || 'en-IN'; r.interimResults = false; r.continuous = false;
    setError(''); setListening(mode);
    r.onend = () => { if (recognition.current === r) { clearTimeout(speechTimer.current); recognition.current = null; setListening(null); } };
    r.onerror = e => {
      if (recognition.current !== r) return;
      clearTimeout(speechTimer.current);
      recognition.current = null;
      const key = ({'not-allowed':'permission', 'service-not-allowed':'speechUnavailable',
        'audio-capture':'audioCapture', network:'speechNetwork', 'language-not-supported':'speechLanguage'})[e.error] || 'speechError';
      setError(msg(key));
      setListening(null);
    };
    r.onresult = e => {
      if (recognition.current !== r) return;
      const transcript = Array.from(e.results || []).map(result => result[0]?.transcript || '').join(' ').trim();
      if (!transcript) { setError(msg('speechError')); return; }
      const text = transcript.toLocaleLowerCase();
      const p = Object.keys(plantNames).find(k => plantNames[k].some(v => text.includes(v.toLocaleLowerCase())) || text.includes(k));
      const s = symptoms.find(k => text.includes(k) || languages.some(l => translate(k,l).toLocaleLowerCase().split(' ').some(w => w.length > 2 && text.includes(w))));
      if (!p && !s) { setError(msg('speechError')); return; }
      if (p) setPlant(p); if (s) setSymptom(s);
      show(s || symptom, p || plant);
    };
    speechTimer.current = setTimeout(() => {
      if (recognition.current !== r) return;
      recognition.current = null; r.abort(); setListening(null); setError(msg('speechError'));
    }, 20000);
    try { r.start(); } catch (startError) {
      clearTimeout(speechTimer.current); recognition.current = null; setListening(null);
      setError(msg(startError?.name === 'NotAllowedError' ? 'permission' : 'speechUnavailable'));
    }
  }
  function stopSpeaking() {
    utterance.current = null; window.speechSynthesis?.cancel(); setSpeaking(null);
  }
  function speak(text, id) {
    if (!text?.trim()) return;
    const synth = window.speechSynthesis;
    const Utterance = window.SpeechSynthesisUtterance;
    if (!synth || !Utterance) { setError(msg('voiceUnavailable')); return; }
    const locale = speechLocales[language] || 'en-IN';
    let voices;
    try { voices = synth.getVoices?.() || []; } catch { setError(msg('voiceUnavailable')); return; }
    const voice = voices.find(v => v.lang.replace('_','-').toLowerCase() === locale.toLowerCase())
      || voices.find(v => v.lang.split(/[-_]/)[0].toLowerCase() === locale.split('-')[0].toLowerCase());
    if (voices.length && !voice) { setError(msg('voiceUnavailable')); return; }
    stopSpeaking(); setError('');
    const u = new Utterance(text); u.lang = locale; if (voice) u.voice = voice; utterance.current = u;
    u.onend = () => { if (utterance.current === u) { utterance.current = null; setSpeaking(null); } };
    u.onerror = () => { if (utterance.current === u) { utterance.current = null; setSpeaking(null); setError(msg('voiceUnavailable')); } };
    setSpeaking(id);
    try { synth.speak(u); } catch { stopSpeaking(); setError(msg('voiceUnavailable')); }
  }
  async function ask(e) {
    e.preventDefault();
    if (!consent || !question.trim() || configured !== true || sending) return;
    const next = [...messages, {role:'user', content:question.trim()}].slice(-7);
    setSending(true); setError('');
    const controller = new AbortController(); pending.current = controller;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 35000);
    try {
      const response = await fetch(base + '/api/assistant/chat', {method:'POST', signal:controller.signal,
        headers:{'Content-Type':'application/json'}, body:JSON.stringify({language, messages:next})});
      if (!response.ok) {
        let body = null;
        try { body = await readJsonResponse(response); } catch { /* Use the HTTP status when the provider body is invalid. */ }
        const code = body?.detail?.code || body?.code;
        const messageKey = code === 'assistant_provider_permission_denied' ? 'providerPermission'
          : code === 'assistant_provider_authentication_failed' ? 'providerAuth'
          : code === 'assistant_provider_rate_limited' || response.status === 429 ? 'rateLimit'
          : code === 'assistant_provider_timeout' || response.status === 504 ? 'timeout'
          : code === 'assistant_provider_network_error' ? 'providerNetwork'
          : code === 'assistant_provider_invalid_response' ? 'providerInvalid'
          : code === 'assistant_provider_unavailable' ? 'providerUnavailable' : 'chatError';
        if (!controller.signal.aborted) setError(msg(messageKey));
        return;
      }
      const data = await readJsonResponse(response);
      if (typeof data.answer !== 'string' || !data.answer.trim()) throw new Error();
      if (!controller.signal.aborted) {
        setMessages([...next, {role:'assistant', content:data.answer, references:Array.isArray(data.reference_links) ? data.reference_links : []}]);
        setQuestion(''); setConsent(false);
      }
    } catch (requestError) {
      if (timedOut) setError(msg('timeout'));
      else if (!controller.signal.aborted) {
        setError(msg(requestError?.name === 'TypeError' ? 'networkError'
          : requestError?.code === 'invalid_response' ? 'providerInvalid' : 'chatError'));
      }
    }
    finally { clearTimeout(timer); if (pending.current === controller) { pending.current = null; setSending(false); } }
  }
  function micButton(mode) {
    return listening === mode
      ? <button type="button" className="btn btn-secondary" onClick={stopListening}>{msg('stop')}</button>
      : <button type="button" className="btn btn-secondary" disabled={!!listening || sending} onClick={() => listen(mode)}>{f('voiceGuide')}</button>;
  }
  function speakerButton(text, id) {
    return <button type="button" className="btn btn-secondary" onClick={() => speaking === id ? stopSpeaking() : speak(text, id)}>
      {speaking === id ? msg('stop') : f('speak')}</button>;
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
    <p><button className="btn btn-primary" onClick={() => show()}>{f('guidance')}</button>{' '}{micButton('guide')}</p>
    <p className="result-note">{f('voiceNote')}</p>
    {error && <p role="alert">{error}</p>}
    {answer && <div className="result-box" aria-live="polite"><h3>{plantNames[answer.plant][index]} · {f(answer.symptom)}</h3>
      <p>{f(advice[symptoms.indexOf(answer.symptom)])}</p>
      <p>{f('source')}: <a href="https://soilhealth.dac.gov.in/" target="_blank" rel="noopener noreferrer">Soil Health Card</a> · {f('soilNote')}</p>
      {speakerButton(f(advice[symptoms.indexOf(answer.symptom)]), 'guide')}
    </div>}
    <details className="disclosure"><summary>{f('askAI')}</summary>
      {configured === null ? <p>{f('loading')}</p> : configured !== true ? <>
        <p>{configured === 'error' ? msg('chatError')
          : configurationReason && configurationReason !== 'configuration_complete'
            ? msg('configuration_' + configurationReason) : f('aiUnavailable')}</p>
        <button type="button" className="btn btn-secondary" onClick={() => {
          setConfigured(null); setStatusAttempt(n => n + 1);
        }}>{f('retry')}</button>
      </> : <form onSubmit={ask}>
        <label className="form-group">{f('question')}<textarea className="form-control" value={question} maxLength={500} required
          onChange={e => { setQuestion(e.target.value); setConsent(false); }} /></label>
        <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> {provider === 'groq' ? f('consent').replaceAll('OpenAI', 'Groq') : f('consent')}</label>
        <p><button className="btn btn-primary" disabled={!consent || sending || !question.trim()}>{f(sending?'loading':'send')}</button></p>
        {sending && <p role="status">{f('loading')}</p>}
      </form>}
      <div aria-live="polite">{messages.map((m,i) => <div key={i}><p>{m.content}</p>{m.role === 'assistant' && <>
        <p className="result-note">{f('aiNote')}</p>
        {m.references.filter(ref => typeof ref?.url === 'string' && /^https:\/\//.test(ref.url)).map(ref => <a key={ref.url} href={ref.url} target="_blank" rel="noopener noreferrer">{ref.name} </a>)}
        {speakerButton(m.content, 'message-' + i)}
      </>}</div>)}</div>
    </details>
  </section>;
}
