import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

type MetricEvent = "apply_click" | "studio_upload";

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
    const originHost = new URL(origin).host;
    const expectedHost =
      request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
      request.headers.get("host") ||
      new URL(request.url).host;
    return originHost === expectedHost;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  let event: MetricEvent | null = null;
  let count = 1;

  try {
    const body = (await request.json()) as { event?: unknown; count?: unknown };
    if (body.event === "apply_click" || body.event === "studio_upload") {
      event = body.event;
    }
    if (typeof body.count === "number" && Number.isFinite(body.count)) {
      count = Math.max(1, Math.min(50, Math.floor(body.count)));
    }
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (!event) {
    return NextResponse.json(
      { error: "Unsupported metric event" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: true, configured: false }, { headers: NO_STORE_HEADERS });
  }

  const month = getCurrentMonthKey();
  const rpcName =
    event === "apply_click" ? "increment_apply_clicks" : "increment_studio_uploads";

  try {
    const { error } = await supabase.rpc(rpcName, {
      target_month: month,
      delta: count,
    });

    if (error) {
      console.error(`[/api/metrics POST] ${rpcName} error:`, error.message);
      return NextResponse.json(
        { ok: false, configured: true },
        { status: 503, headers: NO_STORE_HEADERS },
      );
    }

    return NextResponse.json({ ok: true, configured: true }, { headers: NO_STORE_HEADERS });
  } catch (err) {
    console.error(`[/api/metrics POST] Unexpected error:`, err);
    return NextResponse.json(
      { ok: false, configured: true },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
