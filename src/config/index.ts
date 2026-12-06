// Адрес бэкенда задаётся в .env (см. .env.example)
export const API_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

// Ключи localStorage
export const TOKEN_KEY = 'authToken';
export const GUEST_KEY = 'guestMode';
