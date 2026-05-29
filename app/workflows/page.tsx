"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { workflowSchema, type WorkflowValues } from "@/app/lib/schemas/workflow";
import { Card, CardContent, CardHeader, CardTitle } from "@/app/components/ui/card";
import { Button } from "@/app/components/ui/button";
import { Input } from "@/app/components/ui/input";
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

  const form = useForm<WorkflowValues>({
    resolver: zodResolver(workflowSchema),
    defaultValues: {
      postUid: "",
    },
  });

  const fetchJobs = useCallback(async () => {
    const res = await fetch("/api/workflows");
    if (res.ok) {
      const data = await res.json();
      setJobs(data.workflows);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchJobs(); }, [fetchJobs]);

  const onSubmit = async (values: WorkflowValues) => {
    await fetch("/api/workflows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    form.reset();
    setTimeout(fetchJobs, 1000);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Link href="/" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.dashboard")}
      </Link>
      <h1 className="text-3xl font-bold mb-6">{t("workflows.title")}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("workflows.pipeline")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-4">
              <Badge variant="secondary">Post created</Badge>
              <span>&rarr;</span>
              <Badge variant="outline">Queue</Badge>
              <span>&rarr;</span>
              <Badge variant="secondary">Workflow</Badge>
              <span>&rarr;</span>
              <Badge>AI</Badge>
            </div>
            <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
              <li>{t("workflows.step.summary")}</li>
              <li>{t("workflows.step.tags")}</li>
              <li>{t("workflows.step.cache")}</li>
              <li>{t("workflows.step.update")}</li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("workflows.trigger")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                <FormField
                  control={form.control}
                  name="postUid"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{t("workflows.postUidPlaceholder")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t("workflows.postUidPlaceholder")}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">
                  {t("workflows.run")}
                </Button>
                <p className="text-xs text-muted-foreground">{t("workflows.triggerInfo")}</p>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>


      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <Card key={i}>
              <CardContent className="py-4">
                <Skeleton className="h-4 w-1/3 mb-2" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <p className="text-muted-foreground">{t("workflows.empty")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <Card key={job.key}>
              <CardContent className="py-4 flex items-center justify-between">
                <div>
                  <p className="font-medium flex items-center gap-2">
                    {t("workflows.postLabel", { uid: job.postUid })}
                    <Badge variant={job.status === "running" ? "outline" : "default"}>
                      {job.status}
                    </Badge>
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("workflows.workflowId")} {job.workflowId} &middot; {t("workflows.created")} {job.createdAt}
                  </p>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href={`/d1/${job.postUid}`}>{t("workflows.viewPost")}</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
