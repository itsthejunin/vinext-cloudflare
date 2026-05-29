"use client";

import { useTranslation } from "react-i18next";
import { DashboardStats } from "./dashboard-stats";
import { AuthCTA } from "@/app/components/auth-cta";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Separator } from "@/app/components/ui/separator";

export default function Dashboard() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b p-6">
        <h1 className="text-3xl font-bold">{t("home.title")}</h1>
        <p className="text-muted-foreground mt-1">{t("home.subtitle")}</p>
      </header>

      <main className="p-6 max-w-6xl mx-auto">
        <DashboardStats />

        <Separator className="my-10" />

        <section className="mb-10">
          <h2 className="text-2xl font-bold mb-4">Auth Demo</h2>
          <AuthCTA />
        </section>

        <Separator className="my-10" />

        <section>
          <h2 className="text-2xl font-bold mb-4">{t("home.howItWorks")}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("home.step1.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{t("home.step1.desc")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("home.step2.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{t("home.step2.desc")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("home.step3.title")}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{t("home.step3.desc")}</p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
    </div>
  );
}
