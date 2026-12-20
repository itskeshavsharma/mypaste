import type {
  Paste,
  PasteCategory,
  PasteContentType,
  PasteExpiration,
  ResolvedContentType,
} from "./types";

export const CONTENT_TYPE_LABELS: Record<ResolvedContentType, string> = {
  json: "JSON",
  plaintext: "Plain Text",
  javascript: "JavaScript",
  html: "HTML",
  css: "CSS",
  python: "Python",
  sql: "SQL",
  xml: "XML",
  none: "None",
};

export const CATEGORY_LABELS: Record<PasteCategory, string> = {
  none: "None",
  configuration: "Configuration",
  code: "Code",
  text: "Text",
  other: "Other",
};

export const EXPIRATION_LABELS: Record<PasteExpiration, string> = {
  never: "Never",
  "1h": "1 Hour",
  "1d": "1 Day",
  "7d": "7 Days",
  "30d": "30 Days",
};

const RESERVED_SLUGS = new Set([
  "create",
  "dashboard",
  "admin",
  "about",
  "api",
  "raw",
  "p",
  "paste",
  "new",
  "edit",
]);

export function generatePasteId(length = 8): string {
  const alphabet =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  let result = "";
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    for (let i = 0; i < length; i++) {
      result += alphabet[values[i] % alphabet.length];
    }
    return result;
  }
  for (let i = 0; i < length; i++) {
    result += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return result;
}

export function validateCustomSlug(slug: string): {
  valid: boolean;
  error?: string;
} {
  const trimmed = slug.trim();
  if (!trimmed) {
    return { valid: false, error: "Custom URL slug cannot be empty." };
  }
  if (trimmed.length < 3 || trimmed.length > 48) {
    return {
      valid: false,
      error: "Custom URL slug must be between 3 and 48 characters.",
    };
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return {
      valid: false,
      error:
        "Custom URL slug may only contain letters, numbers, hyphens, and underscores.",
    };
  }
  if (RESERVED_SLUGS.has(trimmed.toLowerCase())) {
    return { valid: false, error: `"${trimmed}" is a reserved route name.` };
  }
  return { valid: true };
}

export function normalizePaste(raw: Partial<Paste> & { id: string }): Paste {
  const visibility =
    raw.visibility ?? (raw.isPublic === false ? "private" : "public");
  return {
    id: raw.id,
    title: raw.title || "Untitled Paste",
    description: raw.description,
    content: raw.content ?? "",
    contentType: raw.contentType ?? "plaintext",
    category: raw.category ?? "none",
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    visibility,
    passwordProtected: Boolean(raw.passwordProtected && raw.passwordHash),
    passwordHash: raw.passwordHash ?? null,
    ownerToken: raw.ownerToken,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
    expiresAt: raw.expiresAt ?? null,
    expirationOption: raw.expirationOption ?? "never",
    sizeBytes:
      typeof raw.sizeBytes === "number"
        ? raw.sizeBytes
        : calculateByteSize(raw.content ?? ""),
    isPublic: visibility === "public",
  };
}

export function canAccessPrivatePaste(
  paste: Paste,
  context?: { ownerToken?: string; isAdmin?: boolean }
): boolean {
  if (paste.visibility === "public") return true;
  if (context?.isAdmin) return true;
  if (
    paste.ownerToken &&
    context?.ownerToken &&
    paste.ownerToken === context.ownerToken
  ) {
    return true;
  }
  return false;
}

export function calculateByteSize(content: string): number {
  return new TextEncoder().encode(content).length;
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function calculateExpirationDate(
  option: PasteExpiration = "never",
  fromDate: Date = new Date()
): string | null {
  const msMap: Record<Exclude<PasteExpiration, "never">, number> = {
    "1h": 60 * 60 * 1000,
    "1d": 24 * 60 * 60 * 1000,
    "7d": 7 * 24 * 60 * 60 * 1000,
    "30d": 30 * 24 * 60 * 60 * 1000,
  };

  if (option === "never") return null;
  return new Date(fromDate.getTime() + msMap[option]).toISOString();
}

export function isPasteExpired(paste: Paste, now: Date = new Date()): boolean {
  if (!paste.expiresAt) return false;
  const expiresTime = new Date(paste.expiresAt).getTime();
  if (Number.isNaN(expiresTime)) return false;
  return expiresTime <= now.getTime();
}

export function detectContentType(content: string): ResolvedContentType {
  const trimmed = content.trim();
  if (!trimmed) return "plaintext";

  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      // Fall through to other heuristics
    }
  }

  if (/^<!doctype\s+html/i.test(trimmed) || /<html[\s>]/i.test(trimmed)) {
    return "html";
  }
  if (
    /^<\?xml[\s?]/i.test(trimmed) ||
    (/^<[\w:-]+[\s>]/.test(trimmed) && /<\/[\w:-]+>\s*$/.test(trimmed))
  ) {
    if (
      /<(div|span|p|a|head|body|script|style|section|main|header|footer)\b/i.test(
        trimmed
      )
    ) {
      return "html";
    }
    return "xml";
  }

  if (
    /\b(SELECT\s+.+\s+FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|CREATE\s+TABLE|ALTER\s+TABLE|DELETE\s+FROM)\b/i.test(
      trimmed
    )
  ) {
    return "sql";
  }

  if (
    /(:root|@media|@import|@keyframes)\b/.test(trimmed) ||
    (/[.#a-zA-Z0-9_-]+\s*\{[^}]*:[^}]*\}/.test(trimmed) &&
      !/\b(function|const|let|var|return)\b/.test(trimmed))
  ) {
    return "css";
  }

  if (
    /^\s*(def\s+\w+\s*\(|class\s+\w+.*:|from\s+\w+\s+import\s+|import\s+\w+)/m.test(
      trimmed
    ) &&
    !/;\s*$/m.test(trimmed)
  ) {
    return "python";
  }

  if (
    /\b(const|let|var|function|export\s+default|import\s+.+\s+from|=>|console\.log)\b/.test(
      trimmed
    )
  ) {
    return "javascript";
  }

  return "plaintext";
}

export function resolveContentType(
  requested: PasteContentType,
  content: string
): ResolvedContentType {
  if (requested === "auto") {
    return detectContentType(content);
  }
  return requested;
}

export function validateJsonContent(content: string): {
  valid: boolean;
  error?: string;
  formatted?: string;
} {
  try {
    const parsed = JSON.parse(content);
    return {
      valid: true,
      formatted: JSON.stringify(parsed, null, 2),
    };
  } catch (err) {
    return {
      valid: false,
      error: err instanceof Error ? err.message : "Invalid JSON syntax",
    };
  }
}

export function getFileExtension(contentType: ResolvedContentType): string {
  switch (contentType) {
    case "json":
      return "json";
    case "javascript":
      return "js";
    case "html":
      return "html";
    case "css":
      return "css";
    case "python":
      return "py";
    case "sql":
      return "sql";
    case "xml":
      return "xml";
    case "plaintext":
    case "none":
    default:
      return "txt";
  }
}

export function getRawMimeType(contentType: ResolvedContentType): string {
  switch (contentType) {
    case "json":
      return "application/json; charset=utf-8";
    default:
      return "text/plain; charset=utf-8";
  }
}

export function formatDateShort(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function sanitizeFilename(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "paste"
  );
}
