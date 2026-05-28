"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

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
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <Link href="/" className="text-blue-400 hover:text-blue-300 mb-4 block">&larr; {t("nav.dashboard")}</Link>
      <h1 className="text-3xl font-bold mb-6">📁 {t("r2.title")}</h1>

      <form onSubmit={upload} className="bg-gray-900 rounded-lg p-4 border border-gray-800 mb-8">
        <h2 className="text-xl font-semibold mb-3">{t("r2.uploadFile")}</h2>
        <input
          ref={fileRef}
          type="file"
          className="block w-full text-gray-300 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white hover:file:bg-blue-700 mb-3"
        />
        <button
          type="submit"
          disabled={uploading}
          className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800/50 px-4 py-2 rounded font-medium"
        >
          {uploading ? t("r2.uploading") : t("r2.uploadButton")}
        </button>
      </form>

      {loading ? (
        <p className="text-gray-400">{t("r2.loading")}</p>
      ) : files.length === 0 ? (
        <p className="text-gray-500">{t("r2.empty")}</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {files.map((file) => (
            <div key={file.key} className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <div className="text-3xl mb-2">
                {file.type.startsWith("image/") ? "🖼️" : "📄"}
              </div>
              <p className="font-medium text-sm truncate" title={file.key}>{file.key}</p>
              <div className="text-xs text-gray-500 mt-1">
                {formatSize(file.size)} &middot; {file.type}
              </div>
              <div className="flex gap-2 mt-3">
                {file.type.startsWith("image/") && (
                  <a
                    href={`/api/upload/${file.key}`}
                    target="_blank"
                    className="text-xs bg-blue-900/50 text-blue-300 px-2 py-1 rounded hover:bg-blue-800/50"
                  >
                    {t("r2.view")}
                  </a>
                )}
                <button
                  onClick={() => remove(file.key)}
                  className="text-xs bg-red-900/50 text-red-300 px-2 py-1 rounded hover:bg-red-800/50"
                >
                  {t("r2.delete")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
