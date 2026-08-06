# Agência SaaS CRM

Plataforma SaaS multi-tenant estilo GoHighLevel — um único deploy atende N
clientes (tenants) da sua agência. Painel Super Admin pra você gerenciar
tudo, painel próprio (mais limitado) pra cada cliente: CRM de leads,
landing pages, reputação, automações, inbox unificado, analytics, cartões
digitais/NFC, SEO e cobrança via Stripe.

## Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Banco**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js v4 (JWT), multi-tenant, com impersonation
- **UI**: Tailwind CSS + shadcn/ui (Radix primitives)
- **Filas**: BullMQ + Redis (automações, reativação)
- **Email**: Resend (real) — adapter isolado com fallback simulado
- **SMS/WhatsApp/Voz**: Twilio (real) — adapters isolados com fallback simulado
- **Cobrança**: Stripe (real, modo de teste)
- **Gráficos**: Recharts

## Estrutura de pastas

```
prisma/
  schema.prisma          # schema completo (21 modelos)
  migrations/             # histórico de migrations
  seed.ts                 # seed principal (planos + super admin)
  seed-data/
    demo-tenants.ts        # 3 tenants de demonstração completos

src/
  app/
    admin/(dashboard)/      # Painel Super Admin (protegido)
    admin/login/            # Login do super admin
    app/(dashboard)/        # Painel do tenant (protegido)
    login/                  # Login do tenant
    [tenantSlug]/lp/        # Landing page pública de captura de leads
    [tenantSlug]/card/      # Cartão de visita digital público (NFC)
    api/
      auth/[...nextauth]/    # NextAuth
      webhooks/               # Stripe, Twilio (voz e SMS)
      super-admin/impersonate/ # Impersonation
      leads/[leadId]/          # usado pelo dialog de detalhe do lead

  components/
    ui/           # kit shadcn/ui (button, card, dialog, table, ...)
    admin/        # componentes do painel Super Admin
    app/          # sidebar do painel do tenant
    leads/ landing-pages/ reputation/ automations/ reactivation/
    analytics/ inbox/ digital-cards/ integrations/ seo/ team/ settings/
    public/       # componentes das páginas públicas (LP, cartão)
    shared/       # StatCard, UserMenu, ImpersonationBanner, ...

  server/
    services/     # lógica de negócio (1 arquivo por domínio)
    actions/      # Server Actions (mutations chamadas pelos componentes)
    adapters/     # pontos de integração isolados (messaging, voice,
                  # google-business, keyword-research) — ver INTEGRATIONS-TODO.md
    queue/        # BullMQ: queue, jobs, processors, worker standalone
    db/
      tenant-db.ts  # getTenantDb(tenantId) — isolamento multi-tenant (RLS lógica)

  lib/            # prisma client, auth options, utils, stripe client, etc.
  types/          # augmentação de tipos do NextAuth
```

## Como rodar localmente

### 1. Suba Postgres + Redis

```bash
docker compose up -d
```

