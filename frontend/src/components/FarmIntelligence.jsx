import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';
import { plantNames } from '../i18n/plantNames';
import MarketCard from './MarketCard';
import SourceNote from './SourceNote';
import { formatCategory } from './DiseaseCard';
import { readJsonResponse } from '../utils/apiResponse';
import { marketErrorMessage } from '../utils/marketErrors';

const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
function localDate() { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); }
const crops = ['Rice','Wheat','Maize','Potato','Tomato','Onion'];
const marketCrops = ['Tomato','Potato','Pepper','Rice','Wheat','Onion'];
const helpKeys = ['prepHelp','sowHelp','germHelp','nutritionHelp','growthHelp','flowerHelp','harvestHelp'];
const stageKeys = ['prep','sow','germ','nutrition','growth','flower','harvest'];
const cropKey = x => ({Rice:'rice',Wheat:'wheat',Maize:'maize',Potato:'potato',Tomato:'tomato',Onion:'onion',Pepper:'pepper'})[x] || x.toLowerCase();
const weatherKey = code => code == null ? 'conditions' : code === 0 ? 'clear' : code <= 3 ? 'clouds' : code <= 48 ? 'fog' : code <= 67 ? 'rainWeather' : code <= 86 ? (code >= 80 && code <= 82 ? 'rainWeather' : 'snow') : 'storm';
const weatherAlertKey = reason => ({
  'High temperature forecast': 'heatAlert',
  'Heavy rainfall forecast': 'rainAlert',
  'High wind forecast': 'windAlert',
  'Thunderstorm risk forecast': 'stormAlert',
})[reason] || 'rainAlert';

function WeatherIcon({ kind }) {
  if (kind === 'heatAlert' || kind === 'clear') {
    return <span className="weather-anim-icon weather-anim-sun" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#d97706" strokeWidth="2">
        <circle cx="12" cy="12" r="4" fill="#fbbf24" />
        <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1l2.1-2.1M17 7l2.1-2.1" />
      </svg>
    </span>;
  }
  if (kind === 'rainAlert' || kind === 'rainWeather') {
    return <span className="weather-anim-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#2563eb" strokeWidth="2">
        <path d="M6 14h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 7.5 3.5 3.5 0 0 0 6 14z" fill="#dbeafe" />
        <path className="weather-anim-rain" d="M8 17l-1 3M12 17l-1 3M16 17l-1 3" strokeLinecap="round" />
      </svg>
    </span>;
  }
  if (kind === 'windAlert') {
    return <span className="weather-anim-icon weather-anim-wind" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#0d9488" strokeWidth="2" strokeLinecap="round">
        <path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5" />
        <path d="M3 12h16a2.5 2.5 0 1 1-2.5 2.5" />
        <path d="M3 16h9" />
      </svg>
    </span>;
  }
  if (kind === 'stormAlert' || kind === 'storm') {
    return <span className="weather-anim-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#7c3aed" strokeWidth="2">
        <path d="M6 13h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 6.5 3.5 3.5 0 0 0 6 13z" fill="#ede9fe" />
        <path className="weather-anim-storm" d="M13 13l-2 4h3l-2 4" stroke="#eab308" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>;
  }
  return <span className="weather-anim-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="#475569" strokeWidth="2">
      <path d="M6 16h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5 3.5 3.5 0 0 0 6 16z" fill="#e2e8f0" />
    </svg>
  </span>;
}

