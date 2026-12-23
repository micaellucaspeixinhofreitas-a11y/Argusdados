-- INTELLIGENCE OS: estrutura do banco. Pode ser executado mais de uma vez.
-- Todas as tabelas começam com intel_, então convive com outros aplicativos no mesmo projeto Supabase.
begin;

create table if not exists public.intel_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.intel_access enable row level security;
drop policy if exists intel_access_self on public.intel_access;
create policy intel_access_self on public.intel_access for select to authenticated using (user_id = (select auth.uid()));

-- Verdadeiro apenas para contas liberadas neste aplicativo.
create or replace function public.intel_ok() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.intel_access a where a.user_id = auth.uid()) $$;

-- Executada só pelo dono do banco, no SQL Editor: select intel_liberar_acesso('email');
create or replace function public.intel_liberar_acesso(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  select id into v from auth.users where lower(email) = lower(trim(p_email));
  if v is null then return 'ERRO: não existe usuário com este e-mail em Authentication > Users.'; end if;
  insert into public.intel_access(user_id) values (v) on conflict do nothing;
  insert into public.intel_profiles(user_id) values (v) on conflict do nothing;
  return 'OK: acesso liberado para ' || p_email;
end $$;

create table if not exists public.intel_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 120),
  retention_days int not null default 0 check (retention_days between 0 and 3650),
  ai_model text not null default 'claude-sonnet-5-6' check (length(ai_model) <= 80),
  updated_at timestamptz not null default now()
);

create table if not exists public.intel_investigations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 160),
  description text not null default '' check (length(description) <= 4000),
  category text not null default 'geral' check (length(category) <= 60),
  status text not null default 'ativa' check (status in ('ativa','pausada','concluida','arquivada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create table if not exists public.intel_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id), unique (user_id, name)
);

create table if not exists public.intel_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid, folder_id uuid,
  module text not null, tool text not null,
  query text not null check (length(query) <= 500),
  query_type text not null default '',
  status text not null check (status in ('concluida','parcial','erro')),
  title text not null default '', summary text not null default '',
  result jsonb not null default '{}',
  finding_count int not null default 0, duration_ms int not null default 0,
  favorite boolean not null default false, saved boolean not null default false,
  tags text[] not null default '{}', note text not null default '' check (length(note) <= 8000),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete set null (investigation_id),
  foreign key (folder_id, user_id) references public.intel_folders(id, user_id) on delete set null (folder_id)
);
create index if not exists intel_searches_recent on public.intel_searches(user_id, created_at desc);
create index if not exists intel_searches_inv on public.intel_searches(investigation_id);

create table if not exists public.intel_search_results (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  search_id uuid not null,
  section text not null, label text not null, value text not null,
  source text not null, source_url text, confidence text not null, status text not null,
  fetched_at timestamptz not null,
  foreign key (search_id, user_id) references public.intel_searches(id, user_id) on delete cascade
);
create index if not exists intel_search_results_s on public.intel_search_results(search_id);

-- Cada fonte acionada em cada consulta, com sucesso ou falha.
create table if not exists public.intel_sources (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  search_id uuid not null,
  connector text not null, name text not null, url text,
  ok boolean not null, message text, ms int not null default 0, cached boolean not null default false,
  fetched_at timestamptz not null default now(),
  foreign key (search_id, user_id) references public.intel_searches(id, user_id) on delete cascade
);
create index if not exists intel_sources_s on public.intel_sources(search_id);

create table if not exists public.intel_entities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid,
  type text not null check (type in ('empresa','dominio','endereco','telefone','email','perfil','pessoa','ip','arquivo','site')),
  name text not null check (length(name) between 1 and 300),
  key text not null check (length(key) between 1 and 300),
  source text not null check (length(source) between 1 and 200), source_url text check (length(source_url) <= 1000),
  search_id uuid,
  info jsonb not null default '{}', note text not null default '' check (length(note) <= 8000),
  discovered_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique nulls not distinct (user_id, investigation_id, type, key),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete cascade,
  foreign key (search_id, user_id) references public.intel_searches(id, user_id) on delete set null (search_id)
);

