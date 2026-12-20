import { NextRequest } from "next/server";
import { handleRawPasteRequest } from "@/app/api/pastes/[id]/raw/route";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  return handleRawPasteRequest(request, id);
}
