import {
  getCurrentOwnerToken,
  getOrCreateOwnerToken,
  hashPassword,
  isAdminSessionActive,
} from "@/lib/security/crypto";
import { SEED_PASTES } from "./seed-data";
import type {
  CreatePasteInput,
  GetPastesOptions,
  Paste,
  PasteStorage,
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

const STORAGE_KEY = "mypaste_pastes_v1";
const SEEDED_KEY = "mypaste_seeded_v1";

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

function notifyPasteChange(): void {
  if (!isBrowser()) return;
  window.dispatchEvent(new CustomEvent("mypaste:changed"));
}

function readLocalPastes(): Paste[] {
  if (!isBrowser()) return [...SEED_PASTES];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const hasSeeded = window.localStorage.getItem(SEEDED_KEY) === "true";

    if (!raw) {
      if (!hasSeeded) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PASTES));
        window.localStorage.setItem(SEEDED_KEY, "true");
        return [...SEED_PASTES];
      }
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .filter((item): item is Partial<Paste> & { id: string } =>
        Boolean(item && typeof item.id === "string")
      )
      .map(normalizePaste);
  } catch {
    return [];
  }
}

function writeLocalPastes(pastes: Paste[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pastes));
    window.localStorage.setItem(SEEDED_KEY, "true");
  } catch (err) {
    console.error("Failed to write pastes to LocalStorage:", err);
    throw new Error("Unable to save paste to browser storage.");
  }
}

