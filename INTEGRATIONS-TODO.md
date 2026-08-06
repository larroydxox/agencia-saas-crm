# Integrações pendentes

Este arquivo lista **todas** as integrações externas do projeto: o que já
funciona de verdade, o que está simulado (mock), o que você precisa
providenciar pra ativar cada uma, custo aproximado, e o arquivo exato onde
plugar a credencial/implementação real.

Nenhuma dessas pendências trava o sistema — todas têm um fallback
funcional. Procure por `TODO-INTEGRATION:` no código pra achar o comentário
exato em cada arquivo.

---

## ✅ 1. Email transacional — Resend

**Status: real, só falta a chave.**

- **O que faz**: follow-ups automáticos, campanhas de reativação, respostas
  do Inbox.
- **Onde plugar**: `src/server/adapters/messaging/email-resend.adapter.ts`
  (implementação já pronta) + `RESEND_API_KEY` e `EMAIL_FROM` no `.env`.
- **O que providenciar**:
  1. Conta em [resend.com](https://resend.com) (free tier: 3.000
     emails/mês, 100/dia).
  2. Verificar um domínio próprio em Settings → Domains (sem isso só
     manda pro seu próprio email de cadastro).
  3. Gerar uma API key em API Keys.
- **Custo aproximado**: grátis até 3.000 emails/mês; planos pagos a partir
  de US$20/mês.
- **Sem a chave**: cai automaticamente no modo simulado — a mensagem é
  registrada no banco (`MessageLog` com `status: SIMULATED`) e aparece no
  Inbox/histórico do lead normalmente, só não sai de verdade.

---

## ⏳ 2. SMS / WhatsApp — Twilio

**Status: mock funcional, precisa de conta + número.**

- **O que faz**: follow-ups, reativação, resposta a chamada perdida, Inbox.
- **Onde plugar**: `src/server/adapters/messaging/sms-twilio.adapter.ts` +
  `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` (SMS) e
  `TWILIO_WHATSAPP_NUMBER` (WhatsApp) no `.env`.
- **Recebimento** (respostas do cliente aparecerem no Inbox): configure o
  webhook do número em "A message comes in" apontando pra
  `${SEU_DOMINIO}/api/webhooks/twilio/sms` (já implementado em
  `src/app/api/webhooks/twilio/sms/route.ts`).
