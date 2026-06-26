import { useState, useEffect } from 'react';
import type { AppState, DiagnosisAnswers, DiagnosisScore, MarketingLevel } from './types';
import type { AuthState, Company } from './types/auth';
import { sampleState } from './utils/sampleData';
import { loadAuth, saveAuth, getDataKey, getCurrentCompany } from './utils/auth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import Diagnosis from './pages/Diagnosis';
import Dashboard from './pages/Dashboard';
import QRManager from './pages/QRManager';
import FlyerRegistry from './pages/FlyerRegistry';
import AdBudget from './pages/AdBudget';
import SNSManager from './pages/SNSManager';
import LINEManager from './pages/LINEManager';
import HomepageAnalysis from './pages/HomepageAnalysis';
import InstagramAnalysis from './pages/InstagramAnalysis';
import YouTubeAnalysis from './pages/YouTubeAnalysis';
import LineAnalysis from './pages/LineAnalysis';
import PortalAnalysis from './pages/PortalAnalysis';
import GoogleBizAnalysis from './pages/GoogleBizAnalysis';
import CompetitorAnalysis from './pages/CompetitorAnalysis';
import CompetitorFlyer from './pages/CompetitorFlyer';
import WeeklyReport from './pages/WeeklyReport';
import ImprovementTasks from './pages/ImprovementTasks';
import PDCAManagement from './pages/PDCAManagement';
import ChannelStatus from './pages/ChannelStatus';
import ChallengeScore from './pages/ChallengeScore';
import PriorityMap from './pages/PriorityMap';
import AnalysisDashboard from './pages/AnalysisDashboard';
import ShindanResults from './pages/ShindanResults';
import './index.css';

type Page =
  | 'dashboard' | 'diagnosis' | 'qrmanager' | 'flyerregistry' | 'adbudget'
  | 'snsmanager' | 'linemanager' | 'homepage' | 'instagram' | 'youtube' | 'line' | 'portal'
  | 'googlebiz' | 'competitor' | 'competitorflyer' | 'report'
  | 'tasks' | 'pdca' | 'channels' | 'challenge' | 'prioritymap' | 'analysis' | 'shindan';

function loadStateForCompany(companyId: string): AppState {
  try {
    const key = getDataKey(companyId);
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved) as AppState;
      // Merge with sampleState defaults for any missing new fields
      const defaults = { qrCodes: [] as AppState['qrCodes'], flyerEntries: [] as AppState['flyerEntries'], adEntries: [] as AppState['adEntries'], snsAccounts: [] as AppState['snsAccounts'], lineAccounts: [] as AppState['lineAccounts'] };
      return { ...sampleState, ...defaults, ...parsed };
    }
  } catch {}
  return { ...sampleState, qrCodes: [], flyerEntries: [], adEntries: [] };
}

function saveStateForCompany(companyId: string, state: AppState) {
  try { localStorage.setItem(getDataKey(companyId), JSON.stringify(state)); } catch {}
}

