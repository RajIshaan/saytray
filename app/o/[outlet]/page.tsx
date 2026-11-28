import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-server";
import type { MenuItem, Outlet } from "@/lib/types";
import { CustomerApp } from "./customer-app";

export const dynamic = "force-dynamic";

export default async function CustomerPage({ params }: PageProps<"/o/[outlet]">) {
  const { outlet: slug } = await params;
  const admin = supabaseAdmin();
  const { data: outlet } = await admin.from("outlets").select("*").eq("slug", slug).single<Outlet>();
  if (!outlet) notFound();

  const { data: menu } = await admin
    .from("menu_items")
    .select("*")
    .eq("outlet_id", outlet.id)
    .eq("available", true)
    .order("sort");

  return <CustomerApp outlet={outlet} menu={(menu as MenuItem[]) ?? []} />;
}
