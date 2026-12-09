import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function getCurrentMonthKey(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function isSameOriginRequest(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const reqUrl = new URL(request.url);
    return origin === reqUrl.origin;
  } catch {
    return false;
  }
}

async function getAllTimeViews(supabase: NonNullable<ReturnType<typeof getSupabaseServerClient>>): Promise<number | null> {
  const { data, error } = await supabase.from("monthly_views").select("views");
  if (error) {
    console.error("[/api/views] Supabase sum error:", error.message);
    return null;
  }
  return (data ?? []).reduce((sum, row) => sum + (Number(row.views) || 0), 0);
}

export async function GET() {
  const month = getCurrentMonthKey();
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { configured: false, month, views: null },
      { headers: NO_STORE_HEADERS },
    );
  }

  try {
    const totalViews = await getAllTimeViews(supabase);

    if (totalViews === null) {
      return NextResponse.json(
        { configured: true, error: true, month, views: null },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json(
      {
        configured: true,
        month,
        views: totalViews,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("[/api/views GET] Unexpected error:", err);
    return NextResponse.json(
      { configured: true, error: true, month, views: null },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const month = getCurrentMonthKey();
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return NextResponse.json(
      { configured: false, month, views: null },
      { headers: NO_STORE_HEADERS },
    );
  }

  try {
    const { data, error } = await supabase.rpc("increment_monthly_views", {
      target_month: month,
    });

    if (error) {
      console.error("[/api/views POST] Supabase RPC error:", error.message);
      return NextResponse.json(
        { configured: true, error: true, month, views: null },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    const totalViews = await getAllTimeViews(supabase);
    const fallbackViews = typeof data === "number" ? data : Number(data);
    const views = totalViews ?? (Number.isFinite(fallbackViews) ? fallbackViews : null);

    return NextResponse.json(
      {
        configured: true,
        month,
        views,
      },
      { headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error("[/api/views POST] Unexpected error:", err);
    return NextResponse.json(
      { configured: true, error: true, month, views: null },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
