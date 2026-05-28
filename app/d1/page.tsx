"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

type Post = {
  uid: string;
  title: string;
  ai_summary: string | null;
  ai_tags: string | null;
  created_at: string;
};

export default function D1Page() {
  const { t } = useTranslation();
  const [posts, setPosts] = useState<Post[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchPosts = useCallback(async () => {
    const res = await fetch("/api/posts");
    if (res.ok) setPosts(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const createPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !content) return;
    setCreating(true);
    await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, content }),
    });
    setTitle("");
    setContent("");
    setCreating(false);
    fetchPosts();
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.dashboard")}</Link>
      <h1 className="text-3xl font-bold mb-6">📝 {t("d1.title")}</h1>

      <form onSubmit={createPost} className="bg-gray-900 rounded-lg p-4 border border-gray-800 mb-8">
        <h2 className="text-xl font-semibold mb-3">{t("d1.createPost")}</h2>
        <input
          className="w-full bg-gray-800 rounded px-3 py-2 mb-3 text-white placeholder-gray-500"
          placeholder={t("d1.titlePlaceholder")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full bg-gray-800 rounded px-3 py-2 mb-3 text-white placeholder-gray-500"
          placeholder={t("d1.contentPlaceholder")}
          rows={5}
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          type="submit"
          disabled={creating}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800/50 px-4 py-2 rounded font-medium"
        >
          {creating ? t("d1.creating") : t("d1.createButton")}
        </button>
        <p className="text-xs text-gray-500 mt-2">{t("d1.triggerInfo")}</p>
      </form>

      {loading ? (
        <p className="text-gray-400">{t("d1.loading")}</p>
      ) : posts.length === 0 ? (
        <p className="text-gray-500">{t("d1.empty")}</p>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link key={post.uid} href={`/d1/${post.uid}`}>
              <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 hover:border-blue-500/50 transition-colors">
                <div className="flex justify-between items-start">
                  <h3 className="text-lg font-semibold">{post.title}</h3>
                  <span className="text-xs text-gray-500">{post.created_at}</span>
                </div>
                {post.ai_summary && (
                  <p className="text-sm text-gray-400 mt-2 line-clamp-2">{post.ai_summary}</p>
                )}
                {post.ai_tags && (
                  <div className="flex gap-2 mt-2">
                    {post.ai_tags.split(",").map((tag) => (
                      <span key={tag.trim()} className="text-xs bg-blue-900/50 text-blue-300 px-2 py-0.5 rounded">
                        {tag.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