-- Sem evidência e fonte não há relacionamento: as duas colunas são obrigatórias.
create table if not exists public.intel_entity_relationships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source_id uuid not null, target_id uuid not null,
  type text not null check (length(type) between 1 and 120),
  evidence text not null check (length(trim(evidence)) between 3 and 2000),
  source text not null check (length(trim(source)) between 1 and 200), source_url text check (length(source_url) <= 1000),
  confidence text not null check (confidence in ('alta','media','baixa')),
  created_at timestamptz not null default now(),
  check (source_id <> target_id),
  unique (user_id, source_id, target_id, type),
  foreign key (source_id, user_id) references public.intel_entities(id, user_id) on delete cascade,
  foreign key (target_id, user_id) references public.intel_entities(id, user_id) on delete cascade
);
create index if not exists intel_rel_target on public.intel_entity_relationships(target_id);

create table if not exists public.intel_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid not null, search_id uuid,
  label text not null check (length(label) <= 200), value text not null check (length(value) <= 4000),
  source text not null check (length(source) between 1 and 200), source_url text check (length(source_url) <= 1000),
  confidence text not null default 'media' check (confidence in ('alta','media','baixa')),
  status text not null default 'nao_verificado' check (status in ('confirmado','indicador','nao_verificado')),
  captured_at timestamptz not null default now(), created_at timestamptz not null default now(),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete cascade,
  foreign key (search_id, user_id) references public.intel_searches(id, user_id) on delete set null (search_id)
);
create index if not exists intel_evidence_inv on public.intel_evidence(investigation_id);

create table if not exists public.intel_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid not null,
  body text not null check (length(body) between 1 and 20000),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete cascade
);

-- Guarda só a análise. O arquivo é lido no aparelho e nunca é enviado.
create table if not exists public.intel_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid,
  name text not null check (length(name) between 1 and 300), mime text not null default '', kind text not null default '',
  size bigint not null check (size >= 0), sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  modified_at timestamptz, metadata jsonb not null default '[]',
  text_content text not null default '' check (length(text_content) <= 200000),
  created_at timestamptz not null default now(),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete set null (investigation_id)
);
create index if not exists intel_files_hash on public.intel_files(user_id, sha256);

create table if not exists public.intel_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid, template text not null, title text not null check (length(title) between 1 and 200),
  snapshot jsonb not null, created_at timestamptz not null default now(),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete set null (investigation_id)
);

create table if not exists public.intel_monitoring_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  investigation_id uuid,
  kind text not null check (kind in ('site','dns','ssl','disponibilidade','cnpj')),
  target text not null check (length(target) between 3 and 500),
  every_hours int not null default 24 check (every_hours between 1 and 720),
  active boolean not null default true,
  last_snapshot jsonb, last_run_at timestamptz, last_status text, last_error text,
  next_run_at timestamptz not null default now(), created_at timestamptz not null default now(),
  unique (user_id, kind, target),
  foreign key (investigation_id, user_id) references public.intel_investigations(id, user_id) on delete set null (investigation_id)
);
create index if not exists intel_jobs_due on public.intel_monitoring_jobs(next_run_at) where active;

create table if not exists public.intel_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null, body text not null default '', href text, read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists intel_notif on public.intel_notifications(user_id, created_at desc);

-- A chave é gravada cifrada (AES-256-GCM) pelo servidor. O segredo da cifra fica fora do banco.
create table if not exists public.intel_api_integrations (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  connector text not null, enabled boolean not null default true,
  secret_cipher text, secret_hint text,
  last_run_at timestamptz, last_ok boolean, last_error text, last_ms int,
  run_count int not null default 0, error_count int not null default 0,
  primary key (user_id, connector)
);

create table if not exists public.intel_audit_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  action text not null, detail text not null default '', created_at timestamptz not null default now()
);
create index if not exists intel_audit on public.intel_audit_logs(user_id, created_at desc);

create table if not exists public.intel_cache (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  key text not null, payload jsonb not null,
  fetched_at timestamptz not null default now(), expires_at timestamptz not null,
  primary key (user_id, key)
);

create table if not exists public.intel_rate (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bucket text not null, window_start timestamptz not null, hits int not null default 1,
  primary key (user_id, bucket)
);

