import type { User } from '../../types/user';
// RegisterPage.tsx
import Register from '../../components/Auth/Register';
import styles from './Auth.module.css';
import { AuthAside } from './AuthAside';

interface RegisterPageProps {
  onLogin: (user: User, token: string) => void;
}

export const RegisterPage = ({ onLogin }: RegisterPageProps) => {
  return (
    <div className={styles.page}>
      <AuthAside />

      {/* Правая часть - вместо Auth ставим Register */}
      <div className={styles.right}>
        <div className={`${styles.formCard} ${styles.formCardWide}`}>
          <Register onLogin={onLogin} />
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
