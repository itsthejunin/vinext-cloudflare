"use client";

import { useState } from "react";
import Link from "next/link";

type AiAction = "summarize" | "tags" | "chat";

export default function AiPage() {
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [action, setAction] = useState<AiAction>("chat");
  const [model, setModel] = useState("");

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text) return;
    setLoading(true);
    setResult("");

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, text }),
      });
      const data = await res.json();
      setResult(data.result ?? "No response");
      setModel(data.model ?? "");
    } catch {
      setResult("Error calling AI API");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; Dashboard</Link>
      <h1 className="text-3xl font-bold mb-6">🤖 Workers AI Playground</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-xl font-semibold mb-3">Input</h2>
          <form onSubmit={run}>
            <div className="flex gap-2 mb-3">
              {(["chat", "summarize", "tags"] as AiAction[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setAction(a)}
                  className={`px-3 py-1.5 rounded text-sm font-medium ${
                    action === a
                      ? "bg-pink-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:text-white"
                  }`}
                >
                  {a === "chat" ? "Chat" : a === "summarize" ? "Summarize" : "Tags"}
                </button>
              ))}
            </div>
            <textarea
              className="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-500 mb-3"
              placeholder={
                action === "chat"
                  ? "Ask anything..."
                  : action === "summarize"
                  ? "Paste text to summarize..."
                  : "Paste content to extract tags..."
              }
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <button
              type="submit"
              disabled={loading}
              className="bg-pink-600 hover:bg-pink-700 disabled:bg-pink-800/50 px-4 py-2 rounded font-medium"
            >
              {loading ? "Processing..." : `Run ${action}`}
            </button>
          </form>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <h2 className="text-xl font-semibold mb-3">Output</h2>
          {loading ? (
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-gray-800 rounded w-3/4"></div>
              <div className="h-4 bg-gray-800 rounded w-1/2"></div>
              <div className="h-4 bg-gray-800 rounded w-5/6"></div>
            </div>
          ) : result ? (
            <>
              <p className="text-gray-200 whitespace-pre-wrap">{result}</p>
              {model && <p className="text-xs text-gray-500 mt-4">Model: {model}</p>}
            </>
          ) : (
            <p className="text-gray-500">Run an action to see results here.</p>
          )}
        </div>
      </div>
    </div>
  );
}
