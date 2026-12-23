import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
/** Renova a sessão e barra visitantes sem login. A permissão é conferida de novo em cada rota. */
export async function proxy(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID()), dev = process.env.NODE_ENV === "development";
  const csp = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
  const headers = new Headers(req.headers); headers.set("x-nonce", nonce); headers.set("content-security-policy", csp);
  let res = NextResponse.next({ request: { headers } });
  const path = req.nextUrl.pathname, open = path === "/login" || path.startsWith("/api/");
  const { SUPABASE_URL: u, SUPABASE_ANON_KEY: k } = process.env;
  let user = null;
  if (u && k) {
    const opt = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" && !process.env.ALLOW_HTTP, path: "/" };
    const sb = createServerClient(u, k, { cookieOptions: opt, cookies: { getAll: () => req.cookies.getAll(), setAll: (l) => { l.forEach((c) => req.cookies.set(c.name, c.value)); headers.set("cookie", req.cookies.toString()); res = NextResponse.next({ request: { headers } }); l.forEach((c) => res.cookies.set(c.name, c.value, { ...c.options, ...opt })); } } });
    user = (await sb.auth.getUser()).data.user;
  }
  if (!user && !open) { const to = new URL("/login", req.url); if (path !== "/") to.searchParams.set("next", path); return NextResponse.redirect(to); }
  if (!path.startsWith("/api/")) res.headers.set("content-security-policy", csp);
  return res;
}
export const config = { matcher: ["/((?!_next/static|_next/image|favicon|icon|manifest|pdf\\.worker|api/cron).*)"] };
