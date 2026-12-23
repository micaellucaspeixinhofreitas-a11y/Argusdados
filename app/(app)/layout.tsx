import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/shell";
import { configured, db } from "@/lib/server/supabase";
export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!configured()) redirect("/login");
  const sb = await db(), { data } = await sb.auth.getUser(); if (!data.user) redirect("/login");
  const { data: ok } = await sb.from("intel_access").select("user_id").maybeSingle(); if (!ok) redirect("/login?sem-acesso=1");
  return <Shell email={data.user.email ?? ""} collapsed={(await cookies()).get("ios-side")?.value === "1"}>{children}</Shell>;
}
