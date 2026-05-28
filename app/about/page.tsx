"use client";

import { useTranslation } from "react-i18next";

export default function AboutPage() {
  const { t } = useTranslation();

  return (
    <main>
      <h1>{t("about.title")}</h1>
      <p>{t("about.description")}</p>
      <p>{t("about.rsc")}</p>
      <a href="/">{t("nav.backToHome")}</a>
    </main>
  );
}
