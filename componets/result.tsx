"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bookmark, ChevronDown, Copy, Download, ExternalLink, FileText, FolderPlus, Pin, RotateCw, Sparkles, Star, TriangleAlert } from "lucide-react";
import type { Finding, SearchRow, Section, SourceRun, SuggestedEntity } from "@/lib/types";
import { tool } from "@/lib/registry";
import { ago, api, CONF, copy, ENT, Gauge, Label, Modal, num, refresh, Spin, State, useAct, useApi, useUi, VER, when } from "./ui";
import { Ai } from "./ai";
import { ReportForm } from "./report-form";

const TONE = { ok: "text-lime", warn: "text-warn", bad: "text-bad" };
const Ext = ({ href, children }: { href: string; children: React.ReactNode }) => href.startsWith("/") ? <Link href={href} className="underline decoration-edge underline-offset-2 hover:decoration-lime">{children}</Link> : /^https?:\/\//i.test(href) ? <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-edge underline-offset-2 hover:decoration-lime break-all">{children}</a> : <>{children}</>;

export function InvestigationPick({ value, set, required }: { value: string; set: (v: string) => void; required?: boolean }) {
  const s = useApi("/api/data/investigations?size=200"), [name, setName] = useState(""), { act, busy } = useAct();
  return <><Label t="Investigação"><select className="field" value={value} onChange={(e) => set(e.target.value)}><option value="">{required ? "Escolha" : "Nenhuma"}</option>{s.data?.rows.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>
    <div className="flex gap-2 mb-4"><input aria-label="Nome da nova investigação" className="field" placeholder="Ou crie uma nova" value={name} maxLength={160} onChange={(e) => setName(e.target.value)} /><button type="button" className="btn" disabled={!name.trim() || !!busy} onClick={() => act(async () => { const r = await api("/api/data/investigations", "POST", { name }); await s.mutate(); set(r.id); setName(""); refresh("/api/stats"); }, "Investigação criada")}>Criar</button></div></>;
}

function Rows({ sec, pin }: { sec: Section; pin: (f: Finding) => void }) {
  const [n, set] = useState(12), { act } = useAct();
  return <section aria-label={sec.title} className="border-t first:border-t-0">
    <div className="px-4 pt-3.5 pb-1.5"><h3 className="text-[15px]">{sec.title}{sec.findings.length > 12 && <span className="text-dim font-normal"> ({num(sec.findings.length)})</span>}</h3>{sec.hint && <p className="text-dim text-[12.5px] mt-0.5 max-w-[75ch]">{sec.hint}</p>}</div>
    <dl>{sec.findings.slice(0, n).map((f, i) => <div key={i} className="group grid grid-cols-[1fr_auto] md:grid-cols-[180px_minmax(0,1fr)_210px] gap-x-4 px-4 py-2 hover:bg-raise/60">
      <dt className="text-mid col-span-2 md:col-span-1 text-[13px] md:text-sm break-words">{f.label}</dt>
      <dd className="min-w-0 break-words"><span className={f.tone ? TONE[f.tone] : ""}>{f.href ? <Ext href={f.href}>{f.value}</Ext> : f.value}</span>{f.note && <span className="block text-dim text-[12.5px] mt-0.5">{f.note}</span>}<span className="md:hidden flex items-center gap-2 text-dim text-[12px] mt-1"><Gauge c={f.confidence} s={f.status} />{f.source}, {VER[f.status].toLowerCase()}</span></dd>
      <dd className="flex items-start justify-end md:justify-between gap-1.5 text-[12.5px] text-dim"><span className="hidden md:flex gap-2 min-w-0 pt-0.5"><span className="pt-0.5"><Gauge c={f.confidence} s={f.status} /></span><span className="truncate" title={`${f.source}, obtido em ${when(f.at)}. ${VER[f.status]}, confiança ${CONF[f.confidence]}.`}>{f.sourceUrl ? <Ext href={f.sourceUrl}>{f.source}</Ext> : f.source}</span></span>
        <span className="flex md:opacity-0 group-hover:opacity-100 focus-within:opacity-100 -my-1"><button className="btn btn-ghost !min-h-8 !w-8 !p-0" aria-label={`Copiar ${f.label}`} title="Copiar" onClick={() => act(() => copy(f.value), "Copiado")}><Copy size={13} /></button><button className="btn btn-ghost !min-h-8 !w-8 !p-0" aria-label={`Guardar ${f.label} como evidência`} title="Guardar como evidência" onClick={() => pin(f)}><Pin size={13} /></button></span></dd></div>)}</dl>
    {sec.findings.length > n && <button className="btn btn-ghost mx-1.5 mb-1.5" onClick={() => set(n + 50)}>Mostrar mais {num(Math.min(50, sec.findings.length - n))}</button>}
  </section>;
}
function Sources({ list }: { list: SourceRun[] }) {
  const m = new Map<string, { name: string; ok: number; n: number; msg: Set<string>; ms: number; cached: boolean; at: string }>();
  list.forEach((r) => { const e = m.get(r.connector) ?? { name: r.name, ok: 0, n: 0, msg: new Set(), ms: 0, cached: true, at: r.at }; e.n++; if (r.ok) e.ok++; else if (r.message) e.msg.add(r.message); e.ms = Math.max(e.ms, r.ms); e.cached &&= r.cached; m.set(r.connector, e); });
  return <ul>{[...m].map(([id, e]) => { const key = [...e.msg].some((x) => /Settings/.test(x)); return <li key={id} className="px-4 py-2.5 border-t"><div className="flex items-center gap-2"><i className={`size-[7px] rounded-full shrink-0 ${e.ok === e.n ? "bg-lime" : key ? "bg-edge" : e.ok ? "bg-warn" : "bg-bad"}`} /><span className="flex-1 min-w-0 truncate">{e.name}</span><span className="text-dim text-[12.5px]">{e.ok ? (e.cached ? `cache, ${ago(e.at)}` : `${num(e.ms)} ms`) : ""}</span></div>{e.ok < e.n && <p className="text-mid text-[12.5px] pl-[15px]">{[...e.msg].join(" ")} {key && <Link href={`/settings#${id}`} className="text-lime hover:underline">Configurar</Link>}</p>}</li>; })}</ul>;
}
function Entities({ row, list }: { row: SearchRow; list: SuggestedEntity[] }) {
  const root = row.result.root, [sel, set] = useState<Set<number>>(new Set()), [inv, setInv] = useState(row.investigation_id ?? ""), [open, setOpen] = useState(false), { act, busy } = useAct(), all = open ? list : list.slice(0, 8);
  if (!root) return null;
  const add = () => act(async () => {
    const make = async (e: { type: string; name: string; key: string; source: string; sourceUrl?: string }) => {
      const p = { type: e.type, name: e.name.slice(0, 300), key: e.key.slice(0, 300), source: e.source, source_url: e.sourceUrl ?? null, investigation_id: inv || null, search_id: row.id };
      try { return (await api("/api/data/entities", "POST", p)).id as string; }
      catch (x) { const r = await api(`/api/data/entities?size=100&type=${p.type}&investigation_id=${inv || "null"}&q=${encodeURIComponent(p.key.slice(0, 90))}`); const hit = r.rows.find((y: any) => y.key === p.key); if (!hit) throw x; return hit.id as string; }
    };
    const base = await make({ ...root, source: tool(row.tool)?.name ?? row.tool });
    for (const i of sel) { const e = list[i], id = await make(e); await api("/api/data/entity_relationships", "POST", { source_id: base, target_id: id, type: e.relation, evidence: e.evidence, source: e.source, source_url: e.sourceUrl ?? null, confidence: e.confidence }).catch((x) => { if (!/já existe/.test(x.message)) throw x; }); }
    refresh("/api/data/"); refresh("/api/stats"); set(new Set());
  }, "Adicionado ao grafo");
  return <div className="panel"><h3 className="px-4 pt-3.5 text-[15px]">Entidades relacionadas</h3><p className="px-4 pb-2 text-dim text-[12.5px]">Nada é ligado sozinho. Marque o que faz sentido e adicione ao grafo.</p>
    <p className="px-4 py-2 border-t break-words"><span className="text-dim">Principal:</span> {root.name}</p>
    <ul className="max-h-80 overflow-y-auto">{all.map((e, i) => <li key={i} className="border-t"><label className="flex gap-3 px-4 py-2 hover:bg-raise/60 cursor-pointer"><input type="checkbox" className="mt-1 size-4 accent-lime shrink-0" checked={sel.has(i)} onChange={() => { const n = new Set(sel); n.has(i) ? n.delete(i) : n.add(i); set(n); }} /><span className="min-w-0"><span className="block break-words">{e.name}</span><span className="block text-dim text-[12.5px] break-words">{ENT[e.type]}. {e.evidence}</span></span></label></li>)}</ul>
    {list.length > 8 && !open && <button className="btn btn-ghost mx-1.5" onClick={() => setOpen(true)}>Ver todas ({list.length})</button>}
    <div className="border-t p-4"><InvestigationPick value={inv} set={setInv} /><button className="btn w-full" disabled={!!busy} onClick={add}>{busy && <Spin />}{sel.size ? `Adicionar ${sel.size + 1} ao grafo` : "Adicionar só a principal"}</button></div></div>;
}

export function ResultView({ row, onChange, onAgain }: { row: SearchRow; onChange: (p: Partial<SearchRow>) => void; onAgain?: () => void }) {
  const r = row.result, { act, busy } = useAct(), { confirm } = useUi(), router = useRouter(), [dlg, setDlg] = useState<"inv" | "ai" | "pdf" | "org" | null>(null), [pin, setPin] = useState<Finding | null>(null), [inv, setInv] = useState(row.investigation_id ?? "");
  const patch = (p: Partial<SearchRow>, m: string) => act(async () => { await api(`/api/data/searches?id=${row.id}`, "PATCH", p); onChange(p); refresh("/api/data/searches"); refresh("/api/stats"); }, m);
  const text = () => [`${tool(row.tool)?.name}: ${row.query}`, `Consulta em ${when(row.created_at)}`, r.summary, ...r.sections.flatMap((s) => ["", s.title, ...s.findings.map((f) => `${f.label}: ${f.value} (${f.source})`)])].join("\n");
  return <article>
    <div className="panel px-4 py-3.5 mb-4"><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0"><h2 className="text-lg break-words">{row.title || row.query}</h2><p className="text-mid mt-0.5">{r.summary}</p><p className="text-dim text-[12.5px] mt-1.5 flex flex-wrap gap-x-4 gap-y-1"><State s={row.status} /><span>{when(row.created_at)}</span><span>{num(row.finding_count)} informações</span><span>{(row.duration_ms / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} s</span></p></div>
      <div className="flex flex-wrap gap-1.5 items-start">
        <button className={`btn ${row.saved ? "on" : ""}`} aria-pressed={row.saved} onClick={() => patch({ saved: !row.saved }, row.saved ? "Removido dos salvos" : "Resultado salvo")}><Bookmark size={14} fill={row.saved ? "currentColor" : "none"} />{row.saved ? "Salvo" : "Salvar"}</button>
        <button className={`btn icon tip ${row.favorite ? "on" : ""}`} aria-pressed={row.favorite} aria-label="Favorito" onClick={() => patch({ favorite: !row.favorite }, row.favorite ? "Removido dos favoritos" : "Adicionado aos favoritos")}><Star size={14} fill={row.favorite ? "currentColor" : "none"} /></button>
        <button className="btn icon tip" aria-label="Copiar tudo" onClick={() => act(() => copy(text()), "Resultado copiado")}><Copy size={14} /></button>
        <button className="btn icon tip" aria-label="Adicionar à investigação" onClick={() => setDlg("inv")}><FolderPlus size={14} /></button>
        <button className="btn icon tip" aria-label="Analisar com IA" onClick={() => setDlg("ai")}><Sparkles size={14} /></button>
        <button className="btn icon tip" aria-label="Gerar relatório" onClick={() => setDlg("pdf")}><FileText size={14} /></button>
        <a className="btn icon tip" aria-label="Baixar planilha (CSV)" href={`/api/export?ids=${row.id}`} download><Download size={14} /></a>
        {onAgain && <button className="btn icon tip" aria-label="Consultar de novo, sem cache" onClick={onAgain}><RotateCw size={14} /></button>}
      </div></div></div>
    {r.divergences.length > 0 && <div className="panel border-warn/40 mb-4"><h3 className="px-4 py-3 text-[15px] flex items-center gap-2 text-warn"><TriangleAlert size={15} />As fontes divergem</h3>{r.divergences.map((d, i) => <div key={i} className="grid md:grid-cols-[180px_1fr] gap-x-4 px-4 py-2 border-t"><span className="text-mid">{d.label}</span><ul>{d.values.map((v, j) => <li key={j} className="break-words">{v.value} <span className="text-dim">({v.source})</span></li>)}</ul></div>)}</div>}
    <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start">
      <div className="panel">{r.sections.length ? r.sections.map((s) => <Rows key={s.id} sec={s} pin={setPin} />) : <div className="px-4 py-8"><p className="font-medium">Nenhuma informação obtida</p><p className="text-mid mt-1">Veja na lista de fontes o motivo de cada uma e tente de novo.</p></div>}</div>
      <aside className="space-y-4 min-w-0"><div className="panel"><h3 className="px-4 py-3 text-[15px]">Fontes</h3>{r.sources.length ? <Sources list={r.sources} /> : <p className="px-4 pb-3 text-mid">Cálculo feito aqui, sem consultar terceiros.</p>}</div>
        {r.links.length > 0 && <div className="panel"><h3 className="px-4 py-3 text-[15px]">Conferir por conta própria</h3><ul>{r.links.map((l) => <li key={l.url} className="border-t"><a href={l.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-raise">{l.label}<ExternalLink size={13} className="text-dim shrink-0" /></a></li>)}</ul></div>}
        {(r.entities.length > 0 || r.root) && <Entities row={row} list={r.entities} />}
        {r.limitations.length > 0 && <div className="panel px-4 py-3"><h3 className="text-[15px] mb-1.5">Limitações</h3><ul className="space-y-1.5 text-mid text-[13px]">{r.limitations.map((x) => <li key={x}>{x}</li>)}</ul></div>}
        <button className="btn w-full" onClick={() => setDlg("org")}>Pasta, etiquetas e anotação<ChevronDown size={14} /></button>
        <button className="btn btn-ghost btn-bad w-full" disabled={!!busy} onClick={async () => { if (await confirm({ title: "Excluir esta consulta?", body: "O resultado e a anotação serão apagados. Evidências já guardadas continuam na investigação.", action: "Excluir consulta", danger: true })) act(async () => { await api(`/api/data/searches?id=${row.id}`, "DELETE"); refresh("/api/data/searches"); refresh("/api/stats"); router.push("/history"); }, "Consulta excluída"); }}>Excluir consulta</button></aside></div>
    {dlg === "inv" && <Modal title="Adicionar à investigação" close={() => setDlg(null)}><InvestigationPick value={inv} set={setInv} /><button className="btn btn-main w-full" disabled={!!busy} onClick={async () => { if (await patch({ investigation_id: inv || null }, inv ? "Consulta adicionada" : "Consulta retirada da investigação")) setDlg(null); }}>{inv ? "Adicionar consulta" : "Deixar sem investigação"}</button></Modal>}
    {pin && <Modal title="Guardar como evidência" close={() => setPin(null)}><p className="panel bg-bg px-3 py-2 mb-4 break-words"><span className="text-mid">{pin.label}:</span> {pin.value}</p><InvestigationPick required value={inv} set={setInv} /><button className="btn btn-main w-full" disabled={!inv || !!busy} onClick={async () => { if (await act(async () => { await api("/api/data/evidence", "POST", { investigation_id: inv, search_id: row.id, label: pin.label.slice(0, 200), value: pin.value.slice(0, 4000), source: pin.source, source_url: pin.sourceUrl ?? null, confidence: pin.confidence, status: pin.status, captured_at: pin.at }); refresh("/api/data/evidence"); }, "Evidência guardada")) setPin(null); }}>Guardar evidência</button></Modal>}
    {dlg === "ai" && <Modal title="Analisar com IA" wide close={() => setDlg(null)}><Ai search={row.id} /></Modal>}
    {dlg === "pdf" && <Modal title="Gerar relatório" close={() => setDlg(null)}><ReportForm search={row} done={() => setDlg(null)} /></Modal>}
    {dlg === "org" && <Modal title="Organizar" close={() => setDlg(null)}><Organize row={row} save={async (p) => { if (await patch(p, "Alterações salvas")) setDlg(null); }} /></Modal>}
  </article>;
}
export function Organize({ row, save }: { row: Pick<SearchRow, "folder_id" | "tags" | "note">; save: (p: any) => void }) {
  const f = useApi("/api/data/folders?size=200"), [folder, setF] = useState(row.folder_id ?? ""), [tags, setT] = useState(row.tags.join(", ")), [note, setN] = useState(row.note), [name, setName] = useState(""), { act } = useAct();
  return <form onSubmit={(e) => { e.preventDefault(); save({ folder_id: folder || null, tags: [...new Set(tags.split(",").map((x) => x.trim()).filter(Boolean))].slice(0, 20), note }); }}><Label t="Pasta"><select className="field" value={folder} onChange={(e) => setF(e.target.value)}><option value="">Sem pasta</option>{f.data?.rows.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label><div className="flex gap-2 mb-4"><input aria-label="Nome da nova pasta" className="field" placeholder="Nova pasta" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} /><button type="button" className="btn" disabled={!name.trim()} onClick={() => act(async () => { const r = await api("/api/data/folders", "POST", { name }); await f.mutate(); setF(r.id); setName(""); }, "Pasta criada")}>Criar</button></div><Label t="Etiquetas" hint="Separe com vírgula"><input className="field" value={tags} onChange={(e) => setT(e.target.value)} /></Label><Label t="Anotação privada"><textarea className="field" rows={5} maxLength={8000} value={note} onChange={(e) => setN(e.target.value)} /></Label><button className="btn btn-main w-full">Salvar alterações</button></form>;
}
