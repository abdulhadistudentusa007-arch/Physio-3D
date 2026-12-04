import { NextResponse } from "next/server";
import { getDisorderDetail } from "@/lib/queries";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const detail = await getDisorderDetail(slug);
    if (!detail) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(detail);
  } catch (error) {
    console.error(`GET /api/disorders/${slug} failed`, error);
    return NextResponse.json({ error: "Failed to load disorder" }, { status: 500 });
  }
}
