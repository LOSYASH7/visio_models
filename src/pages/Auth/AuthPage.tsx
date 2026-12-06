import type { User } from '../../types/user';
// AuthPage.tsx
import { useState } from 'react';
import Auth from '../../components/Auth/Auth';
import { useTranslation } from 'react-i18next';
import styles from './Auth.module.css';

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
      {/* Левая часть - информационный блок */}
      <div className={styles.left}>
        <div className={styles.sidebarContent}>
          <h1 className={styles.logo}>VISIO</h1>
          <p className={styles.tagline}>БУДУЩЕЕ ЗА НАМИ</p>

          <ul className={styles.features}>
            <li>Безопасный доступ к панели управления</li>
            <li>Мощные инструменты аналитики</li>
            <li>Простое управление пользователями</li>
            <li>Интуитивный интерфейс</li>
            <li>Реальное время обновления данных</li>
            <li>Поддержка 24/7</li>
          </ul>

          <div className={styles.testimonial}>
            <div className={styles.testimonialContent}>
              «Лучшая админ‑панель, которую я использовал. Экономит часы работы ежедневно.»
            </div>
            <div className={styles.testimonialAuthor}>
              <div className={styles.authorAvatar}>АС</div>
              <div className={styles.authorInfo}>
                <div className={styles.authorName}>Анатолий Сандаровский</div>
                <div className={styles.authorRole}>БВТ2304</div>
              </div>
            </div>
          </div>
        </div>
      </div>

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
