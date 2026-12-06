import type { User } from '../../types/user';
// AuthPage.tsx
import { useState } from 'react';
import Auth from '../../components/Auth/Auth';
import { useTranslation } from 'react-i18next';
import styles from './Auth.module.css';
import { AuthAside } from './AuthAside';

interface AuthPageProps {
  onLogin: (user: User, token: string) => void;
  onGuest: () => void;
}

export const AuthPage = ({ onLogin, onGuest }: AuthPageProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const { t } = useTranslation('auth');

  const handleLogin = async (user: User, token: string) => {
    setIsLoading(true);
    try {
      await onLogin(user, token);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <AuthAside />

      {/* Правая часть - форма авторизации */}
      <div className={styles.right}>
        <div className={styles.formCard}>
          <Auth onLogin={handleLogin} isLoading={isLoading} />

          <div className={styles.guestBlock}>
            <button type="button" className={styles.guestBtn} onClick={onGuest}>
              {t('tryDemo')}
            </button>
            <p className={styles.guestHint}>{t('tryDemoHint')}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
