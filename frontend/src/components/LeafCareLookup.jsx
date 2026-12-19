import { translate } from '../i18n/farmTranslations';
import { useI18n } from '../i18n/I18nContext';
import { leafLabel } from '../i18n/careLabels';
import { useState } from 'react';
import DiseaseCare from './DiseaseCare';
import CareProtocol from './CareProtocol';
import careData from '../data/leafCareLookup.json';

export default function LeafCareLookup({ prediction }) {
  const {language}=useI18n(); const f=k=>translate(k,language);
  const [mode, setMode] = useState('auto');
  const automaticProtocol = prediction?.status === 'ok' && prediction.disease === 'Tomato___Early_blight' ? 'tomato_early_blight' : null;
  const [leaf, setLeaf] = useState('');
  const [issue, setIssue] = useState('');
  const entry = careData.entries.find((item) => item.leaf_name === leaf && item.issue === issue);
  const protocol = entry ? careData.protocols[entry.protocol_id] : null;

  return <section className="card module-card" aria-labelledby="leaf-care-title">
    <h2 className="card-title" id="leaf-care-title">{f('careLookup')}</h2>
    <div className="form-group">
      <label htmlFor="care-mode">{f('careMode')}</label>
      <select id="care-mode" className="form-control" value={mode} onChange={(event) => setMode(event.target.value)}>
        <option value="auto">{f('autoCare')}</option>
        <option value="manual">{f('manualCare')}</option>
      </select>
    </div>
    {mode === 'auto' ? <div aria-live="polite">
      <p className="scope-notice">{f('autoNote')} {f('confidenceNote')}</p>
      {automaticProtocol ? <CareProtocol protocolId={automaticProtocol} title="Tomato — Early Blight: automatically selected care" />
        : <p className="result-note">{prediction?.status === 'ok'
          ? (language === 'ta' ? 'சமீபத்திய முடிவுக்கான வழிகாட்டல் கீழே உள்ளது. கையால் தேர்வு செய்யும் முறையிலும் குறிப்புகளைப் பார்க்கலாம்.' : 'Care guidance for the latest classification is shown below. The seven-leaf Early Blight / Powdery Mildew reference remains available in manual mode.')
          : (language === 'ta' ? 'மேலே இலையைப் படம் எடுக்கவும் அல்லது பதிவேற்றி ஆய்வு செய்யவும். துளசி மற்றும் சாம்பல் நோய்க்கு உறுதிசெய்த பின் கையால் தேர்வு செய்யவும்.' : 'Take or upload a leaf photo and analyze it above. Matching care steps will appear here automatically. Tulsi and Powdery Mildew require a confirmed issue in manual mode.')}</p>}
      {!automaticProtocol && prediction?.status === 'ok' && <DiseaseCare category={prediction.disease} />}
    </div> : <>
    <p className="scope-notice">{f('manualNote')}</p>
    <div className="form-grid">
      <div className="form-group">
        <label htmlFor="care-leaf-name">{f('leafName')}</label>
        <select id="care-leaf-name" className="form-control" value={leaf} onChange={(event) => setLeaf(event.target.value)}>
          <option value="">{f('chooseLeaf')}</option>
          {careData.leaf_names.map((name, index) => <option key={name} value={name}>{leafLabel(name,language,index)}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label htmlFor="care-issue">{f('issueName')}</label>
        <select id="care-issue" className="form-control" value={issue} onChange={(event) => setIssue(event.target.value)}>
          <option value="">{f('chooseIssue')}</option>
          {careData.issues.map((name) => <option key={name} value={name}>{f(name === 'Early Blight' ? 'early' : 'mildew')}</option>)}
        </select>
      </div>
    </div>
    {protocol ? <CareProtocol protocolId={entry.protocol_id} title={`${leaf} — ${issue}`} /> : <p className="result-note">{language === 'ta' ? 'வழிமுறைகளைக் காண இலையையும் நோயையும் தேர்வுசெய்யவும்.' : 'Select a leaf and issue to see the care steps. No treatment has been selected yet.'}</p>}
    </>}
  </section>;
}
