import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';

export default function SourceNote({ source, url, timestamp, generated = false }) {
  const { language, locale } = useI18n();
  const f = key => translate(key, language);
  const date = timestamp && !Number.isNaN(Date.parse(timestamp)) ? new Date(timestamp).toLocaleString(locale) : null;
  return <p className="result-note">
    {source && <>{f('source')}: {url ? <a href={url} target="_blank" rel="noopener noreferrer">{source}</a> : source}</>}
    {date && <> · {f(generated ? 'generated' : 'retrieved')}: {date}</>}
  </p>;
}
