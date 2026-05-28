import en from "../locales/en/translation.json";
import ptBR from "../locales/pt-BR/translation.json";
import es from "../locales/es/translation.json";

const resources: Record<string, Record<string, string>> = {
  en,
  "pt-BR": ptBR,
  es,
};

type TFunction = (key: string, params?: Record<string, string | number>) => string;

export function getTranslations(lang: string): TFunction {
  const translations = resources[lang] ?? resources.en;

  return (key: string, params?: Record<string, string | number>) => {
    let value = translations[key];
    if (!value) {
      value = resources.en[key] ?? key;
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        value = value.replace(`{{${k}}}`, String(v));
      }
    }
    return value;
  };
}

export function detectLanguage(cookie?: string | null): string {
  if (!cookie) return "en";
  const match = cookie.match(/(?:^|;\s*)lang=([a-z]{2}(-[A-Z]{2})?)/);
  return match?.[1] ?? "en";
}
