"use client";

import { useTranslation } from "react-i18next";
import { DashboardStats } from "./dashboard-stats";

export default function Dashboard() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 p-6">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          {t("home.title")}
        </h1>
        <p className="text-gray-400 mt-1">{t("home.subtitle")}</p>
      </header>

      <main className="p-6 max-w-6xl mx-auto">
        <DashboardStats />

        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-4">{t("home.howItWorks")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-400">
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">{t("home.step1.title")}</h3>
              <p>{t("home.step1.desc")}</p>
            </div>
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">{t("home.step2.title")}</h3>
              <p>{t("home.step2.desc")}</p>
            </div>
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">{t("home.step3.title")}</h3>
              <p>{t("home.step3.desc")}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
