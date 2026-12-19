import NearbyShopsCard from './NearbyShopsCard';
import { useI18n } from '../i18n/I18nContext';
import { translate } from '../i18n/farmTranslations';
const links = [
 ['seeds','https://www.agribegri.com/seeds'],
 ['fertilizer','https://www.agribegri.com/fertilizers'],
 ['protection','https://www.agribegri.com/crop-protection'],
 ['irrigation','https://www.agribegri.com/buy-online-irrigation-products-online-in-india.php'],
];
export default function MarketplaceCard() {
 const {language}=useI18n(); const f=k=>translate(k,language);
 return <section className="market-panel" aria-labelledby="shopping-title">
   <h2 className="card-title" id="shopping-title">{f('buy')}</h2>
   <p className="scope-notice">{f('external')} · AgriBegri</p>
   <div className="form-grid">{links.map(([key,url])=><a key={key} className="btn btn-secondary" href={url} target="_blank" rel="noopener noreferrer">{f(key)} ↗</a>)}</div>
   <p><a className="btn btn-secondary" href="https://www.agribegri.com/collections/today_offers.php" target="_blank" rel="noopener noreferrer">{f('offers')} ↗</a>{' '}
   <a href="https://www.agribegri.com/" target="_blank" rel="noopener noreferrer">AgriBegri ↗</a></p>
   <NearbyShopsCard />
 </section>;
}
