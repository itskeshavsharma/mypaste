import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/security/crypto";
import { serverGetPasteById } from "@/lib/storage/server-store";

export async function POST(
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
      { status: 404 }
    );
  }

  if (!paste.passwordProtected) {
    return NextResponse.json({ verified: true, content: paste.content });
  }

  try {
    const body = (await request.json()) as { password?: string };
    const password = body.password ?? "";
    const ok = await verifyPassword(password, paste.passwordHash);

    if (!ok) {
      return NextResponse.json(
        { verified: false, error: "Incorrect password" },
        { status: 401 }
      );
    }

    const response = NextResponse.json({
      verified: true,
      content: paste.content,
    });
    response.cookies.set(`mypaste_unlock_${id}`, "1", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid verification request" },
      { status: 400 }
    );
  }
}
