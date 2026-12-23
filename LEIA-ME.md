# INTELLIGENCE OS

Plataforma pessoal e privada de consulta a fontes públicas. Next.js, TypeScript, Tailwind, PostgreSQL e Supabase.

## 1. Preparar o Supabase

1. Abra um projeto no Supabase. Pode ser um que já exista: todas as tabelas começam com `intel_` e não mexem nas outras.
2. Em **SQL Editor**, cole e execute todo o conteúdo de `supabase/01_intelligence_os.sql`.
3. Em **Authentication > Users**, crie seu usuário com e-mail e senha forte e marque a confirmação automática. Se o seu e-mail já existe ali por causa de outro aplicativo, use o mesmo usuário e a mesma senha.
4. De volta ao SQL Editor, libere o acesso:

   ```sql
   select intel_liberar_acesso('seu@email.com');
   ```

   A resposta deve começar com `OK`. Só contas liberadas assim entram. Não existe cadastro aberto.

## 2. Publicar na Vercel

1. Coloque esta pasta em um repositório **privado** no GitHub e importe em **vercel.com > Add New > Project**.
2. Cadastre as variáveis em **Environment Variables**:

| Nome | Obrigatória | De onde vem |
|---|---|---|
| `SUPABASE_URL` | Sim | Supabase, configurações de API |
| `SUPABASE_ANON_KEY` | Sim | Supabase, chave `anon` ou `publishable` |
| `APP_SECRET` | Sim | Texto aleatório com 32 caracteres ou mais, criado por você |
| `SUPABASE_SERVICE_ROLE_KEY` | Não | Supabase, chave `service_role` ou `secret` |
| `CRON_SECRET` | Não | Outro texto aleatório |

   As duas últimas servem só para o monitoramento rodar uma vez por dia com o aplicativo fechado. A `service_role` dá acesso total ao banco, inclusive ao de outros aplicativos no mesmo projeto. Nunca a compartilhe.
3. Publique, entre e vá em **Settings > Testar todas**. Esse botão consulta cada fonte de verdade e mostra quais responderam.

Se trocar o `APP_SECRET`, cadastre as chaves de API de novo.

## 3. Rodar no computador

Exige Node 22 ou mais novo. Copie `.env.example` para `.env.local`, preencha e execute:

```
npm install
npm run dev
```

## 4. Fontes

Sem chave: DNS público, Registro.br, RDAP, crt.sh, Cert Spotter, Internet Archive, BrasilAPI, CNPJ.ws, Wikidata, XposedOrNot, ipwho.is, RIPEstat, Shodan InternetDB, GitHub, GitLab, Bluesky e visita ao próprio site.

Com chave, cadastrada em Settings: Google Safe Browsing, VirusTotal, Google Places, Brave Search, Numverify, Have I Been Pwned, AbuseIPDB e Claude API.

A Claude API é cobrada por uso e não faz parte da assinatura do Claude.

## 5. Adicionar uma ferramenta

1. Fonte nova: acrescente um item em `lib/connectors.ts`.
2. Ferramenta: acrescente um item em `lib/registry.ts`.
3. Escreva a função em `lib/server/tools/` com `ctx.call("id-da-fonte", url)` e ligue em `lib/server/tools/index.ts`.

Tela, histórico, cache, limites, registro de fontes, exportação e relatório passam a funcionar para ela.

## 6. Banco

`intel_access` (contas liberadas), `intel_profiles`, `intel_investigations`, `intel_folders`, `intel_searches`, `intel_search_results`, `intel_sources`, `intel_entities`, `intel_entity_relationships`, `intel_evidence`, `intel_notes`, `intel_files`, `intel_reports`, `intel_monitoring_jobs`, `intel_notifications`, `intel_api_integrations`, `intel_audit_logs`, `intel_cache` e `intel_rate`.

Todas têm segurança por linha. As chaves de API são cifradas com AES-256-GCM. O registro de auditoria não pode ser alterado nem apagado pelo aplicativo.

## 7. Testes

- `npm test`: validações, segurança de rede, leitura de página e arquivos.
- `tests/integration.mjs`: rotas, permissões, segurança por linha, relatórios e monitoramento. Precisa de um Supabase de teste e de `tests/mock.mjs`.
- `tests/browser.py`: fluxos de tela no navegador.

Os testes usam respostas de exemplo em `tests/fixtures.mjs`. Elas nunca são carregadas no aplicativo publicado.
