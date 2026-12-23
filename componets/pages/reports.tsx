"use client";
import { useState } from "react";
import { TEMPLATES } from "@/lib/report-templates";
import { api, Empty, Head, Load, Modal, Pager, refresh, useAct, useApi, useUi, when } from "../ui";
import { ReportForm } from "../report-form";
export function ReportList({ inv }: { inv?: string }) {
  const [p, set] = useState(0), s = useApi(`/api/data/reports?page=${p}${inv ? `&investigation_id=${inv}` : ""}`), { act } = useAct(), { confirm } = useUi();
  return <Load s={s}>{(r) => r.rows.length ? <div className="panel"><ul className="divide-y">{r.rows.map((x: any) => <li key={x.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="font-medium break-words">{x.title}</p><p className="text-mid">{TEMPLATES.find((t) => t.id === x.template)?.name}, {when(x.created_at)}</p></div><div className="flex gap-1.5"><a className="btn" href={`/api/reports/${x.id}/pdf`} target="_blank" rel="noopener">Abrir</a><a className="btn" href={`/api/reports/${x.id}/pdf?download`} download>Baixar PDF</a><button className="btn btn-ghost btn-bad" onClick={async () => { if (await confirm({ title: "Excluir este relatório?", action: "Excluir relatório", danger: true })) act(async () => { await api(`/api/data/reports?id=${x.id}`, "DELETE"); refresh("/api/data/reports"); }, "Relatório excluído"); }}>Excluir</button></div></li>)}</ul><Pager page={p} size={25} total={r.total} set={set} /></div> : <Empty title="Nenhum relatório">O relatório guarda uma cópia dos dados do momento em que foi gerado.</Empty>}</Load>;
}
export function Reports() { const [o, set] = useState(false); return <><Head title="Reports" sub="Relatórios em PDF, com fontes, datas, evidências e limitações."><button className="btn btn-main" onClick={() => set(true)}>Novo relatório</button></Head><ReportList />{o && <Modal title="Novo relatório" close={() => set(false)}><ReportForm done={() => set(false)} /></Modal>}</>; }
