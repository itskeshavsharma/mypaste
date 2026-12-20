"use client";

import Link from "next/link";
import {
  Calendar,
  Copy,
  Edit3,
  ExternalLink,
  FileCode2,
  GitFork,
  Trash2,
} from "lucide-react";
import type { Paste } from "@/lib/storage/types";
import {
  CONTENT_TYPE_LABELS,
  formatByteSize,
  formatDateShort,
} from "@/lib/storage/utils";
import { toast } from "sonner";

interface PasteCardProps {
  paste: Paste;
  onClone?: (paste: Paste) => void;
  onDelete?: (paste: Paste) => void;
}

export function PasteCard({ paste, onClone, onDelete }: PasteCardProps) {
  const previewLines = paste.content.split(/\r\n|\r|\n/).slice(0, 4).join("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(paste.content);
      toast.success("Paste content copied");
    } catch {
      toast.error("Failed to copy");
    }
  };

  return (
    <article className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--border-strong)] transition-all duration-200 group">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              href={`/paste/${paste.id}`}
              className="font-editorial text-xl font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold)] transition-colors line-clamp-1"
            >
              {paste.title}
            </Link>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[var(--text-secondary)]">
              <code className="font-mono text-[var(--accent-gold)] bg-[var(--accent-gold-soft)] px-1.5 py-0.5 rounded">
                {paste.id}
              </code>
              <span>·</span>
              <span>{formatByteSize(paste.sizeBytes)}</span>
            </div>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--accent-lavender)]">
            <FileCode2 className="w-3 h-3" />
            {CONTENT_TYPE_LABELS[paste.contentType]}
          </span>
        </div>

        <pre className="text-xs font-mono text-[var(--text-secondary)] bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-xl p-3 overflow-hidden line-clamp-4 whitespace-pre-wrap break-words leading-relaxed">
          {previewLines}
        </pre>
      </div>

      <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1" title="Created">
            <Calendar className="w-3.5 h-3.5" />
            {formatDateShort(paste.createdAt)}
          </span>
          <span className="hidden sm:inline">
            Updated {formatDateShort(paste.updatedAt)}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            title="Copy content"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <a
            href={`/api/pastes/${paste.id}/raw`}
            target="_blank"
            rel="noopener noreferrer"
            title="Open raw content"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-gold)] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Link
            href={`/paste/${paste.id}/edit`}
            title="Edit paste"
            className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-gold)] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5" />
          </Link>
          {onClone && (
            <button
              type="button"
              onClick={() => onClone(paste)}
              title="Clone paste"
              className="p-1.5 rounded-lg hover:bg-[var(--bg-secondary)] hover:text-[var(--accent-gold)] transition-colors cursor-pointer"
            >
              <GitFork className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(paste)}
              title="Delete paste"
              className="p-1.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-400 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