async function request(path, options) {
  const response = await fetch(BASE + path, options);
  const data = await readJsonResponse(response);
  if (!response.ok) throw new Error(data.code || 'service_unavailable');
  return data;
}
function Tool({ title, children, onSubmit, render, f, language }) {
  const [result,setResult] = useState(null), [error,setError] = useState(''), [busy,setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); const form = new FormData(e.currentTarget);
    setBusy(true); setError(''); setResult(null);
    try { setResult(await onSubmit(form)); } catch (err) { setError(marketErrorMessage(err?.message, language) || f('unavailable')); } finally { setBusy(false); }
  }
  return <section className="card module-card"><h2 className="card-title">{title}</h2>
    <form onSubmit={submit}><div className="form-grid">{children}</div>
      <button className="btn btn-primary" disabled={busy}>{f(busy?'loading':'results')}</button></form>
    {error && <p role="alert">{error}</p>}
    <div aria-live="polite">{result && render(result)}</div></section>;
}
function Field({ name,label,type='text',...props }) {
  return <label className="form-group">{label}<input className="form-control" name={name} type={type} {...props}/></label>;
}
export default function FarmIntelligence({modelStatus}) {
  const {language,locale,t} = useI18n();
  const f = key => translate(key,language);
  const index = ['en','ta','tanglish','hi','te','kn','ml','bn'].indexOf(language);
  const cropName = c => plantNames[cropKey(c)]?.[index] || plantNames[cropKey(c).replace(/s$/, '')]?.[index] || c;
  const historyLabel = result => result.disease?.includes('___') ? formatCategory(result.disease,t)
    : result.disease || (result.crop && cropName(result.crop)) || result.recommendations?.map(r=>cropName(r.crop)).join(', ');
  const [history,setHistory] = useState(null), [historyError,setHistoryError] = useState(false);
  const [historyOpen,setHistoryOpen] = useState(false);
  const [todayOnly,setTodayOnly] = useState(true);
  function refresh() {
    setHistoryError(false);
    request('/api/dashboard/summary').then(setHistory).catch(()=>setHistoryError(true));
  }
  async function deleteHistoryItem(id) {
    setHistoryError(false);
    try {
      await request('/api/dashboard/summary/' + id, { method: 'DELETE' });
      setHistory(prev => prev ? { ...prev, results: (prev.results || []).filter(item => item.id !== id) } : prev);
    } catch { setHistoryError(true); }
  }
  async function clearAllHistory() {
    setHistoryError(false);
    try {
      await request('/api/dashboard/summary', { method: 'DELETE' });
      setHistory(prev => prev ? { ...prev, results: [] } : prev);
    } catch { setHistoryError(true); }
  }
  useEffect(()=>{refresh();},[]);
  const select = <label className="form-group">{f('crop')}<select className="form-control" name="crop">{crops.map(c=><option key={c} value={c}>{cropName(c)}</option>)}</select></label>;
  const marketSelect = <label className="form-group">{f('crop')}<select className="form-control" name="crop">{marketCrops.map(c=><option key={c} value={c}>{cropName(c)}</option>)}</select></label>;
  return <>
    <section className="card module-card">
      <div className="history-header-row">
        <h2 className="card-title">{f('activity')}</h2>
        <div>
          <button type="button" className="btn btn-secondary" onClick={() => {
            const next = !historyOpen;
            setHistoryOpen(next);
            if (next) refresh();
          }}>{f(historyOpen ? 'hideHistory' : 'showHistory')}</button>{' '}
          {historyOpen && <button type="button" className="btn btn-secondary" onClick={refresh}>{f('refresh')}</button>}
          {historyOpen && !!history?.results?.length && <> <button type="button" className="btn btn-secondary" onClick={clearAllHistory}>{f('clearHistory')}</button></>}
        </div>
      </div>
      {historyOpen && <>
        {historyError && <p role="alert">{f('unavailable')}</p>}
        {history?.available && !history.results?.length && <p>{f('empty')}</p>}
        {history?.results?.map((item,i)=><div className="history-item-row" key={item.id ?? i}>
          <span className="result-note">{new Date(item.created_at).toLocaleString(locale)} · {historyLabel(item.result)}</span>
          {item.id != null && <button type="button" className="btn btn-secondary btn-xs btn-icon" aria-label={f('deleteItem')} title={f('deleteItem')} onClick={() => deleteHistoryItem(item.id)}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M6 6l1 14h10l1-14" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>}
        </div>)}
      </>}
    </section>
    <Tool f={f} title={f('weather')} onSubmit={v=>request('/api/weather/forecast?'+new URLSearchParams({location:v.get('location')}))}
      render={r=>{
        const today = localDate();
        const times = r.daily?.time || [];
        const todayIdx = times.indexOf(today) >= 0 ? times.indexOf(today) : 0;
        const visibleIndices = todayOnly && times.length ? [todayIdx] : times.map((_, idx) => idx);
        const visibleDates = new Set(visibleIndices.map(idx => times[idx]));
        const visibleAlerts = (r.alerts || []).filter(a => !todayOnly || visibleDates.has(a.date));
        return <div className="result-box">
          <div className="weather-header-row">
            <h3>{r.location}, {r.country}</h3>
            <button type="button" className="btn btn-secondary btn-xs" onClick={() => setTodayOnly(v => !v)}>
              {f(todayOnly ? 'sevenDay' : 'todayOnly')}
            </button>
          </div>
          {r.current && <p className="weather-current-row"><WeatherIcon kind={weatherKey(r.current.weather_code)} /><span>{f(weatherKey(r.current.weather_code))} · {f('tempLabel')} {r.current.temperature_2m ?? '—'} °C · {f('humidity')} {r.current.relative_humidity_2m ?? '—'}% · {f('precipitation')} {r.current.precipitation ?? '—'} mm</span></p>}
          {visibleIndices.map(i=>{const d = times[i]; return <p key={d}>{new Date(d+'T12:00:00').toLocaleDateString(locale)} · {r.daily.temperature_2m_min?.[i] ?? '—'}–{r.daily.temperature_2m_max?.[i] ?? '—'} °C · {r.daily.precipitation_sum?.[i] ?? '—'} mm{r.daily.wind_speed_10m_max?.[i] != null ? ` · ${r.daily.wind_speed_10m_max[i]} km/h` : ''}</p>;})}
          {visibleAlerts.map((a,i)=>{const alertKey = weatherAlertKey(a.reason); return <p className="warning-banner weather-alert-row" key={i}><WeatherIcon kind={alertKey} /><span>{a.date} · {f(alertKey)}</span></p>;})}
          <p>{f('weatherNote')}</p><SourceNote source={r.source} url={r.source_url} timestamp={r.fetched_at}/>
        </div>;
      }}>
      <Field name="location" label={f('town')} required minLength={2} maxLength={100}/>
    </Tool>
    <Tool f={f} title={f('soil')} onSubmit={v=>{
      const data=Object.fromEntries(v);
      for(const key of ['ph','nitrogen','phosphorus','potassium','rainfall_mm','temperature_c']) {
        if(data[key]==='') delete data[key]; else data[key]=Number(data[key]);
      }
      return request('/api/soil/recommend',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    }} render={r=><div className="result-box">{r.recommendations.map(x=><p key={x.crop}><strong>{cropName(x.crop)} · {x.score}/100</strong> · pH {x.soil_conditions.ph.join('–')} · {x.soil_conditions.soil_types.map(f).join(', ')}</p>)}<p>{f('soilNote')}</p>{language==='en' && <details className="disclosure"><summary>Ranking details</summary>{r.recommendations.map(x=><p key={x.crop}>{x.crop}: {x.reasons.join('; ')}</p>)}{r.suggestions.map(x=><p key={x}>{x}</p>)}</details>}
      <p>{f('references')}</p><ul>{r.references?.map(ref=><li key={ref.url}><a href={ref.url} target="_blank" rel="noopener noreferrer">{ref.name}</a> · {ref.scope} · {ref.reviewed_on}</li>)}</ul>
      <SourceNote timestamp={r.generated_at} generated/></div>}>
      <label className="form-group">{f('soiltype')}<select className="form-control" name="soil_type">{['loam','clay','sandy','silt','other'].map(x=><option key={x} value={x}>{f(x)}</option>)}</select></label>
      <Field name="ph" label={f('ph')} type="number" min="0" max="14" step="any" required/>
      {['nitrogen','phosphorus','potassium'].map(n=><Field key={n} name={n} label={f(n)} type="number" min="0" max="10000" step="any" required/>)}
      <Field name="rainfall_mm" label={f('rain')+' · '+f('optional')} type="number" min="0" max="20000" step="any"/>
      <Field name="temperature_c" label={f('temp')+' · '+f('optional')} type="number" min="-60" max="60" step="any"/>
      <Field name="location" label={f('location')+' · '+f('optional')} maxLength={100}/>
      <Field name="state" label={f('state')} maxLength={100}/>
    </Tool>
    <Tool f={f} title={f('calendar')} onSubmit={async v=>{const p=new URLSearchParams(v); const month=p.get('view_month'); p.delete('view_month'); if(!p.get('duration')) p.delete('duration'); return {...await request('/api/crop-calendar?'+p), month};}}
      render={r=><div className="result-box"><p>{f('calendarNote')}</p>{!r.stages.some(s=>!r.month || s.date.startsWith(r.month)) && <p>{f('empty')}</p>}{r.stages.map((s,i)=>!r.month || s.date.startsWith(r.month) ? <p key={i}><strong>{new Date(s.date+'T12:00:00').toLocaleDateString(locale)} · {f(stageKeys[i])}</strong> · {f(helpKeys[i])}</p> : null)}</div>}>
      {select}<Field name="location" label={f('location')} required minLength={2} maxLength={100}/>
      <Field name="planting_date" label={f('planting')} type="date" defaultValue={localDate()} required/>
      <Field name="view_month" label={f('month')+' · '+f('optional')} type="month" />
      <Field name="duration" label={f('duration')+' · '+f('optional')} type="number" min="30" max="365"/>
    </Tool>
    <MarketCard modelStatus={modelStatus}/>
    <Tool f={f} language={language} title={f('market')} onSubmit={v=>{const p=new URLSearchParams(v); if(!p.get('state')) p.delete('state'); if(!p.get('district')) p.delete('district'); return request('/api/market/trends?'+p);}}
      render={r=><div className="result-box">{!r.comparisons?.length && <p>{f('empty')}</p>}
        {r.comparisons?.map((x,i)=><p key={i}>{x.market}, {x.state} · {new Intl.NumberFormat(locale,{style:'currency',currency:'INR'}).format(x.latest.modal_price)} / quintal · {x.latest.arrival_date} · {f(x.trend)}
          {x.change_inr_per_quintal != null && <> · {f('change')}: {new Intl.NumberFormat(locale,{style:'currency',currency:'INR'}).format(x.change_inr_per_quintal)}</>}</p>)}
        <p>{f('marketNote')}</p><SourceNote source={r.source} url={r.source_url} timestamp={r.retrieved_at}/></div>}>
      {marketSelect}<Field name="state" label={t('market.state')} maxLength={100} placeholder={t('market.statePlaceholder')}/>
      <Field name="district" label={t('market.district')} maxLength={100} placeholder={t('market.districtPlaceholder')}/>
    </Tool>
  </>;
}
