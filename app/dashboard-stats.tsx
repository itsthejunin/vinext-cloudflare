"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getStats } from "../lib/actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Badge } from "@/app/components/ui/badge";

type Stat = { label: string; value: string | number; href: string; icon: string };

const defaultStats: Stat[] = [
  { label: "Posts", value: "—", href: "/d1", icon: "📝" },
  { label: "Cache", value: "—", href: "/kv", icon: "⚡" },
  { label: "Files", value: "—", href: "/r2", icon: "📁" },
  { label: "AI", value: "Online", href: "/ai", icon: "🤖" },
  { label: "Workflows", value: "—", href: "/workflows", icon: "⚙️" },
];

export function DashboardStats() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(defaultStats);

  useEffect(() => {
    getStats().then((data) => {
      setStats([
        { label: t("stats.posts"), value: data.posts, href: "/d1", icon: "📝" },
        { label: t("stats.cache"), value: data.cacheKeys, href: "/kv", icon: "⚡" },
        { label: t("stats.files"), value: data.uploads, href: "/r2", icon: "📁" },
        { label: t("stats.ai"), value: data.ai, href: "/ai", icon: "🤖" },
        { label: t("stats.workflows"), value: data.workflows, href: "/workflows", icon: "⚙️" },
      ]);
    });
  }, [t]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {stats.map((s) => (
        <a key={s.label} href={s.href}>
          <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl">{s.icon}</span>
                <Badge variant="outline">{s.label}</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <CardTitle className="text-4xl font-bold">{s.value}</CardTitle>
            </CardContent>
          </Card>
        </a>
      ))}
    </div>
  );
}
