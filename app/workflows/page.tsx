"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

type WorkflowJob = {
  key: string;
  workflowId: string;
  status: string;
  postId: number;
  createdAt: string;
};

export default function WorkflowsPage() {
  const [jobs, setJobs] = useState<WorkflowJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [postId, setPostId] = useState("");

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
    if (!postId) return;
    await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId: Number(postId) }),
    });
    setPostId("");
    setTimeout(fetchJobs, 1000);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; Dashboard</Link>
      <h1 className="text-3xl font-bold mb-6">⚙️ Workflows & Queue</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-lg font-semibold mb-3">Pipeline: Post → Queue → Workflow → AI</h2>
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
            <li>Generate AI summary via Workers AI</li>
            <li>Suggest tags via Workers AI</li>
            <li>Cache result in KV</li>
            <li>Update D1 with AI metadata</li>
          </ol>
        </div>

        <form onSubmit={triggerWorkflow} className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-lg font-semibold mb-3">Trigger Manually</h2>
          <div className="flex gap-2">
            <input
              className="flex-1 bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-500"
              placeholder="Post ID"
              type="number"
              value={postId}
              onChange={(e) => setPostId(e.target.value)}
            />
            <button
              type="submit"
              className="bg-amber-600 hover:bg-amber-700 px-4 py-2 rounded font-medium"
            >
              Run
            </button>
          </div>
          <p className="text-xs text-gray-500 mt-2">Or just create a post in D1 — it auto-triggers via Queue</p>
        </form>
      </div>

      {loading ? (
        <p className="text-gray-400">Loading jobs...</p>
      ) : jobs.length === 0 ? (
        <div className="bg-gray-900 rounded-lg p-8 border border-gray-800 text-center">
          <p className="text-gray-500">No workflows yet. Create a post to trigger one!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div key={job.key} className="bg-gray-900 rounded-lg p-4 border border-gray-800 flex items-center justify-between">
              <div>
                <p className="font-medium">
                  Post #{job.postId}
                  <span className={`ml-2 text-xs px-2 py-0.5 rounded ${
                    job.status === "running" ? "bg-amber-900/50 text-amber-300" : "bg-green-900/50 text-green-300"
                  }`}>
                    {job.status}
                  </span>
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Workflow ID: {job.workflowId} &middot; Created: {job.createdAt}
                </p>
              </div>
              <Link
                href={`/d1/${job.postId}`}
                className="text-blue-400 hover:text-blue-300 text-sm"
              >
                View post &rarr;
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
