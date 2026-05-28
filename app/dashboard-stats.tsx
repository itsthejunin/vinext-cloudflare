"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { getStats } from "../lib/actions";

type Stat = { label: string; value: string | number; href: string; color: string; icon: string };

const defaultStats: Stat[] = [
  { label: "Posts", value: "—", href: "/d1", color: "from-blue-500 to-blue-700", icon: "📝" },
  { label: "Cache", value: "—", href: "/kv", color: "from-green-500 to-green-700", icon: "⚡" },
  { label: "Files", value: "—", href: "/r2", color: "from-purple-500 to-purple-700", icon: "📁" },
  { label: "AI", value: "Online", href: "/ai", color: "from-pink-500 to-pink-700", icon: "🤖" },
  { label: "Workflows", value: "—", href: "/workflows", color: "from-amber-500 to-amber-700", icon: "⚙️" },
];

export function DashboardStats() {
  const { t } = useTranslation();
  const [stats, setStats] = useState(defaultStats);

  useEffect(() => {
    getStats().then((data) => {
      setStats([
        { label: t("stats.posts"), value: data.posts, href: "/d1", color: "from-blue-500 to-blue-700", icon: "📝" },
        { label: t("stats.cache"), value: data.cacheKeys, href: "/kv", color: "from-green-500 to-green-700", icon: "⚡" },
        { label: t("stats.files"), value: data.uploads, href: "/r2", color: "from-purple-500 to-purple-700", icon: "📁" },
        { label: t("stats.ai"), value: data.ai, href: "/ai", color: "from-pink-500 to-pink-700", icon: "🤖" },
        { label: t("stats.workflows"), value: data.workflows, href: "/workflows", color: "from-amber-500 to-amber-700", icon: "⚙️" },
      ]);
    });
  }, [t]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {stats.map((s) => (
        <a key={s.label} href={s.href}>
          <div className={`rounded-xl bg-gradient-to-br ${s.color} p-6 hover:scale-[1.02] transition-transform cursor-pointer`}>
            <div className="text-4xl mb-3">{s.icon}</div>
            <div className="text-4xl font-bold mb-1">{s.value}</div>
            <div className="text-xl font-semibold mb-1">{s.label}</div>
          </div>
        </a>
      ))}
    </div>
  );
}
