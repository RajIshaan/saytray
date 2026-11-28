import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { supabaseAdmin } from "@/lib/supabase-server";

/** Menu items CRUD for the restaurant dashboard (owner-authenticated). */
async function requireOwner(outletId: string) {
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: outlet } = await supabase
    .from("outlets")
    .select("id")
    .eq("id", outletId)
    .eq("owner", user.id)
    .single();
  return outlet;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const outlet = await requireOwner(body.outlet_id);
  if (!outlet) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { data: item, error } = await supabaseServer().then((s) =>
    s.from("menu_items").insert(body).select().single()
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ item });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const outlet = await requireOwner(body.outlet_id);
  if (!outlet) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  const { id, ...patch } = body;
  const { error } = await supabaseServer().then((s) => s.from("menu_items").update(patch).eq("id", id));
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not allowed" }, { status: 403 });
  // RLS enforces ownership; delete directly
  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ ok: true });
}

void supabaseAdmin;
