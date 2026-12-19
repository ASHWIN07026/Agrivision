import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';
export default function OverviewPanel({ modelStatus, onNavigate }) {
  const {language,t} = useI18n();
  const f = k => translate(k,language);
  return <section className="card module-card"><h2 className="card-title">{f('dashboard')}</h2><p>{f('dashboardNote')}</p>
    <div className="dashboard-tiles">{[
      ['disease',f('analyze'),modelStatus.disease_model_available ? t('status.ready') : t('status.unavailable')],
      ['yield',f('yieldTile'),modelStatus.yield_model_available ? t('status.ready') : t('status.unavailable')],
      ['supplies',t('nav.supplies'),f('buy')],
    ].map(([id,title,note])=><button className="dashboard-tile" key={id} onClick={()=>onNavigate(id)}><strong>{title}</strong><span>{note}</span></button>)}</div>
  </section>;
}
