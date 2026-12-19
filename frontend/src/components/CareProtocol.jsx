import careData from '../data/leafCareLookup.json';
import { tamilProtocols, tamilApplication } from '../data/tamilCare';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';

const tamilTitles = ['உறுதிசெய்து செடியைத் தயாரிக்கவும்','இயற்கை / மருந்தில்லா முறை','லேபிள் அனுமதிக்கும் ரசாயன மாற்று','அனுமதிக்கப்பட்ட தயாரிப்பைப் பயன்படுத்துதல்','தொடர் கண்காணிப்பு மற்றும் அறுவடை'];

function Steps({ title, items }) {
  return <section><h3>{title}</h3><ol>{items.map((step) => <li key={step}>{step}</li>)}</ol></section>;
}

export default function CareProtocol({ protocolId, title }) {
  const { language } = useI18n();
  const tamil = language === 'ta';
  const protocol = tamil ? tamilProtocols[protocolId] : careData.protocols[protocolId];
  if (!protocol) return null;
  const stepTitle = (i, english) => tamil ? `${i + 1}. ${tamilTitles[i]}` : english;
  return <div className="care-details" aria-live="polite">
      {!['en','ta'].includes(language) && <p className="result-note">{translate('fallbackCare',language)}</p>}
      <h3>{tamil ? (protocolId.startsWith('tulsi') ? 'துளசி' : 'தக்காளி') + ' · ' + (protocolId.endsWith('early_blight') ? 'முன் கருகல்' : 'சாம்பல் நோய்') : title}</h3>
      <p className="warning-banner">{protocol.summary}</p>
      <p className="result-note">{protocol.evidence_note}</p>
      <Steps title={stepTitle(0,'1. Confirm and prepare the plant')} items={protocol.start_steps} />
      <Steps title={stepTitle(1,'2. Organic / nonchemical option')} items={protocol.organic_steps} />
      <Steps title={stepTitle(2,'3. Chemical alternative, where labelled')} items={protocol.chemical_steps} />
      <p className="scope-notice">{tamil ? 'இயற்கை மற்றும் ரசாயன முறைகள் மாற்றுகள். அவற்றைத் தானாகக் கலக்க வேண்டாம். எல்லாப் பயிர்களுக்கும் ஒரே அளவோ உறுதியான குணமோ இல்லை.' : 'Organic and chemical options are alternatives, not instructions to mix them. No universal dose or guaranteed cure applies to every product and plant.'}</p>
      <Steps title={stepTitle(3,'4. How to prepare and apply a permitted product')} items={tamil ? tamilApplication : careData.application_steps} />
      <Steps title={stepTitle(4,'5. Follow-up and harvest')} items={protocol.follow_up_steps} />
      <h3>{tamil ? 'ஆதாரங்களும் பயிர் வரம்பும்' : 'Sources and crop scope'}</h3>
      <ul>{careData.protocols[protocolId].source_ids.map((id) => <li key={id}><a href={careData.sources[id].url} target="_blank" rel="noopener noreferrer">{careData.sources[id].title}</a></li>)}</ul>
    </div>;
}
