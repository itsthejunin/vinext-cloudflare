import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "../locales/en/translation.json";
import ptBR from "../locales/pt-BR/translation.json";
import es from "../locales/es/translation.json";

export function createI18nInstance(language: string) {
  const instance = i18n.createInstance();

  instance.use(initReactI18next).init({
    resources: {
      en: { translation: en },
      "pt-BR": { translation: ptBR },
      es: { translation: es },
    },
    lng: language,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });

  return instance;
}
