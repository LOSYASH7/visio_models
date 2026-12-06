import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TitleBar } from './components/titlebar/TitleBar';
import { TOKEN_KEY, GUEST_KEY } from './config';
import type { User } from './types/user';
import './i18n';
import './App.css';

// Lazy loading для страниц
const AuthPage = lazy(() => import('./pages/Auth/AuthPage'));
const RegisterPage = lazy(() => import('./pages/Auth/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/Dashboard/DashboardPage'));
const DocumentsPage = lazy(() => import('./pages/Document/DocumentsPage'));
const NewsPage = lazy(() => import('./pages/NewPage/NewPage'));
const ExternalPage = lazy(() => import('./pages/ExternalPage'));

// Вынесены из App, чтобы не пересоздаваться на каждый рендер
const ProtectedRoute = ({ isAuthed, children }: { isAuthed: boolean; children: ReactNode }) =>
  isAuthed ? <>{children}</> : <Navigate to="/auth" replace />;

const PublicRoute = ({ isAuthed, children }: { isAuthed: boolean; children: ReactNode }) =>
  !isAuthed ? <>{children}</> : <Navigate to="/dashboard" replace />;

declare global {
  interface Window {
    electronAPI?: {
      getAppVersion: () => Promise<string>;
      minimize: () => Promise<void>;
      maximize: () => Promise<void>;
      close: () => Promise<void>;
      platform: string;
    };
  }
}

const GUEST_USER: User = {
  id: 'guest',
  email: 'guest@visio.demo',
  name: 'Guest',
  fio: 'Guest',
  username: 'guest',
  role: 'GUEST',
  isGuest: true,
};

function readUserFromStorage(): User | null {
  if (localStorage.getItem(GUEST_KEY) === '1') return GUEST_USER;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (payload.exp && payload.exp < Date.now() / 1000) {
      localStorage.removeItem(TOKEN_KEY);
      return null;
    }
    return {
      ...payload,
      id: payload.sub || payload.user_id,
      email: payload.email || payload.sub,
      name: payload.name || payload.fio || '',
      role: payload.role || 'USER',
    };
  } catch (error) {
    console.error('Error decoding token:', error);
    localStorage.removeItem(TOKEN_KEY);
    return null;
  }
}

function App() {
  const [user, setUser] = useState<User | null>(readUserFromStorage);
  const isElectron = Boolean(window.electronAPI);
  const { t } = useTranslation('common');

  useEffect(() => {
    window.electronAPI?.getAppVersion()
      .then((version) => console.log('App version:', version))
      .catch(() => undefined);
  }, []);

  const login = useCallback((userData: User, token: string) => {
    localStorage.removeItem(GUEST_KEY);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(userData);
  }, []);

  const loginAsGuest = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.setItem(GUEST_KEY, '1');
    setUser(GUEST_USER);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(GUEST_KEY);
    setUser(null);
  }, []);

  const isAuthed = user !== null;

  return (
    <Router>
      <div className="App">
        {isElectron && <TitleBar />}
        <div className={isElectron ? 'app-content-with-titlebar' : 'app-content'}>
          <Suspense
            fallback={
              <div className="app-loading">
                <div className="loading-spinner"></div>
                <div className="loading-text">{t('loading')}</div>
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Navigate to={user ? "/dashboard" : "/auth"} replace />} />
              <Route path="/auth" element={<PublicRoute isAuthed={isAuthed}><AuthPage onLogin={login} onGuest={loginAsGuest} /></PublicRoute>} />
              <Route path="/signup" element={<PublicRoute isAuthed={isAuthed}><RegisterPage onLogin={login} /></PublicRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute isAuthed={isAuthed}><DashboardPage user={user} onLogout={logout} /></ProtectedRoute>} />
              <Route path="/documents" element={<ProtectedRoute isAuthed={isAuthed}><DocumentsPage /></ProtectedRoute>} />
              <Route path="/news" element={<ProtectedRoute isAuthed={isAuthed}><NewsPage /></ProtectedRoute>} />
              <Route path="/external" element={<ProtectedRoute isAuthed={isAuthed}><ExternalPage /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to={user ? "/dashboard" : "/auth"} replace />} />
            </Routes>
          </Suspense>
        </div>
      </div>
    </Router>
  );
}

export default App;