import { useState } from 'react';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import ObjectDetection from '../../components/dashboard/ObjectDetection/ObjectDetection';
import ProfilePage from '../UserPage/Profile';
import DocumentsPage from '../Document/DocumentsPage';
import HomeOverview from './HomeOverview';
import type { User } from '../../types/user';
import { clearHistory } from '../../utils/detectionHistory';
import {
  IconChart,
  IconFile,
  IconGlobe,
  IconHome,
  IconLogo,
  IconLogout,
  IconScan,
  IconSettings,
  IconUser,
} from '../../components/ui/Icons';
import './DashboardPage.css';

interface DashboardPageProps {
  user: User | null;
  onLogout: () => void;
}

type DashboardTab = 'home' | 'yolo' | 'documents' | 'profile' | 'analytics' | 'settings';

const NAV: Array<{ id: DashboardTab; icon: ComponentType<{ size?: number }> }> = [
  { id: 'home', icon: IconHome },
  { id: 'yolo', icon: IconScan },
  { id: 'documents', icon: IconFile },
  { id: 'profile', icon: IconUser },
  { id: 'analytics', icon: IconChart },
  { id: 'settings', icon: IconSettings },
];

export const DashboardPage = ({ user, onLogout }: DashboardPageProps) => {
  const { t, i18n } = useTranslation(['dashboard', 'common', 'auth']);
  const [activeTab, setActiveTab] = useState<DashboardTab>('home');
  const [detectionMode, setDetectionMode] = useState<'upload' | 'camera'>('upload');
  const [historyCleared, setHistoryCleared] = useState(false);

  const displayName = String(user?.name || user?.fio || user?.email || 'U');
  const initials = displayName.trim().charAt(0).toUpperCase();
  const isRu = i18n.language?.startsWith('ru');
  const toggleLanguage = () => i18n.changeLanguage(isRu ? 'en' : 'ru');

  const openDetection = (mode: 'upload' | 'camera') => {
    setDetectionMode(mode);
    setActiveTab('yolo');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return (
          <HomeOverview
            user={user}
            onOpenDetection={openDetection}
            onOpenDocuments={() => setActiveTab('documents')}
          />
        );
      case 'yolo':
        return <ObjectDetection key={detectionMode} initialMode={detectionMode} />;
      case 'profile':
        return <ProfilePage user={user} onLogout={onLogout} />;
      case 'documents':
        return <DocumentsPage />;
      case 'analytics':
        return (
          <div className="vz-card vz-placeholder">
            <IconChart size={28} />
            <h2>{t('dashboard:analytics.title')}</h2>
            <p>{t('dashboard:analytics.comingSoon')}</p>
          </div>
        );
      case 'settings':
        return (
          <div className="vz-settings">
            <div className="vz-card vz-setting-row">
              <div>
                <div className="vz-card-title">{t('dashboard:settings.language')}</div>
                <div className="vz-muted-sm">{t('dashboard:settings.languageHint')}</div>
              </div>
              <div className="vz-segmented vz-segmented--inline">
                <button className={!isRu ? 'active' : ''} onClick={() => i18n.changeLanguage('en')}>English</button>
                <button className={isRu ? 'active' : ''} onClick={() => i18n.changeLanguage('ru')}>Русский</button>
              </div>
            </div>
            <div className="vz-card vz-setting-row">
              <div>
                <div className="vz-card-title">{t('dashboard:settings.history')}</div>
                <div className="vz-muted-sm">{t('dashboard:settings.historyHint')}</div>
              </div>
              <button
                className="vz-btn vz-btn--ghost"
                onClick={() => {
                  clearHistory();
                  setHistoryCleared(true);
                }}
                disabled={historyCleared}
              >
                {historyCleared ? t('dashboard:settings.cleared') : t('dashboard:settings.clear')}
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="vz-shell">
      <header className="vz-topbar">
        <div className="vz-brand">
          <IconLogo size={26} />
          <span>VISIO</span>
        </div>

        <nav className="vz-nav" aria-label="Main">
          {NAV.map(({ id, icon: Icon }) => (
            <button
              key={id}
              className={`vz-nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => (id === 'yolo' ? openDetection('upload') : setActiveTab(id))}
            >
              <Icon size={16} />
              <span>{t(`dashboard:nav.${id}`)}</span>
            </button>
          ))}
        </nav>

        <div className="vz-actions">
          <button className="vz-round-btn" onClick={toggleLanguage} title={t('dashboard:settings.language')}>
            <IconGlobe size={17} />
            <span className="vz-round-label">{isRu ? 'RU' : 'EN'}</span>
          </button>
          <button className="vz-round-btn" onClick={onLogout} title={t('auth:logout')}>
            <IconLogout size={17} />
          </button>
          <button className="vz-avatar" onClick={() => setActiveTab('profile')} title={displayName}>
            {initials}
          </button>
        </div>
      </header>

      <main className="vz-main">
        {activeTab !== 'home' && (
          <div className="vz-page-head">
            <h1>{t(`dashboard:titles.${activeTab}`)}</h1>
            {user?.isGuest && <span className="vz-chip">{t('dashboard:guest')}</span>}
          </div>
        )}
        {renderContent()}
      </main>
    </div>
  );
};

export default DashboardPage;
