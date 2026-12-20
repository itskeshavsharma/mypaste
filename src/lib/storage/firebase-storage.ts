import type {
  CreatePasteInput,
  GetPastesOptions,
  Paste,
  PasteStorage,
  UpdatePasteInput,
} from "./types";

/**
 * Firebase Firestore Paste Storage Adapter (Placeholder)
 * ------------------------------------------------------
 * Ready for future Firebase integration without changing any UI components.
 *
 * Planned Firestore Collection Structure:
 * - Collection: `pastes/{pasteId}`
 *   Fields: id, title, description, content, contentType, category, tags,
 *           visibility, passwordProtected, passwordHash, ownerUid,
 *           createdAt, updatedAt, expiresAt, expirationOption, sizeBytes
 */
export class FirebasePasteStorageService implements PasteStorage {
  private notConfiguredError(): never {
    throw new Error(
      "Firebase storage adapter is not configured yet. Set NEXT_PUBLIC_STORAGE_PROVIDER=local or implement FirebasePasteStorageService in src/lib/storage/firebase-storage.ts."
    );
  }

  async getAllPastes(_options?: GetPastesOptions): Promise<Paste[]> {
    this.notConfiguredError();
  }

  async getPasteById(
    _id: string,
    _options?: GetPastesOptions
  ): Promise<Paste | null> {
    this.notConfiguredError();
  }

  async createPaste(_data: CreatePasteInput): Promise<Paste> {
    this.notConfiguredError();
  }

  async updatePaste(_id: string, _data: UpdatePasteInput): Promise<Paste> {
    this.notConfiguredError();
  }

  async deletePaste(_id: string): Promise<boolean> {
    this.notConfiguredError();
  }

  async isSlugAvailable(_slug: string): Promise<boolean> {
    this.notConfiguredError();
  }
}

export const firebasePasteStorageService = new FirebasePasteStorageService();
