"use client";
import { useState } from "react";
import { api, Label, Spin } from "./ui";
import { Mark } from "./shell";
export function Login({ ready, denied, next }: { ready: boolean; denied: boolean; next: string }) {
  const [busy, set] = useState(false), [err, setErr] = useState(denied ? "Esta conta não tem acesso. Falta executar a liberação no banco." : "");
  return <main className="min-h-dvh grid md:grid-cols-[1fr_440px]">
    <div className="hidden md:block relative overflow-hidden border-r bg-panel" aria-hidden><svg viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full"><g fill="none" stroke="var(--color-edge)">{[70, 150, 230, 310, 390].map((r) => <circle key={r} cx="300" cy="300" r={r} />)}<path d="M300 -100V700M-100 300H700" /></g><g style={{ transformOrigin: "300px 300px", animation: "sweep 14s linear infinite" }}><path d="M300 300L690 300" stroke="var(--color-lime)" strokeWidth="1.5" /></g><g fill="var(--color-lime)"><circle cx="300" cy="300" r="5" /><circle cx="410" cy="198" r="4" /><circle cx="173" cy="250" r="4" /><circle cx="352" cy="448" r="4" /><circle cx="105" cy="423" r="3" /></g></svg></div>
    <div className="flex flex-col justify-center px-6 md:px-12 py-12 max-w-[440px] w-full mx-auto"><div className="flex items-center gap-3 mb-8"><Mark size={30} /><span className="font-head font-semibold text-xl tracking-tight">INTELLIGENCE OS</span></div>
      {!ready ? <div><h1 className="text-lg mb-2">Falta configurar o servidor</h1><p className="text-mid">Cadastre SUPABASE_URL, SUPABASE_ANON_KEY e APP_SECRET (32 caracteres ou mais) nas variáveis de ambiente e publique de novo. O passo a passo está no arquivo LEIA-ME.</p></div> :
      <form onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget); set(true); setErr(""); try { await api("/api/auth", "POST", { email: String(f.get("email")).trim(), password: f.get("password") }); location.assign(next); } catch (x) { setErr((x as Error).message); set(false); } }}>
        <Label t="E-mail"><input className="field" name="email" type="email" autoComplete="username" required autoFocus /></Label><Label t="Senha"><input className="field" name="password" type="password" autoComplete="current-password" required /></Label>{err && <p role="alert" className="text-bad mb-3">{err}</p>}<button className="btn btn-main w-full" disabled={busy}>{busy && <Spin />}Entrar</button><p className="text-dim text-[12.5px] mt-5">Acesso privado. Não há cadastro aberto.</p></form>}</div></main>;
}
