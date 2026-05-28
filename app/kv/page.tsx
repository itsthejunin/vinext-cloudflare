"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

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
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.dashboard")}</Link>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">⚡ {t("cache.title")}</h1>
        <button
          onClick={clearAll}
          className="text-sm bg-red-900/50 hover:bg-red-800/50 text-red-300 px-3 py-1 rounded"
        >
          {t("cache.clearPostCache")}
        </button>
      </div>

      <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 mb-6">
        <p className="text-sm text-gray-400">
          {t("cache.totalKeys")} <span className="text-white font-semibold">{entries.length}</span>
        </p>
      </div>

      {loading ? (
        <p className="text-gray-400">{t("cache.loading")}</p>
      ) : entries.length === 0 ? (
        <p className="text-gray-500">{t("cache.empty")}</p>
      ) : (
        <div className="space-y-2">
          {entries.map((entry) => (
            <div key={entry.key} className="bg-gray-900 rounded-lg p-3 border border-gray-800 flex items-center justify-between">
              <div>
                <code className="text-sm text-blue-300">{entry.key}</code>
                <span className={`ml-2 text-xs ${entry.exists ? "text-green-400" : "text-red-400"}`}>
                  {entry.exists ? t("cache.alive") : t("cache.expired")}
                </span>
                {entry.ttl && (
                  <span className="ml-2 text-xs text-gray-500">TTL: {entry.ttl}s</span>
                )}
              </div>
              <button
                onClick={() => invalidate(entry.key)}
                className="text-xs bg-gray-800 hover:bg-gray-700 px-2 py-1 rounded"
              >
                {t("cache.invalidate")}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
