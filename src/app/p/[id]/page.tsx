"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  FileWarning,
  Globe,
  Lock,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import {
  isPasteUnlockedInSession,
  markPasteUnlockedInSession,
  verifyPassword,
} from "@/lib/security/crypto";
import {
  CONTENT_TYPE_LABELS,
  formatByteSize,
  formatDateTime,
  getFileExtension,
  pasteStorage,
  sanitizeFilename,
  type Paste,
} from "@/lib/storage/paste-storage";
import { CodeEditor } from "@/components/CodeEditor";
import { PasteToolbar } from "@/components/PasteToolbar";
import { CopyButton } from "@/components/CopyButton";
import { DeleteConfirmationModal } from "@/components/DeleteConfirmationModal";
import { LoadingState } from "@/components/LoadingState";
import { MyPastesSidebar } from "@/components/MyPastesSidebar";

export default function ViewPastePage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const id = params?.id ?? "";
  const justCreated = searchParams.get("created") === "1";

  const [paste, setPaste] = useState<Paste | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [isLocked, setIsLocked] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      const found = await pasteStorage.getPasteById(id);
      if (!active) return;

      if (!found) {
        setNotFound(true);
        setPaste(null);
      } else {
        setPaste(found);
        const unlocked = isPasteUnlockedInSession(found.id);
        setIsLocked(Boolean(found.passwordProtected && !unlocked));
      }
      setLoading(false);
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paste) return;
    if (!passwordInput.trim()) {
      toast.error("Please enter the password");
      return;
    }

    setVerifying(true);
    try {
      let verified = false;
      let serverContent: string | undefined;

      try {
        const res = await fetch(
          `/api/pastes/${encodeURIComponent(paste.id)}/verify`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password: passwordInput }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            verified?: boolean;
            content?: string;
          };
          verified = Boolean(data.verified);
          serverContent = data.content;
        }
      } catch {
        // Fallback to local hash verification
      }

      if (!verified && paste.passwordHash) {
        verified = await verifyPassword(passwordInput, paste.passwordHash);
      }

      if (!verified) {
        toast.error("Incorrect password");
        setVerifying(false);
        return;
      }

      if (serverContent && !paste.content) {
        setPaste({ ...paste, content: serverContent });
      }
      markPasteUnlockedInSession(paste.id);
      setIsLocked(false);
      toast.success("Paste unlocked");
    } finally {
      setVerifying(false);
    }
  };

  const handleDownload = () => {
    if (!paste || isLocked) return;
    const ext = getFileExtension(paste.contentType);
    const filename = `${sanitizeFilename(paste.title)}.${ext}`;
    const mimeType =
      paste.contentType === "json"
        ? "application/json;charset=utf-8"
        : "text/plain;charset=utf-8";

    const blob = new Blob([paste.content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    toast.success(`Downloaded ${filename}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleConfirmDelete = async () => {
    if (!paste) return;
    setIsDeleting(true);
    try {
      await pasteStorage.deletePaste(paste.id);
      toast.success("Paste deleted");
      router.push("/dashboard");
    } catch {
      toast.error("Failed to delete paste");
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <LoadingState label="Loading paste..." />
      </div>
    );
  }

  if (notFound || !paste) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="panel-surface p-8 space-y-4">
          <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-500">
            <FileWarning className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)]">
            404 — Paste Not Found or Private
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            The paste <code className="font-mono text-[var(--accent-blue)]">{id}</code>{" "}
            does not exist, has expired, or is private.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Dashboard</span>
            </Link>
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New Paste</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shareUrl = origin ? `${origin}/p/${paste.id}` : `/p/${paste.id}`;
  const rawUrl = origin ? `${origin}/raw/${paste.id}` : `/raw/${paste.id}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="space-y-4 min-w-0">
          {justCreated && (
            <div className="no-print panel-surface p-4 border-[var(--accent-blue)]/40 bg-[var(--accent-blue-soft)] space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-blue)]">
                <CheckCircle2 className="w-4 h-4" />
                <span>Paste Created Successfully</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg px-3 py-2">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase text-[var(--text-secondary)] block">
                      Share URL
                    </span>
                    <code className="font-mono text-[var(--text-primary)] truncate block">
                      {shareUrl}
                    </code>
                  </div>
                  <CopyButton
                    text={shareUrl}
                    label="Copy URL"
                    toastMessage="Share URL copied"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 bg-[var(--bg-secondary)] border border-[var(--border-subtle)] rounded-lg px-3 py-2">
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase text-[var(--text-secondary)] block">
                      Raw URL
                    </span>
                    <code className="font-mono text-[var(--text-primary)] truncate block">
                      {rawUrl}
                    </code>
                  </div>
                  <CopyButton
                    text={rawUrl}
                    label="Copy Raw"
                    toastMessage="Raw URL copied"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="panel-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)] truncate">
                  {paste.title}
                </h1>
                <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-xs text-[var(--text-secondary)]">
                  <span className="px-2 py-0.5 rounded-md bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] font-mono font-medium">
                    {CONTENT_TYPE_LABELS[paste.contentType]}
                  </span>
                  <span>{formatByteSize(paste.sizeBytes)}</span>
                  <span>·</span>
                  <span>{formatDateTime(paste.createdAt)}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    {paste.visibility === "private" ? (
                      <>
                        <EyeOff className="w-3 h-3" /> Private
                      </>
                    ) : (
                      <>
                        <Globe className="w-3 h-3 text-[var(--accent-blue)]" />{" "}
                        Public
                      </>
                    )}
                  </span>
                  {paste.passwordProtected && (
                    <span className="inline-flex items-center gap-1 text-amber-500">
                      <Lock className="w-3 h-3" /> Protected
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isLocked && (
              <div className="pt-3 border-t border-[var(--border-subtle)]">
                <PasteToolbar
                  paste={paste}
                  onDownload={handleDownload}
                  onPrint={handlePrint}
                  onDelete={() => setShowDeleteModal(true)}
                />
              </div>
            )}
          </div>

          {isLocked ? (
            <div className="panel-surface p-6 max-w-md mx-auto my-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Password Protected Paste
                </h2>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Enter the password to decrypt and view this paste&apos;s content
                and enable raw access.
              </p>
              <form onSubmit={handleUnlock} className="space-y-3">
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter paste password"
                    aria-label="Paste password"
                    className="w-full px-3 py-2 pr-9 text-xs rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={verifying}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {verifying ? "Verifying..." : "Unlock Paste"}
                </button>
              </form>
            </div>
          ) : (
            <div className="print-only-container">
              <CodeEditor
                value={paste.content}
                contentType={paste.contentType}
                syntaxHighlightingEnabled={paste.contentType !== "none"}
                readOnly
                minHeight="360px"
                showEditorActions
              />
            </div>
          )}
        </div>

        <div className="no-print min-w-0">
          <MyPastesSidebar />
        </div>
      </div>

      <DeleteConfirmationModal
        isOpen={showDeleteModal}
        pasteTitle={paste.title}
        pasteId={paste.id}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </div>
  );
}
