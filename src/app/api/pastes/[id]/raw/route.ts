import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/security/crypto";
import { serverGetPasteById } from "@/lib/storage/server-store";
import { getRawMimeType } from "@/lib/storage/utils";

const NO_CACHE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
  Pragma: "no-cache",
  Expires: "0",
};

export async function handleRawPasteRequest(
  request: NextRequest,
  id: string
): Promise<NextResponse> {
  const ownerToken = request.headers.get("x-mypaste-owner") ?? undefined;
  const isAdmin = request.headers.get("x-mypaste-admin") === "true";

  const paste = serverGetPasteById(id, { ownerToken, isAdmin });

  if (!paste) {
    return new NextResponse("Paste not found or access denied", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        ...NO_CACHE_HEADERS,
      },
    });
  }

  if (paste.passwordProtected) {
    const unlockedCookie = request.cookies.get(`mypaste_unlock_${id}`)?.value;
    const headerPassword = request.headers.get("x-paste-password");
    const isAuthorized =
      unlockedCookie === "1" ||
      (headerPassword
        ? await verifyPassword(headerPassword, paste.passwordHash)
        : false);

    if (!isAuthorized) {
      return new NextResponse(
        "Unauthorized: Password verification required to view raw content.",
        {
          status: 401,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            ...NO_CACHE_HEADERS,
          },
        }
      );
    }
  }

  return new NextResponse(paste.content, {
    status: 200,
    headers: {
      "Content-Type": getRawMimeType(paste.contentType),
      ...NO_CACHE_HEADERS,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleRawPasteRequest(request, id);
}
