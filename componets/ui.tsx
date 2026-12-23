"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import useSWR, { mutate } from "swr";
import { Check, Loader2, X } from "lucide-react";
import type { Confidence, EntityType, Verification } from "@/lib/types";

export async function api<T = any>(url: string, method = "GET", data?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method, headers: data === undefined ? {} : { "content-type": "application/json" }, body: data === undefined ? undefined : JSON.stringify(data) }); }
  catch { throw new Error("Sem conexão com o servidor. Confira sua internet."); }
  const j = await r.json().catch(() => null);
  if (r.status === 401 && !location.pathname.startsWith("/login")) location.assign("/login?next=" + encodeURIComponent(location.pathname));
  if (!r.ok) throw new Error(j?.error ?? (r.status === 504 ? "A consulta passou do tempo máximo. Tente de novo." : `O servidor respondeu com erro ${r.status}.`));
  return j as T;
}
export const useApi = <T = any,>(url: string | null) => useSWR<T>(url, api, { revalidateOnFocus: false, keepPreviousData: true });
export const refresh = (prefix: string) => mutate((k) => typeof k === "string" && k.startsWith(prefix));

type Ask = { title: string; body?: ReactNode; action: string; danger?: boolean };
const Ui = createContext<{ toast: (m: string, bad?: boolean) => void; confirm: (a: Ask) => Promise<boolean> }>(null as any);
export const useUi = () => useContext(Ui);
export function UiProvider({ children }: { children: ReactNode }) {
  const [list, set] = useState<{ id: number; m: string; bad?: boolean }[]>([]), [ask, setAsk] = useState<(Ask & { done: (b: boolean) => void }) | null>(null);
  const toast = useCallback((m: string, bad?: boolean) => { const id = Date.now() + Math.random(); set((l) => [...l.slice(-2), { id, m, bad }]); setTimeout(() => set((l) => l.filter((x) => x.id !== id)), bad ? 7000 : 3500); }, []);
  const confirm = useCallback((a: Ask) => new Promise<boolean>((done) => setAsk({ ...a, done })), []);
  const end = (b: boolean) => { ask?.done(b); setAsk(null); };
  return <Ui.Provider value={{ toast, confirm }}>{children}
    {ask && <Modal title={ask.title} close={() => end(false)}>{ask.body && <div className="text-mid mb-5">{ask.body}</div>}<div className="flex justify-end gap-2"><button className="btn" onClick={() => end(false)}>Cancelar</button><button autoFocus className={`btn ${ask.danger ? "btn-bad" : "btn-main"}`} onClick={() => end(true)}>{ask.action}</button></div></Modal>}
    <div role="status" aria-live="polite" className="fixed z-[80] bottom-20 md:bottom-5 inset-x-4 md:left-auto md:right-5 md:w-80 flex flex-col gap-2 pointer-events-none">{list.map((x) => <div key={x.id} className={`panel bg-raise border-edge px-3 py-2.5 flex gap-2.5 items-start ${x.bad ? "text-bad" : ""}`}>{x.bad ? <X size={16} className="mt-0.5 shrink-0" /> : <Check size={16} className="mt-0.5 shrink-0 text-lime" />}<span>{x.m}</span></div>)}</div>
  </Ui.Provider>;
}
/** Executa uma ação com estado de espera e mensagem de erro. */
export function useAct() {
  const { toast } = useUi(), [busy, set] = useState<string | null>(null);
  const act = async (fn: () => Promise<any>, ok?: string, id = "x") => { set(id); try { const r = await fn(); if (ok) toast(ok); return r ?? true; } catch (e) { toast((e as Error).message, true); return null; } finally { set(null); } };
  return { busy, act };
}
export function Modal({ title, close, children, side, wide }: { title: string; close: () => void; children: ReactNode; side?: boolean; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }} onMouseDown={(e) => e.target === ref.current && close()} className={`bg-panel border border-edge p-0 ${side ? "ml-auto mr-0 my-0 h-dvh max-h-none w-full max-w-lg" : `rounded-md w-[calc(100%-2rem)] max-h-[85dvh] ${wide ? "max-w-2xl" : "max-w-md"}`}`}>
    <div className="p-4 md:p-5"><div className="flex items-start justify-between gap-4 mb-4"><h2 className="text-lg">{title}</h2><button className="btn btn-ghost icon -mr-2 -mt-1.5" aria-label="Fechar" onClick={close}><X size={18} /></button></div>{children}</div></dialog>;
}
export const Spin = () => <Loader2 size={15} className="animate-spin" aria-hidden />;
export const Label = ({ t, children, hint }: { t: string; children: ReactNode; hint?: string }) => <label className="block mb-3.5"><span className="block mb-1 text-mid">{t}</span>{children}{hint && <span className="block mt-1 text-dim text-[12.5px]">{hint}</span>}</label>;
export function Head({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) { return <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 mb-5"><div className="min-w-0"><h1 className="text-[22px] break-words">{title}</h1>{sub && <p className="text-mid mt-1 max-w-[70ch]">{sub}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</header>; }
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => <div className="border border-dashed border-edge rounded-md px-5 py-8"><p className="font-medium">{title}</p>{children && <div className="text-mid mt-1 max-w-[62ch]">{children}</div>}</div>;
export const Skeleton = ({ n = 6 }) => <div aria-label="Carregando" className="space-y-2">{Array.from({ length: n }, (_, i) => <div key={i} className="skel h-9" style={{ width: `${100 - (i % 3) * 9}%` }} />)}</div>;
export const Fail = ({ e, retry }: { e: Error; retry?: () => void }) => <div className="panel border-bad/40 px-4 py-3 text-bad flex flex-wrap items-center justify-between gap-3"><span>{e.message}</span>{retry && <button className="btn" onClick={retry}>Tentar de novo</button>}</div>;
export function Load<T>({ s, n, children }: { s: { data?: T; error?: Error; mutate: () => void }; n?: number; children: (d: T) => ReactNode }) { return s.data !== undefined ? <>{children(s.data)}</> : s.error ? <Fail e={s.error} retry={() => s.mutate()} /> : <Skeleton n={n} />; }

export const when = (x: string) => new Date(x).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
export function ago(x: string) { const m = (Date.now() - Date.parse(x)) / 6e4; return m < 1 ? "agora" : m < 60 ? `há ${Math.floor(m)} min` : m < 1440 ? `há ${Math.floor(m / 60)} h` : m < 10080 ? `há ${Math.floor(m / 1440)} d` : new Date(x).toLocaleDateString("pt-BR"); }
export const num = (n: number) => n.toLocaleString("pt-BR");
export const bytes = (n: number) => n < 1024 ? `${n} bytes` : n < 1048576 ? `${(n / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB` : `${(n / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
export const CONF: Record<Confidence, string> = { alta: "alta", media: "média", baixa: "baixa" };
export const VER: Record<Verification, string> = { confirmado: "Confirmado", indicador: "Indicador", nao_verificado: "Não verificado" };
export const ENT: Record<EntityType, string> = { empresa: "Empresa", dominio: "Domínio", endereco: "Endereço comercial", telefone: "Telefone", email: "E-mail", perfil: "Perfil público", pessoa: "Pessoa", ip: "Endereço IP", arquivo: "Arquivo", site: "Site" };
/** Três traços: a força da confirmação, visível sem ler. */
export function Gauge({ c, s }: { c: Confidence; s: Verification }) { const n = { alta: 3, media: 2, baixa: 1 }[c]; return <span role="img" aria-label={`Confiança ${CONF[c]}, ${VER[s].toLowerCase()}`} title={`Confiança ${CONF[c]}. ${VER[s]}.`} className="inline-flex items-end gap-[2px] h-3 shrink-0">{[1, 2, 3].map((i) => <i key={i} className={`w-[3px] ${i <= n ? (s === "confirmado" ? "bg-lime" : s === "indicador" ? "bg-warn" : "bg-mid") : "bg-edge"}`} style={{ height: 3 + i * 3 }} />)}</span>; }
export const State = ({ s }: { s: string }) => { const m: any = { concluida: ["bg-lime", "Concluída"], parcial: ["bg-warn", "Parcial"], erro: ["bg-bad", "Sem resultado"], ativa: ["bg-lime", "Ativa"], pausada: ["bg-warn", "Pausada"], arquivada: ["bg-edge", "Arquivada"] }; const [c, t] = m[s] ?? ["bg-edge", s]; return <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><i className={`size-[7px] rounded-full ${c}`} />{t}</span>; };
export function Pager({ page, size, total, set }: { page: number; size: number; total: number; set: (p: number) => void }) { if (total <= size) return null; return <div className="flex items-center justify-between gap-3 px-3 py-2 border-t text-mid"><span>{num(page * size + 1)} a {num(Math.min(total, (page + 1) * size))} de {num(total)}</span><span className="flex gap-2"><button className="btn" disabled={!page} onClick={() => set(page - 1)}>Anterior</button><button className="btn" disabled={(page + 1) * size >= total} onClick={() => set(page + 1)}>Próxima</button></span></div>; }
export function useDebounced<T>(v: T, ms = 300) { const [d, s] = useState(v); useEffect(() => { const t = setTimeout(() => s(v), ms); return () => clearTimeout(t); }, [v, ms]); return d; }
export const copy = (t: string) => navigator.clipboard.writeText(t);
