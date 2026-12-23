"use client";
import { useMemo, useState } from "react";
import { Empty, Head, Load, Modal, useApi } from "../ui";
import { Graph } from "../graph";
import { EntityForm, RelationForm } from "./entities";
export function GraphView({ inv }: { inv: string }) {
  const e = useApi(`/api/data/entities?size=300${inv ? `&investigation_id=${inv}` : ""}`), r = useApi("/api/data/entity_relationships?size=500"), [m, set] = useState<"e" | "r" | null>(null);
  const ids = useMemo(() => new Set(e.data?.rows.map((x: any) => x.id)), [e.data]), rels = useMemo(() => (r.data?.rows ?? []).filter((x: any) => ids.has(x.source_id) && ids.has(x.target_id)), [r.data, ids]), id = inv && inv !== "null" ? inv : undefined;
  return <><div className="flex flex-wrap gap-2 mb-3"><button className="btn" onClick={() => set("e")}>Adicionar entidade</button><button className="btn" disabled={ids.size < 2} onClick={() => set("r")}>Criar relacionamento</button></div><Load s={e}>{(d) => d.rows.length ? <Graph entities={d.rows} rels={rels} /> : <Empty title="O grafo está vazio">Adicione uma entidade ou abra um resultado de consulta e use Entidades relacionadas. As ligações só entram com evidência.</Empty>}</Load>
    {m === "e" && <Modal title="Adicionar entidade" close={() => set(null)}><EntityForm inv={id} done={() => set(null)} /></Modal>}{m === "r" && <Modal title="Criar relacionamento" close={() => set(null)}><RelationForm list={e.data?.rows ?? []} done={() => set(null)} /></Modal>}</>;
}
export function GraphPage() { const [inv, set] = useState(""), l = useApi("/api/data/investigations?size=200"); return <><Head title="Relationship Graph" sub="Entidades e ligações comprovadas."><select aria-label="Investigação" className="field w-auto max-w-full" value={inv} onChange={(e) => set(e.target.value)}><option value="">Todas as entidades</option><option value="null">Sem investigação</option>{l.data?.rows.map((x: any) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Head><GraphView inv={inv} /></>; }
