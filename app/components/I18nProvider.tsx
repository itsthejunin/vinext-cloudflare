"use client";

import { useState, useEffect, useCallback, ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import { createI18nInstance } from "../../lib/i18n-client";

function getInitialLanguage(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|;\s*)lang=([a-z]{2}(-[A-Z]{2})?)/);
  if (match?.[1]) return match[1];
  if (navigator.language) return navigator.language;
  return "en";
}

const instances = new Map<string, ReturnType<typeof createI18nInstance>>();

function getInstance(lang: string) {
  if (!instances.has(lang)) {
    instances.set(lang, createI18nInstance(lang));
  }
  return instances.get(lang)!;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<string>("en");

  useEffect(() => {
    const detected = getInitialLanguage();
    setLang(detected);
  }, []);

  const instance = getInstance(lang);

  const switchLanguage = useCallback((newLang: string) => {
    document.cookie = `lang=${newLang}; path=/; max-age=31536000`;
    setLang(newLang);
  }, []);

  const instanceWithSwitch = instance;
  (instanceWithSwitch as Record<string, unknown>).__switchLanguage = switchLanguage;

  return (
    <I18nextProvider i18n={instanceWithSwitch} defaultNS="translation">
      {children}
    </I18nextProvider>
  );
}