async function syncToServer(
  method: "POST" | "PUT" | "DELETE",
  url: string,
  body?: unknown,
  headers?: Record<string, string>
): Promise<void> {
  if (!isBrowser()) return;
  try {
    await fetch(url, {
      method,
      headers: {
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(headers ?? {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      keepalive: true,
    });
  } catch {
    // Non-blocking sync: LocalStorage remains the primary local persistence layer
  }
}

export class LocalStoragePasteService implements PasteStorage {
  async getAllPastes(options?: GetPastesOptions): Promise<Paste[]> {
    const all = readLocalPastes();
    const ownerToken = options?.ownerToken ?? getCurrentOwnerToken();
    const isAdmin = options?.isAdmin ?? isAdminSessionActive();

    const filtered = all.filter((paste) => {
      if (!options?.includeExpired && isPasteExpired(paste)) return false;

      if (paste.visibility === "private") {
        if (!options?.includePrivate && !isAdmin) {
          // Only show private pastes in "My Pastes" or owner view when ownerToken matches
          return false;
        }
        return canAccessPrivatePaste(paste, { ownerToken, isAdmin });
      }
      return true;
    });

    return filtered.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getPasteById(
    id: string,
    options?: GetPastesOptions
  ): Promise<Paste | null> {
    const cleanId = id.trim();
    if (!cleanId) return null;

    const ownerToken = options?.ownerToken ?? getCurrentOwnerToken();
    const isAdmin = options?.isAdmin ?? isAdminSessionActive();

    const all = readLocalPastes();
    const found = all.find((paste) => paste.id === cleanId);

    if (found) {
      if (!options?.includeExpired && isPasteExpired(found)) {
        return null;
      }
      if (!canAccessPrivatePaste(found, { ownerToken, isAdmin })) {
        return null;
      }
      return found;
    }

    if (isBrowser()) {
      try {
        const res = await fetch(`/api/pastes/${encodeURIComponent(cleanId)}`, {
          cache: "no-store",
          headers: {
            ...(ownerToken ? { "x-mypaste-owner": ownerToken } : {}),
            ...(isAdmin ? { "x-mypaste-admin": "true" } : {}),
          },
        });
        if (res.ok) {
          const data = (await res.json()) as Paste & { paste?: Paste };
          const candidate = data.paste ?? (data.id ? data : null);
          if (candidate) {
            const normalized = normalizePaste(candidate);
            if (!options?.includeExpired && isPasteExpired(normalized)) {
              return null;
            }
            return normalized;
          }
        }
      } catch {
        // Ignore network fallback failure
      }
    }

    return null;
  }

  async isSlugAvailable(slug: string): Promise<boolean> {
    const clean = slug.trim();
    const validation = validateCustomSlug(clean);
    if (!validation.valid) return false;

    const all = readLocalPastes();
    return !all.some((p) => p.id.toLowerCase() === clean.toLowerCase());
  }

  async createPaste(data: CreatePasteInput): Promise<Paste> {
    if (!data.content || !data.content.trim()) {
      throw new Error("Paste content cannot be empty.");
    }

    const all = readLocalPastes();
    const now = new Date();
    const resolvedType = resolveContentType(data.contentType, data.content);

    if (resolvedType === "json") {
      const validation = validateJsonContent(data.content);
      if (!validation.valid) {
        throw new Error(`Invalid JSON: ${validation.error}`);
      }
    }

    let id = "";
    if (data.id && data.id.trim()) {
      const customSlug = data.id.trim();
      const check = validateCustomSlug(customSlug);
      if (!check.valid) {
        throw new Error(check.error || "Invalid custom URL slug.");
      }
      if (all.some((p) => p.id.toLowerCase() === customSlug.toLowerCase())) {
        throw new Error(
          `The custom URL "${customSlug}" is already in use. Please choose another.`
        );
      }
      id = customSlug;
    } else {
      id = generatePasteId(8);
      while (all.some((p) => p.id === id)) {
        id = generatePasteId(8);
      }
    }

    const visibility =
      data.visibility ?? (data.isPublic === false ? "private" : "public");
    const passwordTrimmed = data.password?.trim() ?? "";
    const passwordProtected = passwordTrimmed.length > 0;
    const passwordHash = passwordProtected
      ? await hashPassword(passwordTrimmed)
      : null;

    const ownerToken = data.ownerToken || getOrCreateOwnerToken();
    const expirationOption = data.expirationOption ?? "never";

    const newPaste: Paste = {
      id,
      title: data.title?.trim() || "Untitled Paste",
      description: data.description?.trim() || undefined,
      content: data.content,
      contentType: resolvedType,
      category: data.category ?? "none",
      tags: Array.isArray(data.tags) ? data.tags : [],
      visibility,
      passwordProtected,
      passwordHash,
      ownerToken,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: calculateExpirationDate(expirationOption, now),
      expirationOption,
      sizeBytes: calculateByteSize(data.content),
      isPublic: visibility === "public",
    };

    const next = [newPaste, ...all];
    writeLocalPastes(next);
    notifyPasteChange();
    await syncToServer("POST", "/api/pastes", { paste: newPaste });
    return newPaste;
  }

  async updatePaste(id: string, data: UpdatePasteInput): Promise<Paste> {
    const all = readLocalPastes();
    const index = all.findIndex((p) => p.id === id);
    if (index === -1) {
      throw new Error("Paste not found.");
    }

    const existing = all[index];
    const nextContent =
      data.content !== undefined ? data.content : existing.content;
    if (!nextContent.trim()) {
      throw new Error("Paste content cannot be empty.");
    }

    const nextType = data.contentType
      ? resolveContentType(data.contentType, nextContent)
      : existing.contentType;

    if (nextType === "json") {
      const validation = validateJsonContent(nextContent);
      if (!validation.valid) {
        throw new Error(`Invalid JSON: ${validation.error}`);
      }
    }

    const now = new Date();
    const nextExpiration = data.expirationOption ?? existing.expirationOption;
    const nextExpiresAt =
      data.expirationOption !== undefined
        ? calculateExpirationDate(inputOrExisting(data.expirationOption), now)
        : existing.expiresAt;

    const nextVisibility =
      data.visibility ??
      (data.isPublic !== undefined
        ? data.isPublic
          ? "public"
          : "private"
        : existing.visibility);

    let nextPasswordProtected = existing.passwordProtected;
    let nextPasswordHash = existing.passwordHash;

    if (data.password === null) {
      nextPasswordProtected = false;
      nextPasswordHash = null;
    } else if (typeof data.password === "string" && data.password.trim()) {
      nextPasswordProtected = true;
      nextPasswordHash = await hashPassword(data.password.trim());
    }

    const updated: Paste = {
      ...existing,
      title:
        data.title !== undefined
          ? data.title.trim() || "Untitled Paste"
          : existing.title,
      description:
        data.description !== undefined
          ? data.description.trim() || undefined
          : existing.description,
      content: nextContent,
      contentType: nextType,
      category: data.category ?? existing.category,
      tags: data.tags ?? existing.tags,
      visibility: nextVisibility,
      passwordProtected: nextPasswordProtected,
      passwordHash: nextPasswordHash,
      updatedAt: now.toISOString(),
      expirationOption: nextExpiration,
      expiresAt: nextExpiresAt,
      sizeBytes: calculateByteSize(nextContent),
      isPublic: nextVisibility === "public",
    };

    const next = [...all];
    next[index] = updated;
    writeLocalPastes(next);
    notifyPasteChange();
    await syncToServer(
      "PUT",
      `/api/pastes/${encodeURIComponent(id)}`,
      { paste: updated },
      {
        ...(getCurrentOwnerToken()
          ? { "x-mypaste-owner": getCurrentOwnerToken() }
          : {}),
        ...(isAdminSessionActive() ? { "x-mypaste-admin": "true" } : {}),
      }
    );
    return updated;
  }

  async deletePaste(id: string): Promise<boolean> {
    const all = readLocalPastes();
    const next = all.filter((p) => p.id !== id);
    if (next.length === all.length) {
      return false;
    }
    writeLocalPastes(next);
    notifyPasteChange();
    await syncToServer(
      "DELETE",
      `/api/pastes/${encodeURIComponent(id)}`,
      undefined,
      {
        ...(getCurrentOwnerToken()
          ? { "x-mypaste-owner": getCurrentOwnerToken() }
          : {}),
        ...(isAdminSessionActive() ? { "x-mypaste-admin": "true" } : {}),
      }
    );
    return true;
  }
}

function inputOrExisting(opt: Paste["expirationOption"]) {
  return opt;
}

export const localStoragePasteService = new LocalStoragePasteService();
