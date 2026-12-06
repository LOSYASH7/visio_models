import { useMemo } from 'react';
import TokenManager from '../utils/token';
import { GUEST_KEY } from '../config';

interface AuthUser {
  id: number | string;
  role: string;
  isGuest: boolean;
}

// Текущий пользователь из токена (тот же ключ, под которым токен сохраняется при входе)
export const useAuth = () => {
  const user = useMemo<AuthUser | null>(() => {
    if (localStorage.getItem(GUEST_KEY) === '1') {
      return { id: 'guest', role: 'GUEST', isGuest: true };
    }
    const data = TokenManager.getUserFromToken();
    if (!data) return null;
    return { id: data.id, role: data.role || 'USER', isGuest: false };
  }, []);

  return { user };
};
