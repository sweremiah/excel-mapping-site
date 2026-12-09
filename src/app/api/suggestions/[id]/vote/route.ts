import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured yet." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid suggestion ID." }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("increment_suggestion_votes", {
    suggestion_id: id,
  });

  if (error || typeof data !== "number") {
    return NextResponse.json(
      { error: "Could not record upvote. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json({ id, votes: data });
}
