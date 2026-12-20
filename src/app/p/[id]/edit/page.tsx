"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, FileWarning } from "lucide-react";
import { pasteStorage, type Paste } from "@/lib/storage/paste-storage";
import { PasteForm } from "@/components/PasteForm";
import { LoadingState } from "@/components/LoadingState";
import { MyPastesSidebar } from "@/components/MyPastesSidebar";

export default function EditPastePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";

  const [paste, setPaste] = useState<Paste | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const found = await pasteStorage.getPasteById(id);
      if (!active) return;
      setPaste(found);
      setLoading(false);
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <LoadingState label="Loading paste editor..." />
      </div>
    );
  }

  if (!paste) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="panel-surface p-8 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-500">
            <FileWarning className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">
            Paste Not Found or Private
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Unable to edit paste <code className="font-mono text-[var(--accent-blue)]">{id}</code>.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="min-w-0 space-y-3">
          <Link
            href={`/p/${paste.id}`}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--accent-blue)] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Paste</span>
          </Link>
          <PasteForm mode="edit" initialPaste={paste} />
        </div>
        <div className="min-w-0">
          <MyPastesSidebar />
        </div>
      </div>
    </div>
  );
}
