"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { aiFormSchema, type AiFormValues, type AiAction } from "@/lib/schemas/ai";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Textarea } from "@/app/components/ui/textarea";
import { Skeleton } from "@/app/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/app/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/app/components/ui/form";

export default function AiPage() {
  const { t } = useTranslation();
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState("");

  const form = useForm<AiFormValues>({
    resolver: zodResolver(aiFormSchema),
    defaultValues: {
      action: "chat",
      text: "",
    },
  });

  const run = async (values: AiFormValues) => {
    setLoading(true);
    setResult("");

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json();
      setResult(data.result ?? t("ai.noResponse"));
      setModel(data.model ?? "");
    } catch {
      setResult(t("ai.error"));
    }
    setLoading(false);
  };

  const currentAction = form.watch("action");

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
            <Form {...form}>
              <form onSubmit={form.handleSubmit(run)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="action"
                  render={({ field }) => (
                    <FormItem>
                      <Tabs value={field.value} onValueChange={field.onChange}>
                        <TabsList className="w-full">
                          {(["chat", "summarize", "tags"] as AiAction[]).map((a) => (
                            <TabsTrigger key={a} value={a} className="flex-1">
                              {actionLabels[a]}
                            </TabsTrigger>
                          ))}
                        </TabsList>
                      </Tabs>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="text"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <Textarea
                          placeholder={placeholders[currentAction]}
                          rows={8}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? t("ai.processing") : t("ai.runAction", { action: actionLabels[currentAction] })}
                </Button>
              </form>
            </Form>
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
