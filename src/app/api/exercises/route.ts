import { NextResponse, type NextRequest } from "next/server";
import { listExercises } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  try {
    const items = await listExercises({
      q: sp.get("q") ?? undefined,
      region: sp.get("region") ?? undefined,
      kind: sp.get("kind") ?? undefined,
    });
    return NextResponse.json({ count: items.length, items });
  } catch (error) {
    console.error("GET /api/exercises failed", error);
    return NextResponse.json({ error: "Failed to load exercises" }, { status: 500 });
  }
}
