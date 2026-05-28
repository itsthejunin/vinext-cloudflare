"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";

type UploadedFile = {
  key: string;
  size: number;
  type: string;
  uploaded: string;
};

export default function R2Page() {
  const { t } = useTranslation();
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const fetchFiles = useCallback(async () => {
    const res = await fetch("/api/upload");
    if (res.ok) {
      const data = await res.json();
      setFiles(data.files);
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchFiles(); }, [fetchFiles]);

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) return;

    setUploading(true);
    const form = new FormData();
    form.append("file", file);
    await fetch("/api/upload", { method: "POST", body: form });
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
    fetchFiles();
  };

  const remove = async (key: string) => {
    await fetch("/api/upload", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
    });
    fetchFiles();
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <Link href="/" className="text-primary hover:underline text-sm mb-4 inline-block">
        &larr; {t("nav.dashboard")}
      </Link>
      <h1 className="text-3xl font-bold mb-6">{t("r2.title")}</h1>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{t("r2.uploadFile")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={upload} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="file">File</Label>
              <input
                ref={fileRef}
                id="file"
                type="file"
                className="block w-full text-sm text-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
              />
            </div>
            <Button type="submit" disabled={uploading}>
              {uploading ? t("r2.uploading") : t("r2.uploadButton")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="pt-4">
                <Skeleton className="h-8 w-8 mb-2 rounded" />
                <Skeleton className="h-4 w-3/4 mb-1" />
                <Skeleton className="h-3 w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : files.length === 0 ? (
        <p className="text-muted-foreground">{t("r2.empty")}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((file) => (
            <Card key={file.key}>
              <CardContent className="pt-4">
                <div className="text-3xl mb-2">
                  {file.type.startsWith("image/") ? "🖼️" : "📄"}
                </div>
                <p className="font-medium text-sm truncate mb-1" title={file.key}>
                  {file.key}
                </p>
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs text-muted-foreground">{formatSize(file.size)}</span>
                  <Badge variant="outline" className="text-xs">{file.type}</Badge>
                </div>
                <div className="flex gap-2">
                  {file.type.startsWith("image/") && (
                    <Button asChild variant="secondary" size="sm">
                      <a href={`/api/upload/${file.key}`} target="_blank">
                        {t("r2.view")}
                      </a>
                    </Button>
                  )}
                  <Button variant="destructive" size="sm" onClick={() => remove(file.key)}>
                    {t("r2.delete")}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
