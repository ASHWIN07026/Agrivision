import { useState, useEffect } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';
import { apiErrorText, readJsonResponse } from '../utils/apiResponse';
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export default function ModelExplanation({ file }) {
  const {language}=useI18n();
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setResult(null); setError(''); }, [file]);
  async function explain() {
    setBusy(true); setError(''); setResult(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const response = await fetch(BASE + '/api/disease/explain', { method: 'POST', body: form });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Explanation unavailable.');
      setResult(data);
    } catch (e) { setError(apiErrorText(e, language, 'apiUnavailable')); } finally { setBusy(false); }
  }
  return <div className="disclosure">
    <button type="button" className="btn btn-secondary" disabled={busy || !file} onClick={explain}>{busy ? translate('loading',language) : translate('explain',language)}</button>
    {error && <p role="alert">{error}</p>}
    {result && <div aria-live="polite">
      {result.heatmap && <img src={result.heatmap} alt={translate('explain',language)} width="240" />}
      <p>{translate(result.heatmap ? 'occlusionNote' : 'apiUnavailable',language)}</p>
    </div>}
  </div>;
}
