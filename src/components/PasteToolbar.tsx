"use client";

import Link from "next/link";
import {
  Download,
  Edit3,
  ExternalLink,
  Printer,
  Trash2,
} from "lucide-react";
import type { Paste } from "@/lib/storage/types";
import { CopyButton } from "./CopyButton";

interface PasteToolbarProps {
  paste: Paste;
  onDownload: () => void;
  onPrint: () => void;
  onDelete: () => void;
}

export function PasteToolbar({
  paste,
  onDownload,
  onPrint,
  onDelete,
}: PasteToolbarProps) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <CopyButton
        text={paste.content}
        label="Copy"
        toastMessage="Paste content copied"
      />

      <a
        href={`/raw/${paste.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors"
      >
        <ExternalLink className="w-3.5 h-3.5" />
        <span>Raw</span>
      </a>

      <button
        type="button"
        onClick={onDownload}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Download</span>
      </button>

      <Link
        href={`/p/${paste.id}/edit`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors"
      >
        <Edit3 className="w-3.5 h-3.5" />
        <span>Edit</span>
      </Link>

      <button
        type="button"
        onClick={onPrint}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
      >
        <Printer className="w-3.5 h-3.5" />
        <span>Print</span>
      </button>

      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
        <span>Delete</span>
      </button>
    </div>
  );
}