Isso sobe Postgres 16 (porta 5432), Redis 7 (porta 6379) e um Adminer
(porta 8081, http://localhost:8081) pra inspecionar o banco visualmente.

### 2. Configure o ambiente

```bash
cp .env.example .env
```

Os valores padrão já batem com o `docker-compose.yml` — não precisa editar
nada pra rodar localmente. As seções de integrações externas (Resend,
Twilio, Stripe, Google) ficam em branco de propósito: sem elas, o sistema
usa adapters simulados automaticamente (ver `INTEGRATIONS-TODO.md`).

### 3. Instale as dependências e prepare o banco

```bash
npm install
npm run db:migrate   # aplica as migrations
npm run db:seed      # popula com planos + super admin + 3 tenants de exemplo
```

### 4. Rode o app

```bash
npm run dev
```

Abra http://localhost:3000.

### 5. (Opcional, mas recomendado) rode o worker de filas

Automações de follow-up e campanhas de reativação são processadas de forma
assíncrona via BullMQ. Sem o worker rodando, as mensagens ficam
"agendadas" mas não são processadas:

```bash
npm run worker
```

## Contas de demonstração

Todas criadas pelo `npm run db:seed`.

**Super Admin** (agência, vê todos os tenants):
- URL: http://localhost:3000/admin/login
- `admin@agencia.local` / `SuperAdmin123!`

**Tenants** (painel do cliente, senha `Demo123!` pra todos):
- URL: http://localhost:3000/login

| Tenant | Status | Admin | Staff |
|---|---|---|---|
| Pousada Recanto das Águas | Ativo | `admin@recanto-das-aguas.demo` | `staff@recanto-das-aguas.demo` |
| Doce Vitrine Confeitaria | Trial | `admin@doce-vitrine.demo` | — |
| Barbearia Vintage SC | Suspenso | `admin@barbearia-vintage-sc.demo` | — |

O tenant "suspenso" existe de propósito — tente logar nele pra ver o
bloqueio de acesso em ação, e reative pelo Super Admin
(`/admin/tenants/[id]`) pra ver o fluxo completo.

## Scripts disponíveis

| Comando | O que faz |
|---|---|
| `npm run dev` | Sobe o Next.js em modo dev |
| `npm run build` | Build de produção |
| `npm run start` | Roda o build de produção |
| `npm run worker` | Roda o worker de filas (BullMQ), separado do Next |
| `npm run db:migrate` | `prisma migrate dev` |
| `npm run db:seed` | Roda o seed (idempotente, pode rodar de novo) |
| `npm run db:reset` | `prisma migrate reset` — apaga tudo e recria do zero |
| `npm run db:studio` | Abre o Prisma Studio (GUI do banco) |
| `npm run lint` | ESLint |

## Arquitetura multi-tenant

- Tabela `Tenant` é a raiz: nome, slug, plano, status (`TRIAL`/`ACTIVE`/
  `SUSPENDED`/`CANCELED`), branding.
- Todo modelo "do cliente" (leads, mensagens, reviews, etc.) tem uma coluna
  `tenantId` obrigatória.
- **Isolamento ("RLS lógica")**: rotas de tenant nunca usam o Prisma Client
  cru — sempre passam por `getTenantDb(tenantId)`
  (`src/server/db/tenant-db.ts`), uma Prisma Client Extension que injeta
  `tenantId` automaticamente em todo `where`/`create`/`update`/`delete`. Se
  um `id` pedido pertence a outro tenant, a query simplesmente não encontra
  nada — não existe forma de vazar dado de um cliente pro outro por essa
  via.
- Rotas do Super Admin usam o client global (`src/lib/prisma.ts`) sem
  escopo, porque ele legitimamente enxerga todos os tenants.

### Papéis de usuário

- **SUPER_ADMIN** — dono da agência, painel `/admin`, vê/gerencia todos os
  tenants, pode "entrar como" qualquer tenant (impersonation).
- **TENANT_ADMIN** — dono do negócio cliente, acesso total ao próprio
  tenant (`/app`), incluindo cobrança, integrações, equipe e configurações.
- **TENANT_STAFF** — funcionário do cliente, mesmo painel `/app` mas sem
  acesso a cobrança/integrações/equipe/configurações (guardado tanto no
  menu quanto nos Server Actions).

## Integrações externas

Nada trava por falta de credencial. Toda integração paga tem um adapter
isolado com fallback automático pra um "modo simulado" funcional. Veja o
**[`INTEGRATIONS-TODO.md`](./INTEGRATIONS-TODO.md)** pra saber exatamente o
que falta configurar em cada uma, onde plugar, e o custo aproximado.

## Deploy

Feito pra rodar em **Vercel** (app) + banco gerenciado tipo **Neon**,
**Supabase** ou **Railway** (Postgres) + **Upstash** ou **Railway** (Redis).
Não configurado neste momento — quando for a hora, os pontos de atenção
são:

1. `DATABASE_URL` do banco gerenciado (rode `prisma migrate deploy` no
   build, não `migrate dev`).
2. `REDIS_URL` de um Redis gerenciado — Vercel Functions são serverless e
   não seguram uma conexão de Worker BullMQ de longa duração; rode
   `npm run worker` em outro lugar (Railway/Render/Fly.io um serviço
   separado, sempre ligado).
3. `NEXTAUTH_URL` e `APP_URL` apontando pro domínio de produção (isso
   também troca o Stripe Checkout/Portal e os links públicos de LP/cartão
   pro domínio certo).
4. Configurar os webhooks reais (Stripe, Twilio) apontando pro domínio de
   produção — ver `INTEGRATIONS-TODO.md`.

## Qualidade

```bash
npx tsc --noEmit   # typecheck
npm run build      # build de produção + lint
```
