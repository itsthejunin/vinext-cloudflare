"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { postSchema, type PostValues } from "@/app/lib/schemas/post";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
import { Textarea } from "@/app/components/ui/textarea";
import { Badge } from "@/app/components/ui/badge";
import { Skeleton } from "@/app/components/ui/skeleton";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/app/components/ui/form";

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
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const form = useForm<PostValues>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      content: "",
    },
  });

  const fetchPosts = useCallback(async () => {
    const res = await fetch("/api/posts");
    if (res.ok) setPosts(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const onSubmit = async (values: PostValues) => {
    setCreating(true);
    await fetch("/api/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    form.reset();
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
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("d1.titlePlaceholder")}</FormLabel>
                    <FormControl>
                      <Input placeholder={t("d1.titlePlaceholder")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t("d1.contentPlaceholder")}</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder={t("d1.contentPlaceholder")}
                        rows={5}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex items-center gap-3">
                <Button type="submit" disabled={creating}>
                  {creating ? t("d1.creating") : t("d1.createButton")}
                </Button>
                <p className="text-xs text-muted-foreground">{t("d1.triggerInfo")}</p>
              </div>
            </form>
          </Form>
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
