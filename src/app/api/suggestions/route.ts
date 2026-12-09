import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET() {
  const supabase = getSupabaseServerClient();
  return NextResponse.json({ configured: Boolean(supabase) });
}

export async function POST(request: Request) {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured yet. Add credentials in .env.local to enable submissions.",
      },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  // Honeypot field: silently accept and ignore automated bot submissions
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true }, { status: 200 });
  }

  const rawName = typeof body.name === "string" ? body.name.trim() : "";
  const name = rawName.length > 0 ? rawName : null;
  const description = typeof body.description === "string" ? body.description.trim() : "";

  if (name && name.length > 100) {
    return NextResponse.json(
      { error: "Name must be 100 characters or fewer." },
      { status: 400 },
    );
  }

  if (description.length < 5 || description.length > 1000) {
    return NextResponse.json(
      { error: "Please share at least 5 characters (max 1000)." },
      { status: 400 },
    );
  }

  const { error } = await supabase
    .from("suggestions")
    .insert({ name, description });

  if (error) {
    console.error("[POST /api/suggestions] Supabase insert error:", error);
    return NextResponse.json(
      {
        error:
          process.env.NODE_ENV !== "production"
            ? `Could not save feedback: ${error.message}`
            : "Could not save feedback. Please try again.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
