"use client";

import Link from "next/link";
import {
  Edit3,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Lock,
  Trash2,
} from "lucide-react";
import type { Paste } from "@/lib/storage/types";
import {
  CONTENT_TYPE_LABELS,
  EXPIRATION_LABELS,
  formatDateShort,
} from "@/lib/storage/utils";
import { toast } from "sonner";

interface PasteTableProps {
  pastes: Paste[];
  onDelete?: (paste: Paste) => void;
}

export function PasteTable({ pastes, onDelete }: PasteTableProps) {
  const handleCopyUrl = async (id: string) => {
    try {
      const url =
        typeof window !== "undefined"
          ? `${window.location.origin}/p/${id}`
          : `/p/${id}`;
      await navigator.clipboard.writeText(url);
      toast.success("Share URL copied to clipboard");
    } catch {
      toast.error("Failed to copy URL");
    }
  };

  return (
    <div className="panel-surface overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <th className="py-3 px-4 font-medium">Paste Name</th>
              <th className="py-3 px-4 font-medium">Content Type</th>
              <th className="py-3 px-4 font-medium">Visibility</th>
              <th className="py-3 px-4 font-medium">Password Protected</th>
              <th className="py-3 px-4 font-medium">Created</th>
              <th className="py-3 px-4 font-medium">Expiration</th>
              <th className="py-3 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {pastes.map((paste) => (
              <tr
                key={paste.id}
                className="hover:bg-[var(--bg-elevated)]/50 transition-colors"
              >
                <td className="py-3 px-4 max-w-xs">
                  <Link
                    href={`/p/${paste.id}`}
                    className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-blue)] transition-colors block truncate"
                  >
                    {paste.title}
                  </Link>
                  <code className="text-[11px] font-mono text-[var(--text-secondary)]">
                    /p/{paste.id}
                  </code>
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                  {CONTENT_TYPE_LABELS[paste.contentType]}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {paste.visibility === "private" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                      <EyeOff className="w-3 h-3" />
                      Private
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]">
                      <Globe className="w-3 h-3" />
                      Public
                    </span>
                  )}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {paste.passwordProtected ? (
                    <span className="inline-flex items-center gap-1 text-amber-500">
                      <Lock className="w-3 h-3" />
                      Yes
                    </span>
                  ) : (
                    <span className="text-[var(--text-secondary)]">No</span>
                  )}
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                  {formatDateShort(paste.createdAt)}
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                  {EXPIRATION_LABELS[paste.expirationOption]}
                </td>
                <td className="py-3 px-4 whitespace-nowrap text-right">
                  <div className="inline-flex items-center justify-end gap-1 text-[var(--text-secondary)]">
                    <Link
                      href={`/p/${paste.id}`}
                      title="View"
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-blue)] transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/p/${paste.id}/edit`}
                      title="Edit"
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-blue)] transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(paste.id)}
                      title="Copy URL"
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                    </button>
                    {onDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(paste)}
                        title="Delete"
                        className="p-1.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-500 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