-- Segurança por linha: cada registro só existe para a própria conta, e só se ela estiver liberada.
do $$ declare t text; begin
  foreach t in array array['profiles','investigations','folders','searches','search_results','sources','entities',
    'entity_relationships','evidence','notes','files','reports','monitoring_jobs','notifications','api_integrations','cache'] loop
    execute format('alter table public.intel_%s enable row level security', t);
    execute format('drop policy if exists intel_own on public.intel_%s', t);
    execute format('create policy intel_own on public.intel_%s for all to authenticated using (user_id = (select auth.uid()) and (select public.intel_ok())) with check (user_id = (select auth.uid()) and (select public.intel_ok()))', t);
    execute format('revoke all on public.intel_%s from anon', t);
    execute format('grant select, insert, update, delete on public.intel_%s to authenticated', t);
  end loop;
end $$;
-- Auditoria: grava e lê, mas não altera nem apaga.
alter table public.intel_audit_logs enable row level security;
drop policy if exists intel_audit_read on public.intel_audit_logs;
drop policy if exists intel_audit_add on public.intel_audit_logs;
create policy intel_audit_read on public.intel_audit_logs for select to authenticated using (user_id = (select auth.uid()) and (select public.intel_ok()));
create policy intel_audit_add on public.intel_audit_logs for insert to authenticated with check (user_id = (select auth.uid()) and (select public.intel_ok()));
revoke all on public.intel_audit_logs, public.intel_access, public.intel_rate from anon, authenticated;
grant select, insert on public.intel_audit_logs to authenticated;
grant select on public.intel_access to authenticated;
alter table public.intel_rate enable row level security; -- sem política: só pela função abaixo

-- Controle de requisições. Retorna falso quando o limite da janela foi atingido.
create or replace function public.intel_hit(p_bucket text, p_limit int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.intel_ok() then return false; end if;
  insert into public.intel_rate as r (user_id, bucket, window_start, hits) values (auth.uid(), p_bucket, now(), 1)
  on conflict (user_id, bucket) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits into n;
  return n <= p_limit;
end $$;

create or replace function public.intel_track(p_connector text, p_ok boolean, p_error text, p_ms int) returns void
language sql security invoker set search_path = '' as $$
  insert into public.intel_api_integrations as i (connector, last_run_at, last_ok, last_error, last_ms, run_count, error_count)
  values (p_connector, now(), p_ok, p_error, p_ms, 1, case when p_ok then 0 else 1 end)
  on conflict (user_id, connector) do update set last_run_at = now(), last_ok = p_ok, last_error = p_error, last_ms = p_ms,
    run_count = i.run_count + 1, error_count = i.error_count + case when p_ok then 0 else 1 end
$$;

create or replace function public.intel_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'searches', (select count(*) from public.intel_searches),
    'investigations', (select count(*) from public.intel_investigations where status = 'ativa'),
    'entities', (select count(*) from public.intel_entities),
    'saved', (select count(*) from public.intel_searches where saved),
    'favorites', (select count(*) from public.intel_searches where favorite),
    'monitors', (select count(*) from public.intel_monitoring_jobs where active),
    'findings', (select count(*) from public.intel_search_results),
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'n', (select count(*) from public.intel_searches s
        where (s.created_at at time zone 'America/Sao_Paulo')::date = d::date)) order by d), '[]')
      from generate_series((now() at time zone 'America/Sao_Paulo')::date - 29, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d),
    'tools', (select coalesce(jsonb_agg(x), '[]') from (select tool, count(*) n from public.intel_searches group by tool order by n desc, tool limit 6) x))
$$;

-- Retenção: remove consultas antigas que não estão salvas, favoritas nem em investigação.
create or replace function public.intel_purge() returns int
language plpgsql security invoker set search_path = '' as $$
declare d int; n int := 0;
begin
  delete from public.intel_cache where expires_at < now();
  select retention_days into d from public.intel_profiles where user_id = auth.uid();
  if coalesce(d, 0) > 0 then
    delete from public.intel_searches where created_at < now() - make_interval(days => d)
      and not saved and not favorite and investigation_id is null;
    get diagnostics n = row_count;
  end if;
  return n;
end $$;

revoke all on function public.intel_liberar_acesso(text) from public, anon, authenticated;
revoke all on function public.intel_ok(), public.intel_hit(text,int,int), public.intel_track(text,boolean,text,int), public.intel_stats(), public.intel_purge() from public, anon;
grant execute on function public.intel_ok(), public.intel_hit(text,int,int), public.intel_track(text,boolean,text,int), public.intel_stats(), public.intel_purge() to authenticated;
commit;
notify pgrst, 'reload schema';
