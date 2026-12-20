"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import {
  CONTENT_TYPE_LABELS,
  formatByteSize,
  formatDateShort,
  pasteStorage,
  type Paste,
} from "@/lib/storage/paste-storage";
import { MyPastesSidebar } from "@/components/MyPastesSidebar";

export default function HomePage() {
  const [recentPublic, setRecentPublic] = useState<Paste[]>([]);

  useEffect(() => {
    pasteStorage
      .getAllPastes({ includePrivate: false })
      .then((list) => setRecentPublic(list.slice(0, 8)))
      .catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <div className="panel-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                MyPaste — Text &amp; JSON Snippet Hosting
              </h1>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                Create, manage, and share text snippets, code, and JSON
                configurations with direct raw endpoints.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/create"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create New Paste</span>
              </Link>
              <Link
                href="/dashboard"
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors"
              >
                Dashboard
              </Link>
            </div>
          </div>

          <div className="panel-surface overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Recent Public Pastes
              </h2>
              <Link
                href="/dashboard"
                className="text-xs font-medium text-[var(--accent-blue)] hover:underline"
              >
                View All
              </Link>
            </div>

            {recentPublic.length === 0 ? (
              <div className="p-6 text-xs text-[var(--text-secondary)] text-center">
                No public pastes available yet.
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentPublic.map((paste) => (
                  <Link
                    key={paste.id}
                    href={`/p/${paste.id}`}
                    className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-[var(--bg-elevated)]/50 transition-colors group"
                  >
                    <div className="min-w-0">
                      <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] transition-colors block truncate">
                        {paste.title}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                        /p/{paste.id}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)] shrink-0">
                      <span>{CONTENT_TYPE_LABELS[paste.contentType]}</span>
                      <span>{formatByteSize(paste.sizeBytes)}</span>
                      <span className="hidden sm:inline">
                        {formatDateShort(paste.createdAt)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <MyPastesSidebar />
        </div>
      </div>
    </div>
  );
}
