export const i18nConfig = {
    fallbackLng: 'en',
    supportedLngs: ['en', 'ru'],
    // ru-RU, en-US и т.п. сводим к ru / en
    nonExplicitSupportedLngs: true,
    load: 'languageOnly' as const,
    defaultNS: 'common',

    detection: {
        order: ['localStorage', 'navigator',  'htmlTag'],
        caches: ['localStorage'],
    },

    backend: {
        loadPath: '/locales/{{lng}}/{{ns}}.json',
    },

    interpolation: {
        escapeValue: false,
    },

    debug: import.meta.env.DEV,

    ns: ['common', 'auth', 'profile', 'dashboard'],
};