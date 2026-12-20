"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, EyeOff, Globe, Lock, Search } from "lucide-react";
import {
  CONTENT_TYPE_LABELS,
  formatByteSize,
  formatDateShort,
  pasteStorage,
  type Paste,
} from "@/lib/storage/paste-storage";

export function MyPastesSidebar() {
  const [pastes, setPastes] = useState<Paste[]>([]);
  const [search, setSearch] = useState("");
  const [mobileExpanded, setMobileExpanded] = useState(true);

  const loadPastes = useCallback(async () => {
    try {
      const data = await pasteStorage.getAllPastes({ includePrivate: true });
      setPastes(data);
    } catch {
      // Ignore sidebar load errors
    }
  }, []);

  useEffect(() => {
    loadPastes();
    const handler = () => {
      loadPastes();
    };
    window.addEventListener("mypaste:changed", handler);
    return () => window.removeEventListener("mypaste:changed", handler);
  }, [loadPastes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pastes;
    return pastes.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.contentType.toLowerCase().includes(q)
    );
  }, [pastes, search]);

  return (
    <aside className="panel-surface overflow-hidden">
      <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            My Pastes
          </h2>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] bg-[var(--bg-primary)] px-2 py-0.5 rounded-full border border-[var(--border-subtle)]">
            {pastes.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/dashboard"
            className="text-xs text-[var(--accent-blue)] hover:underline font-medium"
          >
            View All
          </Link>
          <button
            type="button"
            onClick={() => setMobileExpanded((prev) => !prev)}
            aria-label="Toggle My Pastes list"
            className="lg:hidden text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {mobileExpanded ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      <div className={`${mobileExpanded ? "block" : "hidden"} lg:block`}>
        <div className="p-3 border-b border-[var(--border-subtle)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search my pastes..."
              aria-label="Search my pastes"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            />
          </div>
        </div>

        <div className="divide-y divide-[var(--border-subtle)] max-h-[540px] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-5 text-xs text-[var(--text-secondary)] text-center">
              No pastes found.
            </div>
          ) : (
            filtered.map((paste) => (
              <Link
                key={paste.id}
                href={`/p/${paste.id}`}
                className="block px-4 py-2.5 hover:bg-[var(--bg-elevated)]/60 transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-blue)] truncate">
                    {paste.title}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0 text-[var(--text-secondary)]">
                    {paste.passwordProtected && (
                      <span title="Password protected">
                        <Lock className="w-3 h-3 text-amber-500" />
                      </span>
                    )}
                    {paste.visibility === "private" ? (
                      <span title="Private">
                        <EyeOff className="w-3 h-3 text-[var(--text-secondary)]" />
                      </span>
                    ) : (
                      <span title="Public">
                        <Globe className="w-3 h-3 text-[var(--accent-blue)]" />
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 mt-1 text-[11px] text-[var(--text-secondary)]">
                  <span>{CONTENT_TYPE_LABELS[paste.contentType]}</span>
                  <span>·</span>
                  <span>{formatByteSize(paste.sizeBytes)}</span>
                  <span>·</span>
                  <span>{formatDateShort(paste.createdAt)}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
