/**
 * Modular Security & Hashing Utilities
 * ------------------------------------
 * Uses Web Crypto SHA-256 with per-password random salts (available in both
 * modern browsers and Node.js 22+). Designed to be replaced by Firebase
 * Authentication & server-side bcrypt/scrypt/Firestore Rules in production.
 */

const OWNER_TOKEN_KEY = "mypaste_owner_token_v1";
const ADMIN_SESSION_KEY = "mypaste_admin_session_v1";
const UNLOCKED_SESSION_PREFIX = "mypaste_unlocked_";

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function hashPassword(password: string): Promise<string> {
  const saltBytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(saltBytes);
  const salt = toHex(saltBytes);
  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  const hashHex = toHex(new Uint8Array(digest));
  return `${salt}:${hashHex}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined
): Promise<boolean> {
  if (!storedHash || !storedHash.includes(":")) return false;
  const [salt, expectedHash] = storedHash.split(":");
  if (!salt || !expectedHash) return false;

  const encoded = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  const actualHash = toHex(new Uint8Array(digest));
  return constantTimeEqual(actualHash, expectedHash);
}

export function getOrCreateOwnerToken(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(OWNER_TOKEN_KEY);
    if (existing && existing.length >= 16) return existing;

    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    const token = toHex(bytes);
    window.localStorage.setItem(OWNER_TOKEN_KEY, token);
    return token;
  } catch {
    return "";
  }
}

export function getCurrentOwnerToken(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(OWNER_TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export function isAdminSessionActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_KEY) === "true";
  } catch {
    return false;
  }
}

export function setAdminSessionActive(active: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (active) {
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, "true");
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function markPasteUnlockedInSession(pasteId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(`${UNLOCKED_SESSION_PREFIX}${pasteId}`, "true");
  } catch {
    // Ignore
  }
}

export function isPasteUnlockedInSession(pasteId: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return (
      window.sessionStorage.getItem(`${UNLOCKED_SESSION_PREFIX}${pasteId}`) ===
      "true"
    );
  } catch {
    return false;
  }
}
