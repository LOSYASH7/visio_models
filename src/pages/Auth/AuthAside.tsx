import { useTranslation } from 'react-i18next';
import { IconCamera, IconLogo, IconScan, IconUpload } from '../../components/ui/Icons';
import styles from './Auth.module.css';

// Левая часть страниц входа и регистрации
export const AuthAside = () => {
  const { t } = useTranslation('auth');
  return (
    <div className={styles.left}>
      <div className={styles.brand}>
        <IconLogo size={28} />
        <span>VISIO</span>
      </div>

      {/* Декоративное превью распознавания */}
      <div className={styles.preview} aria-hidden>
        <div className={styles.box} style={{ left: '8%', top: '18%', width: '26%', height: '64%', ['--c' as string]: 'var(--c1)' }}>
          <span>person 98%</span>
        </div>
        <div className={styles.box} style={{ left: '40%', top: '44%', width: '40%', height: '36%', ['--c' as string]: 'var(--c2)' }}>
          <span>car 91%</span>
        </div>
        <div className={styles.box} style={{ left: '84%', top: '58%', width: '11%', height: '22%', ['--c' as string]: 'var(--c3)' }}>
          <span>dog 87%</span>
        </div>
        <div className={styles.scanLine} />
      </div>

      <div className={styles.heroCard}>
        <div className={styles.heroLabel}>{t('aside.label')}</div>
        <h1 className={styles.heroTitle}>{t('aside.title')}</h1>
        <p className={styles.heroText}>{t('aside.text')}</p>
      </div>

      <ul className={styles.features}>
        <li>
          <span className={styles.featureIcon}><IconUpload size={18} /></span>
          <div>
            <div className={styles.featureTitle}>{t('aside.f1')}</div>
            <div className={styles.featureText}>{t('aside.f1Text')}</div>
          </div>
        </li>
        <li>
          <span className={styles.featureIcon}><IconCamera size={18} /></span>
          <div>
            <div className={styles.featureTitle}>{t('aside.f2')}</div>
            <div className={styles.featureText}>{t('aside.f2Text')}</div>
          </div>
        </li>
        <li>
          <span className={styles.featureIcon}><IconScan size={18} /></span>
          <div>
            <div className={styles.featureTitle}>{t('aside.f3')}</div>
            <div className={styles.featureText}>{t('aside.f3Text')}</div>
          </div>
        </li>
      </ul>
    </div>
  );
};
