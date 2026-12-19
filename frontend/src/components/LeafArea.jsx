import { useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';
import { apiErrorText, readJsonResponse } from '../utils/apiResponse';
const BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export default function LeafArea() {
  const {language}=useI18n(); const f=k=>translate(k,language);
  const [result, setResult] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [proposalError, setProposalError] = useState('');
  const [proposing, setProposing] = useState(false);
  async function propose(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setProposing(true); setProposal(null); setProposalError('');
    try {
      const response = await fetch(BASE + '/api/disease/segment', { method: 'POST', body: form });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Proposal unavailable.');
      setProposal(data);
    } catch (err) { setProposalError(apiErrorText(err, language, 'apiUnavailable')); } finally { setProposing(false); }
  }
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true); setError(''); setResult(null);
    try {
      const response = await fetch(BASE + '/api/disease/severity', { method: 'POST', body: form });
      const data = await readJsonResponse(response);
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Invalid masks.');
      setResult(data);
    } catch (err) { setError(apiErrorText(err, language, 'apiUnavailable')); } finally { setBusy(false); }
  }
  return <section className="card module-card">
    <h2 className="card-title">{f('area')}</h2>
    <p>{f('areaNote')}</p>
    <details className="disclosure">
      <summary>{f('propose')}</summary>
      <p>{f('maskReview')}</p>
      <form onSubmit={propose}>
        <label className="form-group">{f('photo')}<input className="form-control" type="file" name="file" accept="image/jpeg,image/png" required /></label>
        <button className="btn btn-secondary" disabled={proposing}>{proposing ? f('loading') : f('proposeMasks')}</button>
      </form>
      {proposalError && <p role="alert">{proposalError}</p>}
      {proposal && <div aria-live="polite"><p>{proposal.status === 'unavailable' ? f('apiUnavailable') : f('maskNotice')}</p>
        {proposal.leaf_mask && <><p>{f('leafProposal')}</p><img width="160" src={proposal.leaf_mask} alt={f('leafProposal')} />
          <a href={proposal.leaf_mask} download="leaf-mask.png">{f('downloadMask')}</a></>}
        {proposal.discoloration_mask && <><p>{f('discoloration')}</p><img width="160" src={proposal.discoloration_mask} alt={f('discoloration')} />
          <a href={proposal.discoloration_mask} download="affected-proposal.png">{f('downloadMask')}</a></>}
      </div>}
    </details>
    <form onSubmit={submit}>
      <div className="form-grid">{[['leaf_mask', f('leafMask')], ['affected_mask', f('affectedMask')]].map(([name, label]) =>
        <label className="form-group" key={name}>{label}<input className="form-control" type="file" name={name} accept="image/png" required /></label>)}</div>
      <button className="btn btn-primary" disabled={busy}>{busy ? f('loading') : f('calculate')}</button>
    </form>
    {error && <p role="alert" className="error-msg">{error}</p>}
    {result && <div aria-live="polite"><p>{f('affected')} {result.severity_percent}% · {f('remaining')} {result.remaining_leaf_percent}%</p><p>{f('maskNotice')}</p></div>}
  </section>;
}
