"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";

type Post = {
  uid: string;
  title: string;
  aiSummary: string | null;
  aiTags: string | null;
  createdAt: string | null;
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
    <div className="min-h-screen bg-background p-6">
      <Link href="/" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.dashboard")}
      </Link>
      <h1 className="text-3xl font-bold mb-6">{t("d1.title")}</h1>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{t("d1.createPost")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={createPost} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t("d1.titlePlaceholder")}</Label>
              <Input
                id="title"
                placeholder={t("d1.titlePlaceholder")}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content">{t("d1.contentPlaceholder")}</Label>
              <Textarea
                id="content"
                placeholder={t("d1.contentPlaceholder")}
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" disabled={creating}>
                {creating ? t("d1.creating") : t("d1.createButton")}
              </Button>
              <p className="text-xs text-muted-foreground">{t("d1.triggerInfo")}</p>
            </div>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <Skeleton className="h-5 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <p className="text-muted-foreground">{t("d1.empty")}</p>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <Link key={post.uid} href={`/d1/${post.uid}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer">
                <CardContent className="pt-4 pb-4">
                  <div className="flex justify-between items-start">
                    <h3 className="text-base font-semibold">{post.title}</h3>
                    <span className="text-xs text-muted-foreground">{post.createdAt}</span>
                  </div>
                  {post.aiSummary && (
                    <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{post.aiSummary}</p>
                  )}
                  {post.aiTags && (
                    <div className="flex gap-2 mt-2 flex-wrap">
                      {post.aiTags.split(",").map((tag) => (
                        <Badge key={tag.trim()} variant="secondary">{tag.trim()}</Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
