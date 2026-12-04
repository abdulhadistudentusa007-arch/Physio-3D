import { NextResponse, type NextRequest } from "next/server";
import { listDisorders } from "@/lib/queries";
import { CATEGORIES, REGIONS, STAGES, WEEKS, type StageKey, type WeekKey } from "@/data/constants";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const stageParam = sp.get("stage");
  const weekParam = sp.get("week");
  const category = sp.get("category") ?? undefined;
  const region = sp.get("region") ?? undefined;

  const stage = STAGES.find((s) => s.key === stageParam)?.key as StageKey | undefined;
  const week = WEEKS.find((w) => w === weekParam) as WeekKey | undefined;

  try {
    const items = await listDisorders({
      q: sp.get("q") ?? undefined,
      category: CATEGORIES.includes(category as (typeof CATEGORIES)[number]) ? category : undefined,
      region: REGIONS.includes(region as (typeof REGIONS)[number]) ? region : undefined,
      stage,
      week,
    });
    return NextResponse.json({ count: items.length, items });
  } catch (error) {
    console.error("GET /api/disorders failed", error);
    return NextResponse.json({ error: "Failed to load disorders" }, { status: 500 });
  }
}
