// Пользователь приложения (данные из JWT или гость)
export interface User {
  id: number | string;
  email: string;
  name?: string;
  fio?: string;
  username?: string;
  companyName?: string;
  role?: string;
  isGuest?: boolean;
  [key: string]: unknown;
}
