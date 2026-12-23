"use client";
import { useState } from "react";
import { TEMPLATES } from "@/lib/report-templates";
import { tool } from "@/lib/registry";
import { api, Label, refresh, Spin, useAct, useApi } from "./ui";
export function ReportForm({ search, investigation, done }: { search?: { id: string; module: string; tool: string; title: string }; investigation?: { id: string; name: string }; done: () => void }) {
  const inv = useApi(!search && !investigation ? "/api/data/investigations?size=200" : null), auto = search ? TEMPLATES.find((t) => t.modules && (t.modules as readonly string[]).includes(search.module))?.id ?? "investigacao" : "investigacao";
  const [t, setT] = useState<string>(auto), [title, setTitle] = useState(search ? `${tool(search.tool)?.name}: ${search.title}` : investigation?.name ?? ""), [id, setId] = useState(investigation?.id ?? ""), [sum, setS] = useState(""), [rem, setR] = useState(""), [out, setOut] = useState<any>(null), { act, busy } = useAct();
  if (out) return <div><p className="mb-4">O relatório está pronto e ficou guardado em Reports.</p><div className="flex gap-2"><a className="btn btn-main" href={`/api/reports/${out.id}/pdf?download`} download>Baixar PDF</a><a className="btn" href={`/api/reports/${out.id}/pdf`} target="_blank" rel="noopener">Abrir</a><button className="btn btn-ghost" onClick={done}>Fechar</button></div></div>;
  return <form onSubmit={(e) => { e.preventDefault(); act(async () => { const r = await api("/api/reports", "POST", { template: t, title, summary: sum || undefined, remarks: rem || undefined, investigation_id: search ? null : id, search_id: search?.id ?? null }); refresh("/api/data/reports"); setOut(r); }, "Relatório criado"); }}>
    {inv.data && <Label t="Investigação"><select className="field" required value={id} onChange={(e) => { setId(e.target.value); if (!title) setTitle(inv.data.rows.find((x: any) => x.id === e.target.value)?.name ?? ""); }}><option value="">Escolha</option>{inv.data.rows.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>}
    {!search && <Label t="Modelo"><select className="field" value={t} onChange={(e) => setT(e.target.value)}>{TEMPLATES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>}
    <Label t="Título"><input className="field" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></Label><Label t="Resumo executivo (opcional)" hint="Os totais e as divergências entram sozinhos."><textarea className="field" rows={4} maxLength={12000} value={sum} onChange={(e) => setS(e.target.value)} /></Label><Label t="Observações (opcional)"><textarea className="field" rows={3} maxLength={8000} value={rem} onChange={(e) => setR(e.target.value)} /></Label>
    <button className="btn btn-main w-full" disabled={!!busy}>{busy && <Spin />}Gerar relatório</button></form>;
}
