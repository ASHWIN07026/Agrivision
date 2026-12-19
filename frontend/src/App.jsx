import { clearRetiredAccountSession } from './utils/retiredAccounts';
import FarmIntelligence from './components/FarmIntelligence';
import PlantAssistant from './components/PlantAssistant';
import LeafArea from './components/LeafArea';
import OverviewPanel from './components/OverviewPanel';
import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import Header from './components/Header';
import DiseaseCard from './components/DiseaseCard';
import LeafCareLookup from './components/LeafCareLookup';
import YieldCard from './components/YieldCard';
import MarketplaceCard from './components/MarketplaceCard';
import SuppliesCard from './components/SuppliesCard';
import { I18nProvider } from './i18n/I18nContext';
import { readJsonResponse } from './utils/apiResponse';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const INITIAL_STATUS = {
  api_available: false,
  disease_model_available: false,
  yield_model_available: false,
  disease_supported_categories: [],
  shop_provider_configured: false,
};

function Dashboard() {
  const [activePanel, setActivePanel] = useState(() => {
    const requested = new URLSearchParams(window.location.search).get('panel');
    return ['dashboard', 'disease', 'yield', 'supplies'].includes(requested) ? requested : 'dashboard';
  });
  const [modelStatus, setModelStatus] = useState(INITIAL_STATUS);
  const [yieldOptions, setYieldOptions] = useState(null);
  const [apiError, setApiError] = useState(false);
  const [healthAttempt, setHealthAttempt] = useState(0);
  const [diseaseResult, setDiseaseResult] = useState(null);

  useEffect(() => {
    try { clearRetiredAccountSession(window.localStorage); } catch { /* Storage may be unavailable. */ }
    let cancelled = false;

    const loadStatus = async () => {
      try {
        const response = await fetch(`${API_BASE}/api/health`);
        if (!response.ok) throw new Error(`API health check failed (${response.status}).`);
        const status = await readJsonResponse(response);
        if (cancelled) return;
        setModelStatus({ ...status, api_available: true });
        setApiError(false);

        if (status.yield_model_available) {
          const optionsResponse = await fetch(`${API_BASE}/api/yield/options`);
          if (!optionsResponse.ok) throw new Error(`Yield options unavailable (${optionsResponse.status}).`);
          const options = await readJsonResponse(optionsResponse);
          if (!cancelled) setYieldOptions(options);
        }
      } catch (error) {
        if (cancelled) return;
        setApiError(true);
      }
    };

    loadStatus();
    return () => {
      cancelled = true;
    };
  }, [healthAttempt]);

  return (
    <>
      <Navbar
        activePanel={activePanel}
        onPanelChange={setActivePanel}
      />
      <div className="dashboard-container">
        <Header modelStatus={modelStatus} apiError={apiError} onRetry={() => setHealthAttempt(n => n + 1)} />
        <main id="main-content" className="module-panels">
          <section id="panel-dashboard" role="tabpanel" aria-labelledby="tab-dashboard" hidden={activePanel !== 'dashboard'}>
            <OverviewPanel modelStatus={modelStatus} onNavigate={setActivePanel} />
            <FarmIntelligence modelStatus={modelStatus} />
            <PlantAssistant />
          </section>
          <section
            id="panel-disease"
            className="tab-panel"
            role="tabpanel"
            aria-labelledby="tab-disease"
            tabIndex={0}
            hidden={activePanel !== 'disease'}
          >
            <DiseaseCard modelStatus={modelStatus} onResultChange={setDiseaseResult} />
            <LeafCareLookup prediction={diseaseResult} />
            <LeafArea />
          </section>
          <section
            id="panel-yield"
            className="tab-panel"
            role="tabpanel"
            aria-labelledby="tab-yield"
            tabIndex={0}
            hidden={activePanel !== 'yield'}
          >
            <YieldCard modelStatus={modelStatus} options={yieldOptions} />
          </section>
          <section
            id="panel-supplies"
            className="tab-panel"
            role="tabpanel"
            aria-labelledby="tab-supplies"
            tabIndex={0}
            hidden={activePanel !== 'supplies'}
          >
            <SuppliesCard />
            <MarketplaceCard />
          </section>
        </main>
      </div>
    </>
  );
}

function App() {
  return (
    <I18nProvider>
      <Dashboard />
    </I18nProvider>
  );
}

export default App;
