"use client";
import Link from "next/link";
import { useState } from "react";
import { AI_MODES } from "@/lib/ai-modes";
import { api, copy, Label, refresh, Spin, useAct } from "./ui";
export function Prose({ text }: { text: string }) { return <div className="space-y-2 max-w-[72ch]">{text.split(/\n+/).filter((x) => x.trim()).map((l, i) => { const b = l.replace(/\*\*/g, ""); return /^#+ /.test(b) ? <h3 key={i} className="text-[15px] pt-2">{b.replace(/^#+ /, "")}</h3> : /^\s*[-•] /.test(b) ? <p key={i} className="pl-4 relative before:content-['•'] before:absolute before:left-0 before:text-dim">{b.replace(/^\s*[-•] /, "")}</p> : <p key={i}>{b}</p>; })}</div>; }
export function Ai({ investigation, search }: { investigation?: string; search?: string }) {
  const [mode, set] = useState("resumo"), [q, setQ] = useState(""), [r, setR] = useState<any>(null), { act, busy } = useAct();
  return <div><p className="text-mid mb-4">O conteúdo coletado será enviado à Claude API para análise. A IA só pode usar esses dados e precisa citar de onde tirou cada afirmação.</p>
    <Label t="Tipo de análise"><select className="field" value={mode} onChange={(e) => set(e.target.value)}>{AI_MODES.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></Label><Label t="Pedido específico (opcional)"><input className="field" value={q} maxLength={1000} onChange={(e) => setQ(e.target.value)} placeholder="Ex.: foque nas datas de registro" /></Label>
    <button className="btn btn-main" disabled={!!busy} onClick={() => act(async () => setR(await api("/api/ai", "POST", { mode, question: q || undefined, investigation_id: investigation ?? null, search_id: search ?? null })))}>{busy && <Spin />}{busy ? "Analisando…" : "Analisar"}</button>
    <p className="text-dim text-[12.5px] mt-2">Exige chave da Claude API, em <Link href="/settings#claude" className="text-lime hover:underline">Settings</Link>.</p>
    {r && <div className="mt-5 border-t pt-4">{(r.uncited || r.invalid.length > 0) && <p className="text-warn mb-3">Atenção: {r.uncited ? "a resposta não citou nenhum dado coletado" : "há citações que não existem nos dados"}. Confira antes de usar.</p>}{r.truncated && <p className="text-warn mb-3">A resposta foi cortada pelo tamanho.</p>}<Prose text={r.text} />
      {r.facts.length > 0 && <details className="mt-4"><summary className="text-mid">Dados citados ({r.facts.length})</summary><ol className="mt-2 space-y-1.5 text-[13px]">{r.facts.map((f: any) => <li key={f.n} className="break-words"><span className="text-lime">[{f.n}]</span> {f.text} <span className="text-dim">Fonte: {f.source}</span></li>)}</ol></details>}
      <div className="flex flex-wrap gap-2 mt-4"><button className="btn" onClick={() => act(() => copy(r.text), "Análise copiada")}>Copiar</button>{investigation && <button className="btn" onClick={() => act(async () => { await api("/api/data/notes", "POST", { investigation_id: investigation, body: ("Análise por IA, conferir antes de usar\n\n" + r.text).slice(0, 20000) }); refresh("/api/data/notes"); }, "Análise salva nas notas")}>Salvar nas notas</button>}</div></div>}</div>;
}
