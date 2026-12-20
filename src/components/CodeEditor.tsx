"use client";

import React, { useMemo, useState } from "react";
import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { xml } from "@codemirror/lang-xml";
import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";
import {
  CheckCircle2,
  Copy,
  Eraser,
  Maximize2,
  Minimize2,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "./ThemeProvider";
import type { PasteContentType } from "@/lib/storage/types";
import {
  calculateByteSize,
  detectContentType,
  formatByteSize,
  validateJsonContent,
} from "@/lib/storage/utils";

const darkEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#1c1c1e",
      color: "#f5f5f7",
      fontSize: "13.5px",
      fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
    },
    ".cm-scroller": {
      backgroundColor: "#1c1c1e",
      color: "#f5f5f7",
    },
    ".cm-content": {
      caretColor: "#0a84ff",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#0a84ff",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(10, 132, 255, 0.28)",
      },
    ".cm-gutters": {
      backgroundColor: "#161618",
      color: "#6e6e73",
      borderRight: "1px solid rgba(255, 255, 255, 0.08)",
      paddingRight: "8px",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(255, 255, 255, 0.06)",
      color: "#f5f5f7",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(255, 255, 255, 0.04)",
    },
  },
  { dark: true }
);

const darkHighlightStyle = HighlightStyle.define([
  { tag: t.keyword, color: "#64d2ff" },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: "#f5f5f7" },
  { tag: [t.propertyName], color: "#70d7ff" },
  { tag: [t.function(t.variableName), t.labelName], color: "#ffd60a" },
  { tag: [t.color, t.constant(t.name), t.standard(t.name)], color: "#5ac8fa" },
  { tag: [t.definition(t.name), t.separator], color: "#d1d1d6" },
  { tag: [t.typeName, t.className, t.number, t.changed, t.annotation, t.modifier, t.self, t.namespace], color: "#bf5af2" },
  { tag: [t.operator, t.operatorKeyword, t.url, t.escape, t.regexp, t.link], color: "#e5e5ea" },
  { tag: [t.meta, t.comment], color: "#8e8e93", fontStyle: "italic" },
  { tag: t.string, color: "#32d74b" },
  { tag: t.bool, color: "#ff9f0a" },
  { tag: t.null, color: "#ff453a" },
  { tag: t.tagName, color: "#ff6961" },
  { tag: t.attributeName, color: "#64d2ff" },
]);

const lightEditorTheme = EditorView.theme(
  {
    "&": {
      backgroundColor: "#ffffff",
      color: "#1d1d1f",
      fontSize: "13.5px",
      fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
    },
    ".cm-scroller": {
      backgroundColor: "#ffffff",
      color: "#1d1d1f",
    },
    ".cm-content": {
      caretColor: "#007aff",
      padding: "12px 0",
    },
    ".cm-cursor, .cm-dropCursor": {
      borderLeftColor: "#007aff",
      borderLeftWidth: "2px",
    },
    "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
      {
        backgroundColor: "rgba(0, 122, 255, 0.18)",
      },
    ".cm-gutters": {
      backgroundColor: "#f5f5f7",
      color: "#86868b",
      borderRight: "1px solid rgba(0, 0, 0, 0.08)",
      paddingRight: "8px",
    },
    ".cm-activeLineGutter": {
      backgroundColor: "rgba(0, 0, 0, 0.05)",
      color: "#1d1d1f",
    },
    ".cm-activeLine": {
      backgroundColor: "rgba(0, 122, 255, 0.04)",
    },
  },
  { dark: false }
);

