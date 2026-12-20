"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";
import { CodeEditor } from "./CodeEditor";
import {
  pasteStorage,
  validateCustomSlug,
  validateJsonContent,
  type Paste,
  type PasteCategory,
  type PasteContentType,
  type PasteExpiration,
  type PasteVisibility,
} from "@/lib/storage/paste-storage";

interface PasteFormProps {
  mode: "create" | "edit";
  initialPaste?: Paste;
}

const CATEGORY_OPTIONS: { value: PasteCategory; label: string }[] = [
  { value: "none", label: "None" },
  { value: "configuration", label: "Configuration" },
  { value: "code", label: "Code" },
  { value: "text", label: "Text" },
  { value: "other", label: "Other" },
];

const CONTENT_TYPE_OPTIONS: { value: PasteContentType; label: string }[] = [
  { value: "auto", label: "Auto Detect" },
  { value: "none", label: "None" },
  { value: "json", label: "JSON" },
  { value: "javascript", label: "JavaScript" },
  { value: "html", label: "HTML" },
  { value: "css", label: "CSS" },
  { value: "python", label: "Python" },
  { value: "sql", label: "SQL" },
  { value: "xml", label: "XML" },
  { value: "plaintext", label: "Plain Text" },
];

const EXPIRATION_OPTIONS: { value: PasteExpiration; label: string }[] = [
  { value: "never", label: "Never" },
  { value: "1h", label: "1 Hour" },
  { value: "1d", label: "1 Day" },
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
];

