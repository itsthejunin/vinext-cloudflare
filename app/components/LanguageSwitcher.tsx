"use client";

import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";

const languages = [
  { code: "en", flag: "🇺🇸" },
  { code: "pt-BR", flag: "🇧🇷" },
  { code: "es", flag: "🇪🇸" },
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);

  const switchLang = useCallback(
    (code: string) => {
      const switchFn = (i18n as Record<string, unknown>).__switchLanguage as
        | ((lang: string) => void)
        | undefined;
      if (switchFn) {
        switchFn(code);
        i18n.changeLanguage(code);
      }
      setOpen(false);
    },
    [i18n],
  );

  const current = languages.find((l) => l.code === i18n.language) ?? languages[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="text-sm bg-gray-800 hover:bg-gray-700 px-2 py-1 rounded"
      >
        {current.flag}
      </button>
      {open && (
        <div className="absolute right-0 mt-1 bg-gray-800 rounded border border-gray-700 shadow-lg z-50">
          {languages.map((l) => (
            <button
              key={l.code}
              onClick={() => switchLang(l.code)}
              className={`block w-full text-left px-3 py-1.5 text-sm hover:bg-gray-700 ${
                l.code === i18n.language ? "text-blue-400" : "text-gray-300"
              }`}
            >
              {l.flag} {l.code}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