const lightHighlightStyle = HighlightStyle.define([
  { tag: t.keyword, color: "#0055d4" },
  { tag: [t.name, t.deleted, t.character, t.macroName], color: "#1d1d1f" },
  { tag: [t.propertyName], color: "#0066cc" },
  { tag: [t.function(t.variableName), t.labelName], color: "#6f42c1" },
  { tag: [t.number, t.typeName, t.className], color: "#b25000" },
  { tag: [t.meta, t.comment], color: "#6e6e73", fontStyle: "italic" },
  { tag: t.string, color: "#1a7f37" },
  { tag: t.bool, color: "#cf222e" },
  { tag: t.null, color: "#8250df" },
  { tag: t.tagName, color: "#116329" },
  { tag: t.attributeName, color: "#0550ae" },
]);

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  contentType: PasteContentType;
  syntaxHighlightingEnabled?: boolean;
  readOnly?: boolean;
  minHeight?: string;
  maxHeight?: string;
  placeholder?: string;
  showEditorActions?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  contentType,
  syntaxHighlightingEnabled = true,
  readOnly = false,
  minHeight = "380px",
  maxHeight,
  placeholder = "Paste your text, JSON configuration, or code snippet here...",
  showEditorActions = true,
}: CodeEditorProps) {
  const { theme } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [jsonStatus, setJsonStatus] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const effectiveType = useMemo(() => {
    if (!syntaxHighlightingEnabled || contentType === "none") return "none";
    return contentType === "auto" ? detectContentType(value) : contentType;
  }, [contentType, value, syntaxHighlightingEnabled]);

  const extensions = useMemo(() => {
    const base = [];

    if (syntaxHighlightingEnabled && effectiveType !== "none") {
      base.push(
        syntaxHighlighting(
          theme === "dark" ? darkHighlightStyle : lightHighlightStyle
        )
      );

      switch (effectiveType) {
        case "json":
          base.push(json());
          break;
        case "javascript":
          base.push(javascript({ jsx: true, typescript: true }));
          break;
        case "html":
          base.push(html());
          break;
        case "css":
          base.push(css());
          break;
        case "python":
          base.push(python());
          break;
        case "sql":
          base.push(sql());
          break;
        case "xml":
          base.push(xml());
          break;
        default:
          break;
      }
    }

    return base;
  }, [effectiveType, theme, syntaxHighlightingEnabled]);

  const stats = useMemo(() => {
    const lines = value === "" ? 0 : value.split(/\r\n|\r|\n/).length;
    const chars = value.length;
    const bytes = calculateByteSize(value);
    return {
      lines,
      chars,
      size: formatByteSize(bytes),
    };
  }, [value]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Content copied to clipboard");
    } catch {
      toast.error("Failed to copy content");
    }
  };

  const handleClear = () => {
    if (!onChange) return;
    onChange("");
    setJsonStatus(null);
    toast.info("Editor cleared");
  };

  const handleFormatJson = () => {
    if (!onChange) return;
    const result = validateJsonContent(value);
    if (result.valid && result.formatted !== undefined) {
      onChange(result.formatted);
      setJsonStatus({ valid: true, message: "Valid JSON (formatted)" });
      toast.success("JSON formatted");
    } else {
      setJsonStatus({
        valid: false,
        message: result.error || "Invalid JSON",
      });
      toast.error(`Invalid JSON: ${result.error}`);
    }
  };

  const handleValidateJson = () => {
    const result = validateJsonContent(value);
    if (result.valid) {
      setJsonStatus({ valid: true, message: "Valid JSON" });
      toast.success("JSON is valid");
    } else {
      setJsonStatus({
        valid: false,
        message: result.error || "Invalid JSON",
      });
      toast.error(`Invalid JSON: ${result.error}`);
    }
  };

  const isJsonMode =
    contentType === "json" ||
    effectiveType === "json" ||
    (value.trim().startsWith("{") && value.trim().endsWith("}"));

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col bg-[var(--bg-primary)] p-4 sm:p-6"
          : "rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-editor)] shadow-[var(--shadow-panel)]"
      }
    >
      {showEditorActions && (
        <div className="no-print flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]">
          <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
            <span className="px-2 py-0.5 rounded-md bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] font-mono uppercase text-[11px] font-medium">
              {effectiveType}
            </span>
            <span>{stats.lines} lines</span>
            <span>{stats.chars.toLocaleString()} chars</span>
            <span>{stats.size}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!readOnly && isJsonMode && (
              <>
                <button
                  type="button"
                  onClick={handleValidateJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Validate JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleFormatJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Format JSON</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-blue)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer"
            >
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </button>

            {!readOnly && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-rose-500 hover:border-rose-500/40 transition-colors cursor-pointer"
              >
                <Eraser className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((prev) => !prev)}
              aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen editor"}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
              <span className="hidden sm:inline">
                {isFullscreen ? "Exit" : "Fullscreen"}
              </span>
            </button>
          </div>
        </div>
      )}

      {jsonStatus && (
        <div
          className={`px-3.5 py-2 text-xs flex items-center gap-2 border-b border-[var(--border-subtle)] ${
            jsonStatus.valid
              ? "bg-emerald-500/10 text-emerald-500"
              : "bg-rose-500/10 text-rose-500"
          }`}
        >
          {jsonStatus.valid ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <XCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="font-mono truncate">{jsonStatus.message}</span>
        </div>
      )}

      <div
        className={
          isFullscreen
            ? "flex-1 overflow-auto rounded-b-xl border border-t-0 border-[var(--border-subtle)]"
            : "overflow-x-auto"
        }
      >
        <CodeMirror
          key={theme}
          value={value}
          onChange={(val) => {
            if (jsonStatus) setJsonStatus(null);
            onChange?.(val);
          }}
          theme={theme === "dark" ? darkEditorTheme : lightEditorTheme}
          extensions={extensions}
          readOnly={readOnly}
          editable={!readOnly}
          placeholder={placeholder}
          minHeight={isFullscreen ? "100%" : minHeight}
          maxHeight={isFullscreen ? undefined : maxHeight}
          basicSetup={{
            lineNumbers: true,
            highlightActiveLineGutter: !readOnly,
            highlightActiveLine: !readOnly,
            foldGutter: true,
            indentOnInput: true,
            bracketMatching: true,
            closeBrackets: !readOnly,
            autocompletion: !readOnly,
            tabSize: 2,
          }}
        />
      </div>
    </div>
  );
}
