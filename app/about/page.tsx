"use client";

import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";

export default function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">{t("about.title")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">{t("about.description")}</p>
          <p className="text-muted-foreground">{t("about.rsc")}</p>
          <Button asChild variant="outline">
            <a href="/">{t("nav.backToHome")}</a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
