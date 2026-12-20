import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/security/crypto";
import {
  sanitizePasteForPublicApi,
  serverDeletePaste,
  serverGetPasteById,
  serverUpdatePaste,
  serverUpsertPaste,
} from "@/lib/storage/server-store";
import type { Paste, UpdatePasteInput } from "@/lib/storage/types";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ownerToken = request.headers.get("x-mypaste-owner") ?? undefined;
  const isAdmin = request.headers.get("x-mypaste-admin") === "true";

  const paste = serverGetPasteById(id, { ownerToken, isAdmin });
  if (!paste) {
    return NextResponse.json(
      { error: "Paste not found or access denied" },
      { status: 404, headers: NO_CACHE_HEADERS }
    );
  }

  if (paste.passwordProtected) {
    const unlockedCookie = request.cookies.get(`mypaste_unlock_${id}`)?.value;
    const headerPassword = request.headers.get("x-paste-password");
    const isUnlocked =
      unlockedCookie === "1" ||
      (headerPassword
        ? await verifyPassword(headerPassword, paste.passwordHash)
        : false);

    if (isUnlocked) {
      const { passwordHash: _hash, ...safe } = paste;
      return NextResponse.json(safe, { status: 200, headers: NO_CACHE_HEADERS });
    }
  }

  return NextResponse.json(sanitizePasteForPublicApi(paste), {
    status: 200,
    headers: NO_CACHE_HEADERS,
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as
      | { paste?: Paste }
      | UpdatePasteInput;

    if ("paste" in body && body.paste && body.paste.id === id) {
      const saved = serverUpsertPaste(body.paste);
      return NextResponse.json(sanitizePasteForPublicApi(saved), {
        status: 200,
        headers: NO_CACHE_HEADERS,
      });
    }

    const updated = await serverUpdatePaste(id, body as UpdatePasteInput);
    if (!updated) {
      return NextResponse.json(
        { error: "Paste not found" },
        { status: 404, headers: NO_CACHE_HEADERS }
      );
    }

    return NextResponse.json(sanitizePasteForPublicApi(updated), {
      status: 200,
      headers: NO_CACHE_HEADERS,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update paste.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const deleted = serverDeletePaste(id);

  if (!deleted) {
    return NextResponse.json(
      { error: "Paste not found" },
      { status: 404, headers: NO_CACHE_HEADERS }
    );
  }

  return NextResponse.json(
    { deleted: true, id },
    { status: 200, headers: NO_CACHE_HEADERS }
  );
}
