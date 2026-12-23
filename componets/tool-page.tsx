"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ModuleMeta, ToolMeta } from "@/lib/registry";
import { normalize } from "@/lib/detect";
import type { SearchRow } from "@/lib/types";
import { ago, api, Empty, Fail, Head, refresh, Spin, State, useApi } from "./ui";
import { ResultView } from "./result";
export function ToolPage({ mod, tools, tool, q0 }: { mod: ModuleMeta; tools: ToolMeta[]; tool: ToolMeta; q0: string }) {
  const [q, set] = useState(q0), [ok, setOk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [row, setRow] = useState<SearchRow | null>(null), [sec, setSec] = useState(0), fired = useRef(false), router = useRouter(), seq = useRef(0);
  const last = useApi(`/api/data/searches?size=6&tool=${tool.id}`);
  const run = async (force = false, input = q) => {
    try { normalize(tool.id, input); } catch (e) { setErr((e as Error).message); return; }
    const me = ++seq.current; setBusy(true); setErr(null); setRow(null);
    try { const r = await api("/api/run", "POST", { tool: tool.id, input, consent: ok || undefined, force }); if (me !== seq.current) return; setRow(r); refresh("/api/data/searches"); refresh("/api/stats"); }
    catch (e) { if (me === seq.current) setErr((e as Error).message); } finally { if (me === seq.current) setBusy(false); }
  };
  useEffect(() => { if (q0 && !fired.current && !tool.consent) { fired.current = true; run(false, q0); router.replace(`/${mod.id}/${tool.id}`, { scroll: false }); } }, []);
  useEffect(() => { if (!busy) return; setSec(0); const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, [busy]);
  return <><Head title={mod.name} sub={mod.description} />
    {tools.length > 1 && <nav aria-label="Ferramentas do módulo" className="flex gap-5 border-b mb-5 overflow-x-auto">{tools.map((t) => <Link key={t.id} href={`/${mod.id}/${t.id}${row && t.accepts.includes(row.query_type as any) ? `?q=${encodeURIComponent(row.query)}` : ""}`} aria-current={t.id === tool.id ? "page" : undefined} className="tab flex items-center">{t.name}</Link>)}</nav>}
    <form className="mb-5" onSubmit={(e) => { e.preventDefault(); run(); }}><label htmlFor="q" className="block mb-1.5 text-mid">{tool.description}</label><div className="flex flex-col sm:flex-row gap-2 max-w-3xl"><input id="q" className="field !min-h-[42px] text-[15px]" value={q} onChange={(e) => { set(e.target.value); setErr(null); }} placeholder={tool.placeholder} autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={!!err} aria-describedby={err ? "err" : undefined} maxLength={300} /><button className="btn btn-main !min-h-[42px] px-6" disabled={busy || !q.trim() || (!!tool.consent && !ok)}>{busy && <Spin />}Consultar</button></div>
      {tool.consent && <label className="flex gap-2.5 mt-3 cursor-pointer"><input type="checkbox" className="size-4 mt-0.5 accent-lime" checked={ok} onChange={(e) => setOk(e.target.checked)} />{tool.consent}</label>}{mod.notice && <p className="text-dim text-[12.5px] mt-2 max-w-3xl">{mod.notice}</p>}</form>
    <div aria-live="polite">{err && <div id="err"><Fail e={new Error(err)} /></div>}{busy && <div className="panel p-4"><p className="text-mid mb-4 flex items-center gap-2"><Spin />Consultando as fontes{sec > 3 ? `, ${sec} s` : ""}{sec > 12 ? ". Alguma está demorando para responder." : ""}</p><div className="space-y-2.5">{[60, 85, 72, 90, 55].map((w, i) => <div key={i} className="grid grid-cols-[120px_1fr] gap-4"><div className="skel h-4" /><div className="skel h-4" style={{ width: `${w}%` }} /></div>)}</div></div>}</div>
    {row && <ResultView row={row} onChange={(p) => setRow({ ...row, ...p })} onAgain={tool.id === "document" && row.query_type === "cpf" ? undefined : () => run(true, row.query)} />}
    {!row && !busy && (last.data?.rows.length ? <section><h2 className="text-[15px] mb-2">Últimas consultas</h2><ul className="panel divide-y">{last.data.rows.map((x: any) => <li key={x.id}><Link href={`/result/${x.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,260px)_minmax(0,1fr)_110px_80px] gap-x-4 px-4 py-2.5 hover:bg-raise"><span className="font-medium truncate">{x.title || x.query}</span><span className="hidden md:block text-mid truncate">{x.summary}</span><span className="hidden md:block"><State s={x.status} /></span><span className="text-dim text-right">{ago(x.created_at)}</span></Link></li>)}</ul></section> : last.data && <Empty title="Nenhuma consulta nesta ferramenta">Digite no campo acima e toque em Consultar. O resultado fica guardado no histórico.</Empty>)}</>;
}
