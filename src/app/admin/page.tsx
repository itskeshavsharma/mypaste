"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, Eye, Lock, Plus, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  isAdminSessionActive,
  setAdminSessionActive,
} from "@/lib/security/crypto";
import {
  CONTENT_TYPE_LABELS,
  formatDateShort,
  pasteStorage,
  type Paste,
  type PasteExpiration,
  type PasteVisibility,
} from "@/lib/storage/paste-storage";
import { SearchBar } from "@/components/SearchBar";
import { DeleteConfirmationModal } from "@/components/DeleteConfirmationModal";
import { LoadingState } from "@/components/LoadingState";

export default function AdminPage() {
  const [authorized, setAuthorized] = useState(false);
  const [pastes, setPastes] = useState<Paste[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Paste | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setAuthorized(isAdminSessionActive());
  }, []);

  const loadPastes = useCallback(async () => {
    setLoading(true);
    try {
      const data = await pasteStorage.getAllPastes({
        includeExpired: true,
        includePrivate: authorized,
        isAdmin: authorized,
      });
      setPastes(data);
    } catch {
      toast.error("Failed to load pastes");
    } finally {
      setLoading(false);
    }
  }, [authorized]);

  useEffect(() => {
    loadPastes();
  }, [loadPastes]);

  const handleToggleAdmin = () => {
    const next = !authorized;
    setAdminSessionActive(next);
    setAuthorized(next);
    toast.success(
      next
        ? "Local dev admin session enabled"
        : "Admin session locked — private pastes hidden"
    );
  };

  const handleVisibilityChange = async (
    paste: Paste,
    visibility: PasteVisibility
  ) => {
    try {
      const updated = await pasteStorage.updatePaste(paste.id, { visibility });
      setPastes((prev) =>
        prev.map((p) => (p.id === paste.id ? updated : p))
      );
      toast.success(`Visibility set to ${visibility}`);
    } catch {
      toast.error("Failed to update visibility");
    }
  };

  const handleExpirationChange = async (
    paste: Paste,
    expirationOption: PasteExpiration
  ) => {
    try {
      const updated = await pasteStorage.updatePaste(paste.id, {
        expirationOption,
      });
      setPastes((prev) =>
        prev.map((p) => (p.id === paste.id ? updated : p))
      );
      toast.success("Expiration updated");
    } catch {
      toast.error("Failed to update expiration");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await pasteStorage.deletePaste(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setPastes((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete paste");
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return pastes;
    return pastes.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.content.toLowerCase().includes(q)
    );
  }, [pastes, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Admin Console
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage all pastes, visibility, and expiration settings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAdmin}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
              authorized
                ? "border-[var(--accent-blue)] bg-[var(--accent-blue-soft)] text-[var(--accent-blue)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-secondary)] text-[var(--text-primary)]"
            }`}
          >
            {authorized ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Unlocked (Lock)</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock Local Admin</span>
              </>
            )}
          </button>

          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Paste</span>
          </Link>
        </div>
      </div>

      <div className="panel-surface p-3.5 flex items-start gap-2.5 text-xs">
        <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-[var(--text-secondary)]">
          <strong className="text-[var(--text-primary)]">
            Development-Only Local Admin Mode:
          </strong>{" "}
          Private pastes are hidden until you unlock the local admin session.
          Replace this session toggle with Firebase Authentication &amp;
          Firestore rules in production.
        </p>
      </div>

      <div className="panel-surface p-3.5">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search all pastes by title, ID, or content..."
        />
      </div>

      {loading ? (
        <LoadingState label="Loading admin table..." />
      ) : (
        <div className="panel-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-4 font-medium">Paste Name</th>
                  <th className="py-3 px-4 font-medium">Type</th>
                  <th className="py-3 px-4 font-medium">Visibility</th>
                  <th className="py-3 px-4 font-medium">Expiration</th>
                  <th className="py-3 px-4 font-medium">Created</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-[var(--text-secondary)]"
                    >
                      No pastes found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((paste) => (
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
                        <select
                          value={paste.visibility}
                          onChange={(e) =>
                            handleVisibilityChange(
                              paste,
                              e.target.value as PasteVisibility
                            )
                          }
                          aria-label={`Visibility for ${paste.title}`}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--accent-blue)]"
                        >
                          <option value="public">Public</option>
                          <option value="private">Private</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          value={paste.expirationOption}
                          onChange={(e) =>
                            handleExpirationChange(
                              paste,
                              e.target.value as PasteExpiration
                            )
                          }
                          aria-label={`Expiration for ${paste.title}`}
                          className="px-2.5 py-1 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs focus:outline-none focus:border-[var(--accent-blue)]"
                        >
                          <option value="never">Never</option>
                          <option value="1h">1 Hour</option>
                          <option value="1d">1 Day</option>
                          <option value="7d">7 Days</option>
                          <option value="30d">30 Days</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[var(--text-secondary)]">
                        {formatDateShort(paste.createdAt)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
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
                            onClick={() => setDeleteTarget(paste)}
                            title="Delete"
                            className="p-1.5 rounded-lg hover:bg-rose-500/15 hover:text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <DeleteConfirmationModal
        isOpen={Boolean(deleteTarget)}
        pasteTitle={deleteTarget?.title ?? ""}
        pasteId={deleteTarget?.id ?? ""}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
