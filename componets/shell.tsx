"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Activity, Bell, Building2, ChevronsLeft, ClipboardList, FileSearch, FileText, FolderSearch, Footprints, Gauge as Dial, Globe, History, IdCard, LogOut, Mail, Menu, Network, Phone, Search, Settings, Share2, UserRound, Boxes } from "lucide-react";
import { detect, TYPE_LABEL, toolsFor } from "@/lib/detect";
import { TOOLS, tool } from "@/lib/registry";
import { ago, api, ENT, Modal, refresh, UiProvider, useApi, useAct, useDebounced } from "./ui";

export const NAV: [string, string, any][][] = [
  [["/", "Overview", Dial], ["/search", "Search Intelligence", Search], ["/investigations", "Investigations", FolderSearch], ["/entities", "People & Entities", Boxes]],
  [["/phone", "Phone Intelligence", Phone], ["/email", "Email Intelligence", Mail], ["/document", "Document Intelligence", IdCard], ["/company", "Company Intelligence", Building2], ["/domain", "Domain Intelligence", Globe], ["/ip", "IP & Network Intelligence", Network], ["/social", "Social Intelligence", UserRound], ["/footprint", "Digital Footprint", Footprints], ["/files", "File Analysis", FileSearch]],
  [["/graph", "Relationship Graph", Share2], ["/monitoring", "Monitoring", Activity], ["/reports", "Reports", FileText], ["/history", "History", History], ["/settings", "Settings", Settings]],
];
export const Mark = ({ size = 22 }) => <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden><circle cx="16" cy="16" r="13" fill="none" stroke="var(--color-lime)" strokeWidth="2" /><path d="M16 16l9-9" stroke="var(--color-lime)" strokeWidth="2" strokeLinecap="round" /><circle cx="16" cy="16" r="3" fill="var(--color-lime)" /></svg>;

