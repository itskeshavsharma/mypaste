import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "@/lib/security/crypto";
import { SEED_PASTES } from "./seed-data";
import type {
  CreatePasteInput,
  GetPastesOptions,
  Paste,
  UpdatePasteInput,
} from "./types";
import {
  calculateByteSize,
  calculateExpirationDate,
  canAccessPrivatePaste,
  generatePasteId,
  isPasteExpired,
  normalizePaste,
  resolveContentType,
  validateCustomSlug,
  validateJsonContent,
} from "./utils";

const DATA_DIR = path.join(process.cwd(), ".mypaste-data");
const DATA_FILE = path.join(DATA_DIR, "pastes.json");

function ensureStoreFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(SEED_PASTES, null, 2),
        "utf-8"
      );
    }
  } catch {
    // Fallback handled in readAllRaw
  }
}

function readAllRaw(): Paste[] {
  try {
    ensureStoreFile();
    if (!fs.existsSync(DATA_FILE)) {
      return [...SEED_PASTES];
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item): item is Partial<Paste> & { id: string } =>
          Boolean(item && typeof item.id === "string")
        )
        .map(normalizePaste);
    }
    return [...SEED_PASTES];
  } catch {
    return [...SEED_PASTES];
  }
}

function writeAllRaw(pastes: Paste[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(pastes, null, 2), "utf-8");
  } catch {
    // Ignore write failure on read-only environments
  }
}

export function serverGetAllPastes(options?: GetPastesOptions): Paste[] {
  const all = readAllRaw();
  return all.filter((paste) => {
    if (!options?.includeExpired && isPasteExpired(paste)) return false;
    if (paste.visibility === "private") {
      if (!options?.includePrivate && !options?.isAdmin) return false;
      return canAccessPrivatePaste(paste, {
        ownerToken: options?.ownerToken,
        isAdmin: options?.isAdmin,
      });
    }
    return true;
  });
}

export function serverGetPasteById(
  id: string,
  options?: GetPastesOptions
): Paste | null {
  const all = readAllRaw();
  const found = all.find((p) => p.id === id);
  if (!found) return null;
  if (!options?.includeExpired && isPasteExpired(found)) {
    return null;
  }
  if (
    !canAccessPrivatePaste(found, {
      ownerToken: options?.ownerToken,
      isAdmin: options?.isAdmin,
    })
  ) {
    return null;
  }
  return found;
}

export function serverUpsertPaste(paste: Paste): Paste {
  const all = readAllRaw();
  const normalized = normalizePaste(paste);
  const idx = all.findIndex((p) => p.id === normalized.id);
  if (idx >= 0) {
    all[idx] = normalized;
  } else {
    all.unshift(normalized);
  }
  writeAllRaw(all);
  return normalized;
}

export async function serverCreatePaste(
  input: CreatePasteInput
): Promise<Paste> {
  const all = readAllRaw();
  const now = new Date();
  const resolvedType = resolveContentType(input.contentType, input.content);

  if (resolvedType === "json") {
    const check = validateJsonContent(input.content);
    if (!check.valid) {
      throw new Error(`Invalid JSON content: ${check.error}`);
    }
  }

  let id = "";
  if (input.id && input.id.trim()) {
    const customSlug = input.id.trim();
    const slugCheck = validateCustomSlug(customSlug);
    if (!slugCheck.valid) {
      throw new Error(slugCheck.error || "Invalid custom URL slug.");
    }
    if (all.some((p) => p.id.toLowerCase() === customSlug.toLowerCase())) {
      throw new Error("Custom URL slug already exists.");
    }
    id = customSlug;
  } else {
    id = generatePasteId(8);
    while (all.some((p) => p.id === id)) {
      id = generatePasteId(8);
    }
  }

  const visibility =
    input.visibility ?? (input.isPublic === false ? "private" : "public");
  const passwordTrimmed = input.password?.trim() ?? "";
  const passwordProtected = passwordTrimmed.length > 0;
  const passwordHash = passwordProtected
    ? await hashPassword(passwordTrimmed)
    : null;

  const expirationOption = input.expirationOption ?? "never";
  const paste: Paste = {
    id,
    title: input.title?.trim() || "Untitled Paste",
    description: input.description?.trim() || undefined,
    content: input.content,
    contentType: resolvedType,
    category: input.category ?? "none",
    tags: Array.isArray(input.tags) ? input.tags : [],
    visibility,
    passwordProtected,
    passwordHash,
    ownerToken: input.ownerToken,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    expiresAt: calculateExpirationDate(expirationOption, now),
    expirationOption,
    sizeBytes: calculateByteSize(input.content),
    isPublic: visibility === "public",
  };

  all.unshift(paste);
  writeAllRaw(all);
  return paste;
}

export async function serverUpdatePaste(
  id: string,
  input: UpdatePasteInput
): Promise<Paste | null> {
  const all = readAllRaw();
  const idx = all.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const existing = all[idx];
  const nextContent = input.content ?? existing.content;
  const nextType = input.contentType
    ? resolveContentType(input.contentType, nextContent)
    : existing.contentType;

  if (nextType === "json") {
    const check = validateJsonContent(nextContent);
    if (!check.valid) {
      throw new Error(`Invalid JSON content: ${check.error}`);
    }
  }

  const now = new Date();
  const nextExpiration = input.expirationOption ?? existing.expirationOption;
  const nextExpiresAt =
    input.expirationOption !== undefined
      ? calculateExpirationDate(input.expirationOption, now)
      : existing.expiresAt;

  const nextVisibility =
    input.visibility ??
    (input.isPublic !== undefined
      ? input.isPublic
        ? "public"
        : "private"
      : existing.visibility);

  let nextPasswordProtected = existing.passwordProtected;
  let nextPasswordHash = existing.passwordHash;
  if (input.password === null) {
    nextPasswordProtected = false;
    nextPasswordHash = null;
  } else if (typeof input.password === "string" && input.password.trim()) {
    nextPasswordProtected = true;
    nextPasswordHash = await hashPassword(input.password.trim());
  }

  const updated: Paste = {
    ...existing,
    title:
      input.title !== undefined
        ? input.title.trim() || "Untitled Paste"
        : existing.title,
    description:
      input.description !== undefined
        ? input.description.trim() || undefined
        : existing.description,
    content: nextContent,
    contentType: nextType,
    category: input.category ?? existing.category,
    tags: input.tags ?? existing.tags,
    visibility: nextVisibility,
    passwordProtected: nextPasswordProtected,
    passwordHash: nextPasswordHash,
    updatedAt: now.toISOString(),
    expirationOption: nextExpiration,
    expiresAt: nextExpiresAt,
    sizeBytes: calculateByteSize(nextContent),
    isPublic: nextVisibility === "public",
  };

  all[idx] = updated;
  writeAllRaw(all);
  return updated;
}

export function serverDeletePaste(id: string): boolean {
  const all = readAllRaw();
  const next = all.filter((p) => p.id !== id);
  if (next.length === all.length) return false;
  writeAllRaw(next);
  return true;
}

export function sanitizePasteForPublicApi(paste: Paste): Omit<Paste, "passwordHash"> {
  const { passwordHash: _hash, ...rest } = paste;
  if (paste.passwordProtected) {
    return {
      ...rest,
      content: "",
    };
  }
  return rest;
}