- **O que providenciar**:
  1. Conta em [twilio.com/try-twilio](https://www.twilio.com/try-twilio)
     (ganha crédito de teste grátis).
  2. Comprar um número com capacidade SMS (Phone Numbers → Buy a number).
  3. Pra WhatsApp: ativar o Twilio WhatsApp Sandbox (grátis, só pra teste)
     ou solicitar o WhatsApp Business Profile oficial (produção — exige
     aprovação do Meta e CNPJ verificado, pode levar dias).
  4. **Importante**: depois de configurar, cadastre o número em
     `configJson.phoneNumber` da linha `TenantIntegrationSetting` do
     provider `SMS_TWILIO`/`WHATSAPP_TWILIO` do tenant (é assim que o
     webhook sabe pra qual tenant rotear a mensagem recebida) — hoje isso
     só dá pra fazer direto no banco/Prisma Studio; adicionar um campo na
     UI de Integrações é um bom próximo passo.
- **Custo aproximado**: número ~US$1-2/mês + ~US$0,0079/SMS (varia por
  país); WhatsApp varia por categoria de conversa (~US$0,005-0,08/msg).
- **Sem credenciais**: cai no modo simulado, igual o email.

---

## ⏳ 3. Voz — resposta automática a chamada perdida (Twilio)

**Status: mock funcional (testável sem número real), webhook pronto.**

- **O que faz**: quando uma ligação não é atendida, dispara um SMS
  automático pro cliente.
- **Onde plugar**: `src/server/services/voice.service.ts` (lógica) +
  `src/app/api/webhooks/twilio/voice/route.ts` (webhook) +
  `TWILIO_VOICE_WEBHOOK_BASE_URL` no `.env`.
- **Testável agora**: painel → Integrações → botão "Simular chamada
  perdida" dispara o fluxo completo com dados fake.
- **O que providenciar**:
  1. Número Twilio com capacidade de voz.
  2. Configurar o webhook de voz do número ("A call comes in") apontando
     pra `${SEU_DOMINIO}/api/webhooks/twilio/voice`. Em dev local, use
     `ngrok http 3000` pra ter uma URL pública.
  3. Mesmo passo de vincular o número em
     `TenantIntegrationSetting(provider=VOICE_TWILIO).configJson.phoneNumber`.
- **Custo aproximado**: número ~US$1-2/mês + ~US$0,0085/min recebendo no
  Brasil.

---

## ⏳ 4. Google Meu Negócio / Google Business Profile

**Status: modo manual funcional, API real bloqueada por aprovação do Google.**

- **O que faz**: puxar/sincronizar reviews automaticamente, otimização de
  ficha.
- **Onde plugar**: `src/server/services/google-business.service.ts` +
  `src/server/adapters/google-business/types.ts` (interface pronta, sem
  implementação) + `GOOGLE_BUSINESS_CLIENT_ID`/`GOOGLE_BUSINESS_CLIENT_SECRET`
  no `.env`.
- **Funciona hoje**: painel → Integrações → formulário pra colar
  manualmente o link do perfil e o link de review — é esse link que o
  roteamento de feedback usa pra pedir avaliação pública quando a nota é
  ≥ 4.
- **O que providenciar**:
  1. Projeto no Google Cloud Console + ativar a "Google Business Profile
     API".
  2. Configurar OAuth consent screen + credenciais.
  3. **Solicitar acesso** (a API não é self-service — tem um formulário de
     aprovação manual do Google, pode levar dias/semanas:
     https://developers.google.com/my-business/content/prereqs).
  4. Depois de aprovado, implementar `GoogleBusinessProvider` e trocar o
     fluxo manual por sincronização automática.
- **Custo**: a API é gratuita; o "custo" é o tempo de espera da aprovação.

---

## ⏳ 5. Pesquisa de palavras-chave (SEO)

**Status: mock com dados de exemplo.**

- **O que faz**: sugestões de palavras-chave com volume/dificuldade/CPC.
- **Onde plugar**: `src/server/adapters/keyword-research/mock.adapter.ts` +
  `KEYWORD_RESEARCH_API_KEY`, `KEYWORD_RESEARCH_PROVIDER` no `.env`.
- **Opções de provedor**:
  - [DataForSEO](https://dataforseo.com) — pay-as-you-go, ~US$0,01-0,05 por
    request, sem mensalidade. Provavelmente a opção mais barata pra
    começar.
  - [SEMrush API](https://www.semrush.com/api/) — precisa de plano Business
    (~US$450+/mês).
  - [Ahrefs API](https://ahrefs.com/api) — precisa de plano Enterprise.
- **Sem API key**: retorna sugestões estáticas geradas a partir da palavra
  semente (não são dados reais de busca, só pra ver a UI funcionando).

---

## 📋 6. SEO avançado (backlinks, blog, diretórios)

**Status: painel de progresso manual — de propósito não automatizado.**

Isso é trabalho contínuo (escrever posts, conseguir backlinks, cadastrar em
diretórios) que não dá pra automatizar de forma confiável — nenhuma API
"faz SEO" por você. O que foi construído:

- Você (agência) registra o progresso manualmente em
  `/admin/tenants/[tenantId]` → seção "Progresso de SEO" (tipo, título,
  status: planejado/em andamento/concluído).
- O cliente vê isso em modo leitura em `/app/seo`.
- **Arquivo**: `src/server/services/seo-progress.service.ts`.

Não há nada pra "ativar" aqui — é assim que funciona de propósito.

---

## 📱 7. App móvel nativo

**Status: não construído neste MVP — documentado aqui o caminho recomendado.**

Não faz parte do escopo web atual. Quando for a hora:

- **Recomendado**: transformar o Next.js atual num **PWA** (Progressive Web
  App) — instalável no celular, funciona offline parcialmente, notificações
  push (com mais trabalho), e reaproveita 100% do código já escrito. Esforço
  baixo: adicionar `next-pwa` (ou o suporte nativo de `manifest.json` +
  service worker do App Router), um `manifest.json` com ícones, e pronto.
- **Alternativa (mais esforço)**: app nativo real com **React Native** —
  faz sentido só se precisar de funcionalidades que PWA não cobre bem
  (notificações push robustas em iOS, acesso profundo a hardware). Não
  reaproveita a UI (só a lógica/API), é essencialmente outro projeto.
- Se decidir seguir com PWA, comece adicionando um `public/manifest.json` +
  `<link rel="manifest">` no `src/app/layout.tsx`, e um service worker
  básico de cache.

---

## ✅ 8. Cobrança da agência — Stripe Billing

**Status: real, implementado de verdade (não é mock). Só falta suas chaves de teste.**

- **O que faz**: cobra os tenants pelo plano contratado (Checkout hospedado
  + Portal de gerenciamento de pagamento), sincroniza status via webhook.
- **Onde plugar**: `src/lib/stripe.ts`, `src/server/services/billing.service.ts`,
  `src/app/api/webhooks/stripe/route.ts` + `STRIPE_SECRET_KEY`,
  `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` no `.env`.
- **O que providenciar**:
  1. Conta em [dashboard.stripe.com/register](https://dashboard.stripe.com/register)
     (grátis, modo de teste sem custo nenhum).
  2. Developers → API keys → copiar a Secret key de teste (`sk_test_...`)
     pra `STRIPE_SECRET_KEY`.
  3. Criar os produtos/preços em Product catalog (um por plano: Mensal,
     Trimestral, Semestral, Anual) e colar o Price ID (`price_...`) em
     `/admin/plans` (clique no valor da coluna "Stripe Price ID" pra
     editar).
  4. Configurar o webhook: Developers → Webhooks → Add endpoint →
     `${SEU_DOMINIO}/api/webhooks/stripe`, eventos: `checkout.session.completed`,
     `invoice.paid`, `invoice.payment_failed`, `customer.subscription.deleted`.
     Copiar o Signing secret (`whsec_...`) pra `STRIPE_WEBHOOK_SECRET`.
  5. **Em dev local**, mais fácil usar a Stripe CLI:
     `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
     (ela imprime o signing secret pra você).
- **Custo**: modo de teste é 100% grátis. Em produção, Stripe cobra ~3,99% +
  R$0,39 por transação bem-sucedida no Brasil (taxa padrão, confirme no
  site deles).
- **Sem as chaves**: a tela `/app/billing` mostra um aviso claro em vez de
  um botão quebrado; o webhook responde `503` em vez de crashar.

---

## Resumo rápido

| Integração | Status | Bloqueio |
|---|---|---|
| Email (Resend) | ✅ Real, falta chave | Nenhum — só criar conta |
| SMS/WhatsApp (Twilio) | ⏳ Mock funcional | Comprar número |
| Voz (Twilio) | ⏳ Mock funcional (testável) | Comprar número + webhook público |
| Google Business | ⏳ Modo manual | Aprovação OAuth do Google (dias/semanas) |
| Keyword Research | ⏳ Mock | Escolher e contratar provedor de SEO |
| SEO avançado | 📋 Painel manual | Nenhum — é assim de propósito |
| App móvel | 📱 Não construído | Decisão de produto (sugerido: PWA) |
| Stripe Billing | ✅ Real, falta chave de teste | Nenhum — grátis, só criar conta |