export function Shell({ children, email, collapsed }: { children: ReactNode; email: string; collapsed: boolean }) {
  return <UiProvider><Frame email={email} start={collapsed}>{children}</Frame></UiProvider>;
}
function Frame({ children, email, start }: { children: ReactNode; email: string; start: boolean }) {
  const path = usePathname(), [small, setSmall] = useState(start), [menu, setMenu] = useState(false), [find, setFind] = useState(false), [bell, setBell] = useState(false), stats = useApi("/api/stats"), { act } = useAct();
  const on = (h: string) => h === "/" ? path === "/" : path === h || path.startsWith(h + "/");
  useEffect(() => { setMenu(false); setFind(false); setBell(false); }, [path]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))) { e.preventDefault(); setFind(true); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  useEffect(() => { const run = () => api("/api/monitor", "POST", {}).then((r: any) => r.ran?.length && (refresh("/api/stats"), refresh("/api/data/"))).catch(() => {}); const a = setTimeout(run, 4000), b = setInterval(run, 15 * 6e4); return () => { clearTimeout(a); clearInterval(b); }; }, []);
  const toggle = () => { setSmall(!small); document.cookie = `ios-side=${small ? 0 : 1};path=/;max-age=31536000;samesite=lax`; };
  const out = () => act(async () => { await api("/api/auth", "DELETE"); location.assign("/login"); });
  const items = (s: boolean) => NAV.map((g, i) => <ul key={i} className={i ? "border-t mt-2 pt-2" : ""}>{g.map(([h, n, I]) => <li key={h}><Link href={h} prefetch={false} aria-current={on(h) ? "page" : undefined} title={s ? n : undefined} className={`flex items-center gap-2.5 rounded-sm h-10 md:h-[31px] px-2.5 text-[13.5px] ${on(h) ? "bg-raise text-ink" : "text-mid hover:text-ink hover:bg-panel"}`}><I size={16} strokeWidth={1.6} className={`shrink-0 ${on(h) ? "text-lime" : ""}`} />{!s && <span className="truncate">{n}</span>}</Link></li>)}</ul>);
  return <div className="md:flex min-h-dvh">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:p-3 focus:bg-raise">Ir para o conteúdo</a>
    <aside className={`hidden md:flex flex-col sticky top-0 h-dvh border-r shrink-0 transition-[width] duration-150 ${small ? "w-[54px]" : "w-[232px]"}`}>
      <Link href="/" className="flex items-center gap-2.5 h-[52px] px-4 font-head font-semibold tracking-tight whitespace-nowrap overflow-hidden"><span className="shrink-0"><Mark /></span>{!small && "INTELLIGENCE OS"}</Link>
      <nav aria-label="Principal" className="flex-1 overflow-y-auto overflow-x-hidden px-2 pb-3">{items(small)}</nav>
      <div className={`border-t p-2 flex ${small ? "flex-col" : ""} items-center gap-1`}>{!small && <span className="flex-1 truncate text-dim text-[12.5px] px-1.5" title={email}>{email}</span>}<button className="btn btn-ghost icon" aria-label="Sair" title="Sair" onClick={out}><LogOut size={15} /></button><button className="btn btn-ghost icon" aria-label={small ? "Expandir menu" : "Recolher menu"} title={small ? "Expandir menu" : "Recolher menu"} onClick={toggle}><ChevronsLeft size={16} className={small ? "rotate-180" : ""} /></button></div>
    </aside>
    <div className="flex-1 min-w-0">
      <div className="sticky top-0 z-30 bg-bg border-b h-[52px] flex items-center gap-2 px-3 md:px-6">
        <Link href="/" className="md:hidden p-1.5" aria-label="Overview"><Mark /></Link>
        <button onClick={() => setFind(true)} className="flex-1 md:flex-none md:w-[440px] min-w-0 h-9 flex items-center gap-2.5 px-3 border border-edge rounded-sm bg-panel text-dim hover:text-mid text-left"><Search size={15} className="shrink-0" /><span className="flex-1 truncate">Buscar ferramentas, consultas e entidades</span><kbd className="hidden md:block text-[12px] font-sans border border-edge rounded-sm px-1.5">/</kbd></button>
        <span className="hidden md:block flex-1" />
        <button className="btn btn-ghost icon relative" aria-label={`Notificações, ${stats.data?.unread ?? 0} não lidas`} onClick={() => setBell(true)}><Bell size={17} strokeWidth={1.6} />{stats.data?.unread > 0 && <i className="absolute top-1.5 right-1.5 size-2 rounded-full bg-lime" />}</button>
      </div>
      <main id="main" className="px-3.5 md:px-6 pt-5 pb-28 md:pb-12 max-w-[1320px]">{children}</main>
    </div>
    <nav aria-label="Atalhos" className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-panel border-t grid grid-cols-5 pb-[env(safe-area-inset-bottom)]">{([["/", "Overview", Dial], ["/search", "Pesquisar", Search], ["/investigations", "Investigar", ClipboardList], ["/history", "Histórico", History]] as const).map(([h, n, I]) => <Link key={h} href={h} aria-current={on(h) ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-2 text-[11.5px] ${on(h) ? "text-lime" : "text-mid"}`}><I size={19} strokeWidth={1.6} />{n}</Link>)}<button onClick={() => setMenu(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11.5px] text-mid"><Menu size={19} strokeWidth={1.6} />Menu</button></nav>
    {menu && <Modal title="Menu" side close={() => setMenu(false)}><nav aria-label="Todas as seções">{items(false)}</nav><button className="btn w-full mt-4" onClick={out}><LogOut size={15} />Sair</button></Modal>}
    {find && <Finder close={() => setFind(false)} />}
    {bell && <Notices close={() => setBell(false)} />}
  </div>;
}
function Finder({ close }: { close: () => void }) {
  const [q, set] = useState(""), d = useDebounced(q, 250), r = useApi(d.trim().length > 1 ? `/api/search?q=${encodeURIComponent(d)}` : null), router = useRouter(), [i, setI] = useState(0), box = useRef<HTMLDivElement>(null);
  const types = detect(q), low = q.trim().toLowerCase(), sug = types.length ? toolsFor(types) : [];
  const named = low ? TOOLS.filter((t) => (t.name + " " + t.description).toLowerCase().includes(low)) : TOOLS.slice(0, 8), pages = low ? NAV.flat().filter(([, n]) => n.toLowerCase().includes(low)) : [];
  const res = low.length > 1 ? r.data : null;
  const groups: [string, { k: string; t: string; s?: string; href: string }[]][] = [
    [types.length ? `Consultar ${types.map((t) => TYPE_LABEL[t]).join(" ou ")}` : "", sug.map((t) => ({ k: "s" + t.id, t: t.name, s: q.trim(), href: `/${t.module}/${t.id}?q=${encodeURIComponent(q.trim())}` }))],
    [low ? "Ferramentas" : "Ferramentas disponíveis", named.map((t) => ({ k: "t" + t.id, t: t.name, s: t.description, href: `/${t.module}/${t.id}` }))], ["Seções", pages.map(([h, n]) => ({ k: h, t: n, href: h }))],
    ["Consultas anteriores e salvas", (res?.searches ?? []).map((x: any) => ({ k: x.id, t: x.title || x.query, s: `${tool(x.tool)?.name}, ${ago(x.created_at)}${x.saved ? ", salva" : ""}`, href: `/result/${x.id}` }))],
    ["Dentro dos resultados", (res?.findings ?? []).map((x: any, n: number) => ({ k: "f" + n, t: x.value.slice(0, 90), s: x.label, href: `/result/${x.search_id}` }))],
    ["Entidades", (res?.entities ?? []).map((x: any) => ({ k: x.id, t: x.name, s: ENT[x.type as keyof typeof ENT], href: `/entities/${x.id}` }))], ["Investigações", (res?.investigations ?? []).map((x: any) => ({ k: x.id, t: x.name, href: `/investigations/${x.id}` }))],
  ];
  const flat = groups.flatMap((g) => g[1]); useEffect(() => setI(0), [q]);
  useEffect(() => { box.current?.querySelector('[data-on="true"]')?.scrollIntoView({ block: "nearest" }); }, [i]);
  let n = -1;
  return <Modal title="Buscar" wide close={close}><input autoFocus aria-label="Buscar" className="field" value={q} onChange={(e) => set(e.target.value)} placeholder="Domínio, CNPJ, telefone, nome de ferramenta…" onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((i + 1) % Math.max(1, flat.length)); } if (e.key === "ArrowUp") { e.preventDefault(); setI((i - 1 + flat.length) % Math.max(1, flat.length)); } if (e.key === "Enter" && flat[i]) { router.push(flat[i].href); close(); } }} />
    <div ref={box} className="mt-3 max-h-[52dvh] overflow-y-auto -mx-2">{groups.filter((g) => g[1].length).map(([t, l]) => <div key={t} className="mb-2"><p className="px-2 py-1 text-dim text-[12.5px]">{t}</p>{l.map((x) => { n++; const me = n; return <Link key={x.k} href={x.href} data-on={me === i} onMouseMove={() => setI(me)} onClick={close} className={`block px-2 py-1.5 rounded-sm ${me === i ? "bg-raise" : ""}`}><span className="block truncate">{x.t}</span>{x.s && <span className="block truncate text-dim text-[12.5px]">{x.s}</span>}</Link>; })}</div>)}{!flat.length && <p className="px-2 py-3 text-mid">{r.isLoading ? "Buscando…" : "Nada encontrado. Confira a escrita ou faça uma consulta nova."}</p>}</div></Modal>;
}
function Notices({ close }: { close: () => void }) {
  const s = useApi("/api/data/notifications?size=50"), { act } = useAct(), done = () => { refresh("/api/data/notifications"); refresh("/api/stats"); }, un = s.data?.rows.filter((x: any) => !x.read) ?? [];
  return <Modal title="Notificações" side close={close}>{un.length > 0 && <button className="btn mb-3" onClick={() => act(async () => { await api(`/api/data/notifications?id=${un.map((x: any) => x.id).join(",")}`, "PATCH", { read: true }); done(); })}>Marcar todas como lidas</button>}
    {s.data?.rows.length ? <ul className="divide-y">{s.data.rows.map((x: any) => <li key={x.id} className="py-3 flex gap-3"><i className={`mt-1.5 size-2 shrink-0 rounded-full ${x.read ? "bg-edge" : "bg-lime"}`} /><div className="min-w-0 flex-1"><Link href={x.href ?? "/"} onClick={close} className="font-medium hover:underline break-words">{x.title}</Link><p className="text-mid break-words">{x.body}</p><p className="text-dim text-[12.5px] mt-1">{ago(x.created_at)}</p></div><button className="btn btn-ghost self-start" onClick={() => act(async () => { await api(`/api/data/notifications?id=${x.id}`, "DELETE"); done(); })}>Excluir</button></li>)}</ul> : s.data ? <p className="text-mid">Nenhuma notificação. Mudanças encontradas pelo monitoramento aparecem aqui.</p> : <p className="text-mid">Carregando…</p>}</Modal>;
}
