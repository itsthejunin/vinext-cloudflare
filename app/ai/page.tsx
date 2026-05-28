"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AiAction = "summarize" | "tags" | "chat";

export default function AiPage() {
  const { t } = useTranslation();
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
      setResult(data.result ?? t("ai.noResponse"));
      setModel(data.model ?? "");
    } catch {
      setResult(t("ai.error"));
    }
    setLoading(false);
  };

  const placeholders: Record<AiAction, string> = {
    chat: t("ai.placeholder.chat"),
    summarize: t("ai.placeholder.summarize"),
    tags: t("ai.placeholder.tags"),
  };

  const actionLabels: Record<AiAction, string> = {
    chat: t("ai.action.chat"),
    summarize: t("ai.action.summarize"),
    tags: t("ai.action.tags"),
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Link href="/" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.dashboard")}
      </Link>
      <h1 className="text-3xl font-bold mb-6">{t("ai.title")}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t("ai.input")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={run} className="space-y-4">
              <Tabs value={action} onValueChange={(v) => setAction(v as AiAction)}>
                <TabsList className="w-full">
                  {(["chat", "summarize", "tags"] as AiAction[]).map((a) => (
                    <TabsTrigger key={a} value={a} className="flex-1">
                      {actionLabels[a]}
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              <Textarea
                placeholder={placeholders[action]}
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? t("ai.processing") : t("ai.runAction", { action: actionLabels[action] })}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("ai.output")}</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : result ? (
              <>
                <p className="text-foreground whitespace-pre-wrap">{result}</p>
                {model && (
                  <p className="text-xs text-muted-foreground mt-4">{t("ai.model")} {model}</p>
                )}
              </>
            ) : (
              <p className="text-muted-foreground">{t("ai.empty")}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
