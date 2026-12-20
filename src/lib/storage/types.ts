export type ResolvedContentType =
  | "json"
  | "plaintext"
  | "javascript"
  | "html"
  | "css"
  | "python"
  | "sql"
  | "xml"
  | "none";

export type PasteContentType = "auto" | ResolvedContentType;

export type PasteExpiration = "never" | "1h" | "1d" | "7d" | "30d";

export type PasteCategory =
  | "none"
  | "configuration"
  | "code"
  | "text"
  | "other";

export type PasteVisibility = "public" | "private";

export interface Paste {
  id: string;
  title: string;
  description?: string;
  content: string;
  contentType: ResolvedContentType;
  category: PasteCategory;
  tags: string[];
  visibility: PasteVisibility;
  passwordProtected: boolean;
  passwordHash: string | null;
  ownerToken?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  expirationOption: PasteExpiration;
  sizeBytes: number;
  isPublic: boolean;
}

export interface CreatePasteInput {
  id?: string;
  title?: string;
  description?: string;
  content: string;
  contentType: PasteContentType;
  category?: PasteCategory;
  tags?: string[];
  visibility?: PasteVisibility;
  password?: string;
  expirationOption?: PasteExpiration;
  ownerToken?: string;
  isPublic?: boolean;
}

export interface UpdatePasteInput {
  title?: string;
  description?: string;
  content?: string;
  contentType?: PasteContentType;
  category?: PasteCategory;
  tags?: string[];
  visibility?: PasteVisibility;
  password?: string | null;
  expirationOption?: PasteExpiration;
  isPublic?: boolean;
}

export interface GetPastesOptions {
  includeExpired?: boolean;
  includePrivate?: boolean;
  ownerToken?: string;
  isAdmin?: boolean;
}

export interface PasteStorage {
  getAllPastes(options?: GetPastesOptions): Promise<Paste[]>;
  getPasteById(id: string, options?: GetPastesOptions): Promise<Paste | null>;
  createPaste(data: CreatePasteInput): Promise<Paste>;
  updatePaste(id: string, data: UpdatePasteInput): Promise<Paste>;
  deletePaste(id: string): Promise<boolean>;
  isSlugAvailable(slug: string): Promise<boolean>;
}
