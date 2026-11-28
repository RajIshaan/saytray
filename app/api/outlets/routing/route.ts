import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";

/** PATCH /api/outlets/routing — update token routing preferences (owner only). */
export async function PATCH(req: NextRequest) {
  const { outletId, routing } = await req.json();
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const { error } = await supabase
    .from("outlets")
    .update({ routing })
    .eq("id", outletId)
    .eq("owner", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}
