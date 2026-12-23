"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { tool } from "@/lib/registry";
import type { SearchRow } from "@/lib/types";
import { api, Load, refresh, Spin, useAct, useApi } from "../ui";
import { ResultView } from "../result";
export function Result({ id }: { id: string }) {
  const s = useApi<SearchRow>(`/api/data/searches?id=${id}`), { act, busy } = useAct(), router = useRouter();
  return <Load s={s}>{(r) => { const t = tool(r.tool), can = r.query_type !== "cpf" && !t?.consent; return <><div className="flex items-center justify-between gap-3 mb-3 min-h-9"><Link href={`/${r.module}/${r.tool}`} className="text-mid hover:text-ink">{t?.name}</Link>{busy && <span className="flex items-center gap-2 text-mid"><Spin />Consultando de novo</span>}</div><ResultView row={r} onChange={(p) => s.mutate({ ...r, ...p }, { revalidate: false })} onAgain={can ? () => act(async () => { const n = await api("/api/run", "POST", { tool: r.tool, input: r.query, force: true, investigation_id: r.investigation_id }); refresh("/api/data/searches"); router.push(`/result/${n.id}`); }, "Consulta atualizada") : undefined} /></>; }}</Load>;
}
