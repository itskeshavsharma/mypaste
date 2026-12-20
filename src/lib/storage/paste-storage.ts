import { firebasePasteStorageService } from "./firebase-storage";
import { localStoragePasteService } from "./local-storage";
import type { PasteStorage } from "./types";

const provider = process.env.NEXT_PUBLIC_STORAGE_PROVIDER || "local";

/**
 * Unified storage instance used across all MyPaste pages and components.
 * Swap `NEXT_PUBLIC_STORAGE_PROVIDER` to `"firebase"` once Firebase is connected.
 */
export const pasteStorage: PasteStorage =
  provider === "firebase"
    ? firebasePasteStorageService
    : localStoragePasteService;

export * from "./types";
export * from "./utils";