export default function App() {
  const [auth, setAuth] = useState<AuthState>(() => loadAuth());
  const [state, setState] = useState<AppState>({ ...sampleState, qrCodes: [], flyerEntries: [], adEntries: [], snsAccounts: [], lineAccounts: [] });
  const [page, setPage] = useState<Page>('dashboard');

  const company = getCurrentCompany(auth);

  useEffect(() => {
    saveAuth(auth);
    if (auth.currentCompanyId) {
      const companyState = loadStateForCompany(auth.currentCompanyId);
      setState(companyState);
      setPage(companyState.diagnosed ? 'dashboard' : 'diagnosis');
    }
  }, [auth.currentCompanyId]);

  useEffect(() => {
    if (auth.currentCompanyId) {
      saveStateForCompany(auth.currentCompanyId, state);
    }
  }, [state]);

  const updateState = (update: Partial<AppState>) => {
    setState(prev => ({ ...prev, ...update }));
  };

  const handleDiagnosisComplete = (answers: DiagnosisAnswers, level: number, score?: DiagnosisScore) => {
    updateState({ diagnosed: true, level: level as MarketingLevel, diagnosisAnswers: answers, ...(score ? { diagnosisScore: score } : {}) });
    setPage('dashboard');
  };

  const handleAuth = (newAuth: AuthState, _company: Company) => { setAuth(newAuth); };

  const handleLogout = () => {
    setAuth(prev => ({ ...prev, currentCompanyId: null }));
    setState({ ...sampleState, qrCodes: [], flyerEntries: [], adEntries: [], snsAccounts: [], lineAccounts: [] });
    setPage('dashboard');
  };

  const handleReset = () => {
    if (!auth.currentCompanyId) return;
    const key = getDataKey(auth.currentCompanyId);
    localStorage.removeItem(key);
    const fresh = { ...sampleState, qrCodes: [], flyerEntries: [], adEntries: [], snsAccounts: [], lineAccounts: [] };
    setState(fresh);
    setPage('diagnosis');
  };

  if (!auth.currentCompanyId || !company) {
    return <LoginPage auth={auth} onAuth={handleAuth} />;
  }

  if (!state.diagnosed) {
    return (
      <Diagnosis
        onComplete={handleDiagnosisComplete}
        companyName={company.name}
        onCompanyNameChange={name => updateState({ companyName: name })}
      />
    );
  }

  const nav = (p: string) => setPage(p as Page);

  const renderPage = () => {
    switch (page) {
      case 'dashboard':     return <Dashboard state={state} onNavigate={nav} />;
      case 'diagnosis':     return <Diagnosis onComplete={handleDiagnosisComplete} companyName={company.name} onCompanyNameChange={name => updateState({ companyName: name })} />;
      case 'qrmanager':    return <QRManager state={state} onUpdate={updateState} />;
      case 'flyerregistry': return <FlyerRegistry state={state} onUpdate={updateState} />;
      case 'adbudget':      return <AdBudget state={state} onUpdate={updateState} />;
      case 'snsmanager':    return <SNSManager state={state} onUpdate={updateState} />;
      case 'linemanager':   return <LINEManager state={state} onUpdate={updateState} />;
      case 'homepage':      return <HomepageAnalysis state={state} onUpdate={updateState} />;
      case 'instagram':     return <InstagramAnalysis state={state} onUpdate={updateState} />;
      case 'youtube':       return <YouTubeAnalysis state={state} onUpdate={updateState} />;
      case 'line':          return <LineAnalysis state={state} onUpdate={updateState} />;
      case 'portal':        return <PortalAnalysis state={state} onUpdate={updateState} />;
      case 'googlebiz':     return <GoogleBizAnalysis state={state} onUpdate={updateState} />;
      case 'competitor':    return <CompetitorAnalysis state={state} onUpdate={updateState} />;
      case 'competitorflyer': return <CompetitorFlyer state={state} onUpdate={updateState} />;
      case 'report':        return <WeeklyReport state={state} />;
      case 'tasks':         return <ImprovementTasks state={state} onUpdate={updateState} />;
      case 'pdca':          return <PDCAManagement state={state} onUpdate={updateState} />;
      case 'channels':      return <ChannelStatus state={state} onUpdate={updateState} onNavigate={nav} />;
      case 'challenge':     return <ChallengeScore state={state} onNavigate={nav} />;
      case 'prioritymap':   return <PriorityMap state={state} onNavigate={nav} />;
      case 'analysis':      return <AnalysisDashboard state={state} onUpdate={updateState} onNavigate={nav} />;
      case 'shindan':       return <ShindanResults />;
      default:              return <Dashboard state={state} onNavigate={nav} />;
    }
  };

  return (
    <Layout currentPage={page} onNavigate={p => setPage(p as Page)} companyName={company.name} level={state.level} onLogout={handleLogout} onReset={handleReset}>
      {renderPage()}
    </Layout>
  );
}
