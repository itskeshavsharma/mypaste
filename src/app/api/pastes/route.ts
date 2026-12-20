import { NextRequest, NextResponse } from "next/server";
import {
  sanitizePasteForPublicApi,
  serverCreatePaste,
  serverGetAllPastes,
  serverUpsertPaste,
} from "@/lib/storage/server-store";
import type { CreatePasteInput, Paste } from "@/lib/storage/types";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export async function GET(request: NextRequest) {
  const includeExpired =
    request.nextUrl.searchParams.get("includeExpired") === "true";
  const includePrivate =
    request.nextUrl.searchParams.get("includePrivate") === "true";
  const ownerToken = request.headers.get("x-mypaste-owner") ?? undefined;
  const isAdmin = request.headers.get("x-mypaste-admin") === "true";

  const pastes = serverGetAllPastes({
    includeExpired,
    includePrivate,
    ownerToken,
    isAdmin,
  }).map(sanitizePasteForPublicApi);

  return NextResponse.json({ pastes }, { headers: NO_CACHE_HEADERS });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as
      | { paste?: Paste }
      | CreatePasteInput;

    if ("paste" in body && body.paste && body.paste.id) {
      const saved = serverUpsertPaste(body.paste);
      return NextResponse.json(sanitizePasteForPublicApi(saved), {
        status: 201,
        headers: NO_CACHE_HEADERS,
      });
    }

    const input = body as CreatePasteInput;
    if (!input.content || typeof input.content !== "string") {
      return NextResponse.json(
        { error: "Paste content is required." },
        { status: 400, headers: NO_CACHE_HEADERS }
      );
    }

    const created = await serverCreatePaste(input);
    return NextResponse.json(sanitizePasteForPublicApi(created), {
      status: 201,
      headers: NO_CACHE_HEADERS,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to create paste.";
    return NextResponse.json(
      { error: message },
      { status: 400, headers: NO_CACHE_HEADERS }
    );
  }
}
