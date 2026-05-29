"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Badge } from "@/app/components/ui/badge";
import { Skeleton } from "@/app/components/ui/skeleton";
import { Separator } from "@/app/components/ui/separator";

type CacheEntry = {
  key: string;
  ttl: number | null;
  exists: boolean;
};

export default function KVPage() {
  const { t } = useTranslation();
  const [entries, setEntries] = useState<CacheEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCache = useCallback(async () => {
    const res = await fetch("/api/cache");
    if (res.ok) {
      const data = await res.json();
      setEntries(data.entries);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchCache(); }, [fetchCache]);

  const invalidate = async (key: string) => {
    await fetch(`/api/cache?key=${encodeURIComponent(key)}`, { method: "DELETE" });
    fetchCache();
  };

  const clearAll = async () => {
    await fetch("/api/cache?prefix=post:", { method: "DELETE" });
    fetchCache();
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Link href="/" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.dashboard")}
      </Link>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">{t("cache.title")}</h1>
        <Button variant="destructive" size="sm" onClick={clearAll}>
          {t("cache.clearPostCache")}
        </Button>
      </div>

      <Card className="mb-6">
        <CardContent className="pt-4 pb-4">
          <p className="text-sm text-muted-foreground">
            {t("cache.totalKeys")}{" "}
            <span className="text-foreground font-semibold">{entries.length}</span>
          </p>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="py-3">
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <p className="text-muted-foreground">{t("cache.empty")}</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <Card key={entry.key}>
              <CardContent className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <code className="text-sm text-primary font-mono truncate">{entry.key}</code>
                  <Badge variant={entry.exists ? "default" : "destructive"} className="shrink-0">
                    {entry.exists ? t("cache.alive") : t("cache.expired")}
                  </Badge>
                  {entry.ttl && (
                    <span className="text-xs text-muted-foreground shrink-0">TTL: {entry.ttl}s</span>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => invalidate(entry.key)}
                >
                  {t("cache.invalidate")}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
