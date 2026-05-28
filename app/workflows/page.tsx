"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

type WorkflowJob = {
  key: string;
  workflowId: string;
  status: string;
  postUid: string;
  createdAt: string;
};

export default function WorkflowsPage() {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState<WorkflowJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [postUid, setPostUid] = useState("");

  const fetchJobs = useCallback(async () => {
    const res = await fetch("/api/workflows");
    if (res.ok) {
      const data = await res.json();
      setJobs(data.workflows);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const triggerWorkflow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postUid) return;
    await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postUid }),
    });
    setPostUid("");
    setTimeout(fetchJobs, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.dashboard")}</Link>
      <h1 className="text-3xl font-bold mb-6">⚙️ {t("workflows.title")}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-lg font-semibold mb-3">{t("workflows.pipeline")}</h2>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <span className="bg-blue-900/50 text-blue-300 px-2 py-1 rounded">Post created</span>
            <span>&rarr;</span>
            <span className="bg-amber-900/50 text-amber-300 px-2 py-1 rounded">Queue</span>
            <span>&rarr;</span>
            <span className="bg-green-900/50 text-green-300 px-2 py-1 rounded">Workflow</span>
            <span>&rarr;</span>
            <span className="bg-pink-900/50 text-pink-300 px-2 py-1 rounded">AI</span>
          </div>
          <ol className="mt-4 text-sm text-gray-400 space-y-1 list-decimal list-inside">
            <li>{t("workflows.step.summary")}</li>
            <li>{t("workflows.step.tags")}</li>
            <li>{t("workflows.step.cache")}</li>
            <li>{t("workflows.step.update")}</li>
          </ol>
        </div>

        <form onSubmit={triggerWorkflow} className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-lg font-semibold mb-3">{t("workflows.trigger")}</h2>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-500"
              placeholder={t("workflows.postUidPlaceholder")}
              value={postUid}
              onChange={(e) => setPostUid(e.target.value)}
            />
            <button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 px-4 py-2 rounded font-medium"
            >
              {t("workflows.run")}
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">{t("workflows.triggerInfo")}</p>
        </form>
      </div>

      {loading ? (
        <p className="text-gray-400">{t("workflows.loading")}</p>
      ) : jobs.length === 0 ? (
        <div className="bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <p className="text-gray-500">{t("workflows.empty")}</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div key={job.key} className="bg-gray-900 rounded-lg p-4 border border-gray-800 flex items-center justify-between">
              <div>
                <p className="font-medium">
                  {t("workflows.postLabel", { uid: job.postUid })}
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded ${
                    job.status === "running" ? "bg-amber-900/50 text-amber-300" : "bg-green-900/50 text-green-300"
                  }`}>
                    {job.status}
                  </span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {t("workflows.workflowId")} {job.workflowId} &middot; {t("workflows.created")} {job.createdAt}
                </p>
              </div>
              <Link
                href={`/d1/${job.postUid}`}
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                {t("workflows.viewPost")}
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