export function PasteForm({ mode, initialPaste }: PasteFormProps) {
  const router = useRouter();

  const [content, setContent] = useState(initialPaste?.content ?? "");
  const [syntaxToggle, setSyntaxToggle] = useState(
    initialPaste?.contentType !== "none"
  );
  const [category, setCategory] = useState<PasteCategory>(
    initialPaste?.category ?? "none"
  );
  const [tagsInput, setTagsInput] = useState(
    initialPaste?.tags?.join(", ") ?? ""
  );
  const [contentType, setContentType] = useState<PasteContentType>(
    mode === "create" ? "auto" : (initialPaste?.contentType ?? "auto")
  );
  const [expirationOption, setExpirationOption] = useState<PasteExpiration>(
    initialPaste?.expirationOption ?? "never"
  );
  const [visibility, setVisibility] = useState<PasteVisibility>(
    initialPaste?.visibility ?? "public"
  );
  const [passwordEnabled, setPasswordEnabled] = useState(
    initialPaste?.passwordProtected ?? false
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [title, setTitle] = useState(initialPaste?.title ?? "");
  const [useRandomUrl, setUseRandomUrl] = useState(true);
  const [customSlug, setCustomSlug] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      toast.error("Please enter paste content.");
      return;
    }

    const effectiveSyntax: PasteContentType = syntaxToggle
      ? contentType
      : "none";

    if (effectiveSyntax === "json") {
      const check = validateJsonContent(content);
      if (!check.valid) {
        toast.error(`Invalid JSON: ${check.error}`);
        return;
      }
    }

    if (passwordEnabled) {
      const needPassword =
        mode === "create" ||
        !initialPaste?.passwordProtected ||
        password.length > 0;
      if (needPassword) {
        if (password.trim().length < 3) {
          toast.error("Password must be at least 3 characters.");
          return;
        }
        if (password !== confirmPassword) {
          toast.error("Passwords do not match.");
          return;
        }
      }
    }

    if (mode === "create" && !useRandomUrl) {
      const slugCheck = validateCustomSlug(customSlug);
      if (!slugCheck.valid) {
        toast.error(slugCheck.error || "Invalid custom URL slug.");
        return;
      }
      const available = await pasteStorage.isSlugAvailable(customSlug);
      if (!available) {
        toast.error(
          `Custom URL "${customSlug.trim()}" is already taken. Please choose another.`
        );
        return;
      }
    }

    const tags = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setIsSaving(true);
    try {
      if (mode === "create") {
        const created = await pasteStorage.createPaste({
          id: useRandomUrl ? undefined : customSlug.trim(),
          title: title.trim() || "Untitled Paste",
          content,
          contentType: effectiveSyntax,
          category,
          tags,
          visibility,
          password: passwordEnabled ? password.trim() : undefined,
          expirationOption,
        });
        toast.success("Paste created");
        router.push(`/p/${created.id}?created=1`);
      } else if (initialPaste) {
        let passwordUpdate: string | null | undefined = undefined;
        if (!passwordEnabled) {
          passwordUpdate = null;
        } else if (password.trim()) {
          passwordUpdate = password.trim();
        }

        const updated = await pasteStorage.updatePaste(initialPaste.id, {
          title: title.trim() || "Untitled Paste",
          content,
          contentType: effectiveSyntax,
          category,
          tags,
          visibility,
          password: passwordUpdate,
          expirationOption,
        });
        toast.success("Paste updated");
        router.push(`/p/${updated.id}`);
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save paste"
      );
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          {mode === "create" ? "New Paste" : `Edit Paste (${initialPaste?.id})`}
        </h1>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={syntaxToggle}
            onChange={(e) => setSyntaxToggle(e.target.checked)}
            className="accent-[var(--accent-blue)] w-4 h-4 rounded"
          />
          <span>Syntax Highlighting</span>
        </label>
      </div>

      <CodeEditor
        value={content}
        onChange={setContent}
        contentType={contentType}
        syntaxHighlightingEnabled={syntaxToggle}
        minHeight="380px"
      />

      <div className="panel-surface p-5 space-y-4">
        <div className="border-b border-[var(--border-subtle)] pb-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Optional Paste Settings
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 text-xs">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-category"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Category
            </label>
            <select
              id="paste-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as PasteCategory)}
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-tags"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Tags
            </label>
            <input
              id="paste-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="e.g. json, config, api"
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-syntax"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Syntax Highlighting
            </label>
            <select
              id="paste-syntax"
              value={contentType}
              onChange={(e) =>
                setContentType(e.target.value as PasteContentType)
              }
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            >
              {CONTENT_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-expiration"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Paste Expiration
            </label>
            <select
              id="paste-expiration"
              value={expirationOption}
              onChange={(e) =>
                setExpirationOption(e.target.value as PasteExpiration)
              }
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            >
              {EXPIRATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-exposure"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Paste Exposure
            </label>
            <select
              id="paste-exposure"
              value={visibility}
              onChange={(e) =>
                setVisibility(e.target.value as PasteVisibility)
              }
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="paste-title"
              className="text-[var(--text-secondary)] shrink-0 w-32 font-medium"
            >
              Paste Name / Title
            </label>
            <input
              id="paste-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional title"
              className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-[var(--text-primary)] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={passwordEnabled}
                onChange={(e) => setPasswordEnabled(e.target.checked)}
                className="accent-[var(--accent-blue)] w-4 h-4 rounded"
              />
              <Lock className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
              <span>Password Protection</span>
            </label>
            {mode === "edit" && initialPaste?.passwordProtected && passwordEnabled && (
              <span className="text-[11px] text-[var(--text-secondary)]">
                Leave blank to keep existing password
              </span>
            )}
          </div>

          {passwordEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  aria-label="Password"
                  className="w-full px-3 py-1.5 pr-9 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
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
              <div>
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm password"
                  aria-label="Confirm password"
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
                />
              </div>
            </div>
          )}
        </div>

        {mode === "create" && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5 text-xs">
            <label className="inline-flex items-center gap-2 text-[var(--text-primary)] font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={useRandomUrl}
                onChange={(e) => setUseRandomUrl(e.target.checked)}
                className="accent-[var(--accent-blue)] w-4 h-4 rounded"
              />
              <span>Generate Random URL</span>
            </label>

            {!useRandomUrl && (
              <div className="flex items-center gap-2">
                <span className="text-[var(--text-secondary)] font-mono">
                  /p/
                </span>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => setCustomSlug(e.target.value)}
                  placeholder="custom-url-slug (letters, numbers, - and _)"
                  aria-label="Custom URL slug"
                  className="flex-1 max-w-sm px-3 py-1.5 font-mono rounded-lg bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)] transition-colors"
                />
              </div>
            )}
          </div>
        )}

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[var(--accent-blue)] text-white hover:bg-[var(--accent-blue-hover)] shadow-xs transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSaving
              ? "Saving..."
              : mode === "create"
                ? "Create New Paste"
                : "Save Changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
