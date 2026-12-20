import type { Paste } from "./types";
import { calculateByteSize } from "./utils";

function makeSeedPaste(
  partial: Omit<
    Paste,
    | "sizeBytes"
    | "isPublic"
    | "category"
    | "tags"
    | "visibility"
    | "passwordProtected"
    | "passwordHash"
  > & {
    category?: Paste["category"];
    tags?: string[];
    visibility?: Paste["visibility"];
  }
): Paste {
  const visibility = partial.visibility ?? "public";
  return {
    ...partial,
    category: partial.category ?? "none",
    tags: partial.tags ?? [],
    visibility,
    passwordProtected: false,
    passwordHash: null,
    sizeBytes: calculateByteSize(partial.content),
    isPublic: visibility === "public",
  };
}

export const SEED_PASTES: Paste[] = [
  makeSeedPaste({
    id: "android-update-cfg",
    title: "Android App Remote Update Config",
    description:
      "Production remote update manifest consumed by the Android APK via /raw/android-update-cfg.",
    contentType: "json",
    category: "configuration",
    tags: ["android", "ota", "config"],
    content: JSON.stringify(
      {
        version: "2.4.0",
        version_code: 240,
        force_update: false,
        title: "New update available",
        subtitle: "Performance improvements and faster config sync.",
        update_url: "https://example.com/releases/mypaste-v2.4.0.apk",
        changelog: [
          "Added offline cache for remote JSON configs",
          "Reduced startup latency by 35%",
          "Improved raw endpoint no-store handling",
        ],
      },
      null,
      2
    ),
    createdAt: "2026-12-10T09:15:00.000Z",
    updatedAt: "2026-12-18T14:22:00.000Z",
    expiresAt: null,
    expirationOption: "never",
  }),
  makeSeedPaste({
    id: "feature-flags-prod",
    title: "Production Feature Flags v3",
    description: "Runtime feature toggles and rollout percentages for client apps.",
    contentType: "json",
    category: "configuration",
    tags: ["flags", "production"],
    content: JSON.stringify(
      {
        environment: "production",
        updated_by: "release-bot",
        flags: {
          enable_live_preview: true,
          max_paste_size_kb: 512,
          rollout_percentage: 85,
          maintenance_mode: false,
        },
      },
      null,
      2
    ),
    createdAt: "2026-12-12T11:30:00.000Z",
    updatedAt: "2026-12-17T18:05:00.000Z",
    expiresAt: null,
    expirationOption: "never",
  }),
  makeSeedPaste({
    id: "release-notes-q4",
    title: "MyPaste Q4 Release Notes",
    description: "Plain-text release checklist and deployment notes.",
    contentType: "plaintext",
    category: "text",
    tags: ["release", "notes"],
    content: `MyPaste v2.5 Release Notes
===========================

Highlights:
- Classic dark charcoal Pastebin UI (#171717 / #252525)
- Raw Content API (/raw/[id] and /api/pastes/[id]/raw) with no-store headers
- Automatic JSON detection, validation, and formatting
- Public/Private visibility and salted SHA-256 password protection

Deployment Checklist:
1. Verify NEXT_PUBLIC_STORAGE_PROVIDER environment variable
2. Smoke-test /raw/android-update-cfg from curl & Android client
3. Confirm expired and private pastes are excluded from public listings`,
    createdAt: "2026-12-14T08:00:00.000Z",
    updatedAt: "2026-12-16T10:45:00.000Z",
    expiresAt: null,
    expirationOption: "never",
  }),
  makeSeedPaste({
    id: "rate-limit-js",
    title: "Edge Rate Limiter Helper",
    description: "Lightweight sliding-window rate limiter utility in JavaScript.",
    contentType: "javascript",
    category: "code",
    tags: ["javascript", "middleware"],
    content: `export function createRateLimiter({ windowMs = 60000, maxRequests = 60 } = {}) {
  const hits = new Map();

  return function checkLimit(clientKey) {
    const now = Date.now();
    const record = hits.get(clientKey) || { count: 0, resetAt: now + windowMs };

    if (now > record.resetAt) {
      record.count = 0;
      record.resetAt = now + windowMs;
    }

    record.count += 1;
    hits.set(clientKey, record);

    return {
      allowed: record.count <= maxRequests,
      remaining: Math.max(0, maxRequests - record.count),
      resetAt: record.resetAt,
    };
  };
}`,
    createdAt: "2026-12-15T16:20:00.000Z",
    updatedAt: "2026-12-15T16:20:00.000Z",
    expiresAt: null,
    expirationOption: "never",
  }),
  makeSeedPaste({
    id: "pastes-schema-sql",
    title: "Pastes PostgreSQL Schema",
    description: "Reference SQL table definition with expiration index.",
    contentType: "sql",
    category: "code",
    tags: ["sql", "postgres"],
    content: `CREATE TABLE IF NOT EXISTS pastes (
  id VARCHAR(48) PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  description TEXT,
  content TEXT NOT NULL,
  content_type VARCHAR(24) NOT NULL DEFAULT 'plaintext',
  category VARCHAR(24) NOT NULL DEFAULT 'none',
  visibility VARCHAR(16) NOT NULL DEFAULT 'public',
  password_hash TEXT NULL,
  size_bytes INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pastes_updated_at ON pastes (updated_at DESC);
CREATE INDEX idx_pastes_expires_at ON pastes (expires_at) WHERE expires_at IS NOT NULL;`,
    createdAt: "2026-12-11T13:10:00.000Z",
    updatedAt: "2026-12-13T09:00:00.000Z",
    expiresAt: null,
    expirationOption: "never",
  }),
];
