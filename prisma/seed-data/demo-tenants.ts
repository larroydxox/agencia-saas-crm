import {
  PrismaClient,
  Plan,
  LeadStage,
  ReviewRouting,
  MessageChannel,
  SequenceTrigger,
  IntegrationProvider,
  SeoEntryType,
  SeoEntryStatus,
} from "@prisma/client";
import { hashPassword } from "../../src/lib/password";

const DEMO_PASSWORD = "Demo123!";

interface DemoTenantDef {
  name: string;
  slug: string;
  industry: string;
  status: "ACTIVE" | "TRIAL" | "SUSPENDED";
  planIndex: number; // índice em `plans`
  primaryColor: string;
  admin: { name: string; email: string };
  staff?: { name: string; email: string };
  leads: Array<{
    name: string;
    email: string;
    phone: string;
    stage: LeadStage;
    source: string;
    valueCents?: number;
    daysAgo: number;
  }>;
  reviews: Array<{ customerName: string; rating: number; comment: string; daysAgo: number }>;
}

const TENANT_DEFS: DemoTenantDef[] = [
  {
    name: "Pousada Recanto das Águas",
    slug: "recanto-das-aguas",
    industry: "Hospedagem / Airbnb",
    status: "ACTIVE",
    planIndex: 1, // Trimestral
    primaryColor: "#0891b2",
    admin: { name: "Marina Souza", email: "admin@recanto-das-aguas.demo" },
    staff: { name: "Carlos Ferreira", email: "staff@recanto-das-aguas.demo" },
    leads: [
      { name: "Juliana Prado", email: "juliana.prado@example.com", phone: "+5548999990001", stage: LeadStage.NEW, source: "landing_page", daysAgo: 1 },
      { name: "Rafael Nogueira", email: "rafael.nog@example.com", phone: "+5548999990002", stage: LeadStage.CONTACTED, source: "landing_page", daysAgo: 3 },
      { name: "Beatriz Lima", email: "bia.lima@example.com", phone: "+5548999990003", stage: LeadStage.QUALIFIED, source: "manual", valueCents: 120000, daysAgo: 6 },
      { name: "Eduardo Martins", email: "edu.martins@example.com", phone: "+5548999990004", stage: LeadStage.WON, source: "landing_page", valueCents: 95000, daysAgo: 12 },
      { name: "Patrícia Gomes", email: "pati.gomes@example.com", phone: "+5548999990005", stage: LeadStage.LOST, source: "manual", daysAgo: 20 },
      { name: "Diego Costa", email: "diego.costa@example.com", phone: "+5548999990006", stage: LeadStage.NEW, source: "reactivation", daysAgo: 45 },
    ],
    reviews: [
      { customerName: "Fernanda Alves", rating: 5, comment: "Lugar incrível, atendimento perfeito!", daysAgo: 2 },
      { customerName: "Marcelo Duarte", rating: 4, comment: "Muito bom, só o wifi que oscilou um pouco.", daysAgo: 5 },
      { customerName: "Sandra Reis", rating: 2, comment: "Quarto estava sujo na chegada, tivemos que esperar.", daysAgo: 8 },
    ],
  },
  {
    name: "Doce Vitrine Confeitaria",
    slug: "doce-vitrine",
    industry: "Comércio local — Confeitaria",
    status: "TRIAL",
    planIndex: 0, // Mensal
    primaryColor: "#db2777",
    admin: { name: "Renata Alcântara", email: "admin@doce-vitrine.demo" },
    leads: [
      { name: "Camila Torres", email: "camila.torres@example.com", phone: "+5548999991001", stage: LeadStage.NEW, source: "landing_page", daysAgo: 0 },
      { name: "Bruno Salles", email: "bruno.salles@example.com", phone: "+5548999991002", stage: LeadStage.CONTACTED, source: "landing_page", daysAgo: 2 },
      { name: "Larissa Mendes", email: "larissa.mendes@example.com", phone: "+5548999991003", stage: LeadStage.QUALIFIED, source: "manual", valueCents: 45000, daysAgo: 4 },
      { name: "Tiago Farias", email: "tiago.farias@example.com", phone: "+5548999991004", stage: LeadStage.WON, source: "landing_page", valueCents: 38000, daysAgo: 9 },
    ],
    reviews: [
      { customerName: "Isabela Cunha", rating: 5, comment: "Melhor bolo de chocolate da cidade!", daysAgo: 1 },
      { customerName: "Vinícius Rocha", rating: 3, comment: "Bom, mas achei um pouco caro pro tamanho.", daysAgo: 6 },
    ],
  },
  {
    name: "Barbearia Vintage SC",
    slug: "barbearia-vintage-sc",
    industry: "Comércio local — Serviços",
    status: "SUSPENDED",
    planIndex: 0, // Mensal
    primaryColor: "#78350f",
    admin: { name: "João Pedro Xavier", email: "admin@barbearia-vintage-sc.demo" },
    leads: [
      { name: "Gustavo Lopes", email: "gustavo.lopes@example.com", phone: "+5548999992001", stage: LeadStage.NEW, source: "landing_page", daysAgo: 15 },
      { name: "André Vieira", email: "andre.vieira@example.com", phone: "+5548999992002", stage: LeadStage.LOST, source: "manual", daysAgo: 40 },
    ],
    reviews: [
      { customerName: "Felipe Barros", rating: 5, comment: "Corte sempre impecável.", daysAgo: 10 },
      { customerName: "Renato Dias", rating: 2, comment: "Demorou muito além do horário marcado.", daysAgo: 18 },
    ],
  },
];

export async function seedDemoTenants(prisma: PrismaClient, plans: Plan[]) {
  for (const def of TENANT_DEFS) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: def.slug },
      update: {
        status: def.status,
        planId: plans[def.planIndex]?.id,
      },
      create: {
        name: def.name,
        slug: def.slug,
        industry: def.industry,
        status: def.status,
        planId: plans[def.planIndex]?.id,
        primaryColor: def.primaryColor,
        phone: "+55 48 99999-0000",
        email: `contato@${def.slug}.demo`,
        address: "Santa Catarina, Brasil",
        trialEndsAt: def.status === "TRIAL" ? new Date(Date.now() + 12 * 24 * 60 * 60 * 1000) : null,
        suspendedAt: def.status === "SUSPENDED" ? new Date() : null,
        suspendedReason: def.status === "SUSPENDED" ? "Pagamento em atraso (dado de demonstração)" : null,
        planRenewsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    console.log(`  ✔ Tenant "${tenant.name}" (${tenant.status})`);

    const adminUser = await prisma.user.upsert({
      where: { email: def.admin.email },
      update: { tenantId: tenant.id },
      create: {
        email: def.admin.email,
        passwordHash: await hashPassword(DEMO_PASSWORD),
        name: def.admin.name,
        role: "TENANT_ADMIN",
        tenantId: tenant.id,
      },
    });

    if (def.staff) {
      await prisma.user.upsert({
        where: { email: def.staff.email },
        update: { tenantId: tenant.id },
        create: {
          email: def.staff.email,
          passwordHash: await hashPassword(DEMO_PASSWORD),
          name: def.staff.name,
          role: "TENANT_STAFF",
          tenantId: tenant.id,
        },
      });
    }

    // --- Landing page de captura de leads ---------------------------------
    const landingPage = await prisma.landingPage.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: "principal" } },
      update: {},
      create: {
        tenantId: tenant.id,
        slug: "principal",
        title: `Fale com ${tenant.name}`,
        headline: `${tenant.name} — atendimento rápido e personalizado`,
        subheadline: "Preencha o formulário abaixo e nossa equipe retorna em minutos.",
        ctaText: "Quero ser atendido",
        themeColor: def.primaryColor,
        isDefault: true,
        formFields: [
          { key: "name", label: "Seu nome", type: "text", required: true },
          { key: "email", label: "Email", type: "email", required: true },
          { key: "phone", label: "WhatsApp", type: "tel", required: true },
        ],
        viewsCount: 84,
        submitCount: def.leads.length,
      },
    });

    // --- Leads + histórico de atividade ------------------------------------
    for (const leadDef of def.leads) {
      const createdAt = new Date(Date.now() - leadDef.daysAgo * 24 * 60 * 60 * 1000);
      const existing = await prisma.lead.findFirst({
        where: { tenantId: tenant.id, email: leadDef.email },
      });
      const lead =
        existing ??
        (await prisma.lead.create({
          data: {
            tenantId: tenant.id,
            name: leadDef.name,
            email: leadDef.email,
            phone: leadDef.phone,
            stage: leadDef.stage,
            source: leadDef.source,
            valueCents: leadDef.valueCents,
            landingPageId: leadDef.source === "landing_page" ? landingPage.id : null,
            assignedToId: adminUser.id,
            lastContactAt: leadDef.stage !== "NEW" ? createdAt : null,
            createdAt,
          },
        }));

      await prisma.leadActivity.create({
        data: {
          tenantId: tenant.id,
          leadId: lead.id,
          actorId: adminUser.id,
          type: "STAGE_CHANGE",
          content: `Lead criado via ${leadDef.source} e classificado como "${leadDef.stage}".`,
          createdAt,
        },
      });
    }

    // --- Reviews + roteamento de feedback -----------------------------------
    for (const reviewDef of def.reviews) {
      const createdAt = new Date(Date.now() - reviewDef.daysAgo * 24 * 60 * 60 * 1000);
      const routing = reviewDef.rating >= 4 ? ReviewRouting.PUBLIC_REQUESTED : ReviewRouting.INTERNAL_ALERT;

      const existingReview = await prisma.review.findFirst({
        where: { tenantId: tenant.id, customerName: reviewDef.customerName, rating: reviewDef.rating },
      });
      if (existingReview) continue;

      const review = await prisma.review.create({
        data: {
          tenantId: tenant.id,
          customerName: reviewDef.customerName,
          rating: reviewDef.rating,
          comment: reviewDef.comment,
          routing,
          publicReviewUrl: routing === ReviewRouting.PUBLIC_REQUESTED ? `https://g.page/r/${tenant.slug}/review` : null,
          createdAt,
        },
      });

      if (routing === ReviewRouting.INTERNAL_ALERT) {
        await prisma.internalAlert.create({
          data: {
            tenantId: tenant.id,
            reviewId: review.id,
            status: "OPEN",
          },
        });
      }
    }

    // --- Template de mensagem + sequência de follow-up ----------------------
    const template = await prisma.messageTemplate.create({
      data: {
        tenantId: tenant.id,
        name: "Boas-vindas ao lead novo",
        channel: MessageChannel.EMAIL,
        subject: `Obrigado pelo contato, {{leadName}}!`,
        body: `Olá {{leadName}}, aqui é da equipe ${tenant.name}. Recebemos seu contato e já vamos te responder em breve!`,
      },
    });

    const sequence = await prisma.followUpSequence.create({
      data: {
        tenantId: tenant.id,
        name: "Boas-vindas automáticas",
        trigger: SequenceTrigger.LEAD_CREATED,
        isActive: true,
      },
    });

    await prisma.sequenceStep.create({
      data: {
        tenantId: tenant.id,
        sequenceId: sequence.id,
        order: 1,
        delayMinutes: 0,
        channel: MessageChannel.EMAIL,
        templateId: template.id,
      },
    });

    // --- Cartão de visita digital / NFC -------------------------------------
    await prisma.digitalCard.upsert({
      where: { tenantId_slug: { tenantId: tenant.id, slug: "equipe" } },
      update: {},
      create: {
        tenantId: tenant.id,
        slug: "equipe",
        fullName: def.admin.name,
        jobTitle: "Proprietário(a)",
        bio: `Atendimento oficial de ${tenant.name}.`,
        phone: tenant.phone,
        whatsapp: tenant.phone ?? undefined,
        email: tenant.email ?? undefined,
        themeColor: def.primaryColor,
        socialLinks: { instagram: `https://instagram.com/${tenant.slug}` },
      },
    });

    // --- Progresso de SEO (registro manual da agência) -----------------------
    await prisma.seoProgressEntry.createMany({
      data: [
        {
          tenantId: tenant.id,
          type: SeoEntryType.ON_PAGE_SEO,
          title: "Otimização de título e meta descrição da home",
          status: SeoEntryStatus.DONE,
          completedAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
        },
        {
          tenantId: tenant.id,
          type: SeoEntryType.BLOG_POST,
          title: `Artigo: "5 motivos para escolher ${tenant.name}"`,
          status: SeoEntryStatus.IN_PROGRESS,
        },
        {
          tenantId: tenant.id,
          type: SeoEntryType.DIRECTORY_LISTING,
          title: "Cadastro no Google Meu Negócio",
          status: SeoEntryStatus.PLANNED,
        },
      ],
    });

    // --- Status de integrações (todas mock por padrão) -----------------------
    const providers: IntegrationProvider[] = [
      IntegrationProvider.EMAIL_RESEND,
      IntegrationProvider.SMS_TWILIO,
      IntegrationProvider.WHATSAPP_TWILIO,
      IntegrationProvider.VOICE_TWILIO,
      IntegrationProvider.GOOGLE_BUSINESS,
      IntegrationProvider.KEYWORD_RESEARCH,
    ];
    for (const provider of providers) {
      await prisma.tenantIntegrationSetting.upsert({
        where: { tenantId_provider: { tenantId: tenant.id, provider } },
        update: {},
        create: { tenantId: tenant.id, provider, status: "NOT_CONFIGURED" },
      });
    }

    // --- Campo customizado de exemplo (Módulo 2 — CRM) -----------------------
    const customFieldByIndustry: Record<string, { key: string; label: string }> = {
      "recanto-das-aguas": { key: "data_checkin", label: "Data de check-in" },
      "doce-vitrine": { key: "sabor_preferido", label: "Sabor preferido" },
      "barbearia-vintage-sc": { key: "tipo_corte", label: "Tipo de corte" },
    };
    const customField = customFieldByIndustry[tenant.slug];
    if (customField) {
      await prisma.customFieldDefinition.upsert({
        where: { tenantId_key: { tenantId: tenant.id, key: customField.key } },
        update: {},
        create: {
          tenantId: tenant.id,
          key: customField.key,
          label: customField.label,
          fieldType: "TEXT",
          order: 0,
        },
      });
    }

    // --- Inbox unificado: conversas de exemplo (Módulo 2 item 8) -------------
    const seedLeads = await prisma.lead.findMany({ where: { tenantId: tenant.id }, take: 2 });
    for (let i = 0; i < seedLeads.length; i++) {
      const lead = seedLeads[i];
      const existingConvo = await prisma.conversation.findFirst({
        where: { tenantId: tenant.id, leadId: lead.id },
      });
      if (existingConvo) continue;

      const conversation = await prisma.conversation.create({
        data: {
          tenantId: tenant.id,
          leadId: lead.id,
          channel: i === 0 ? "WEBSITE_FORM" : "EMAIL",
          status: "OPEN",
          subject: i === 0 ? `Formulário: Fale com ${tenant.name}` : "Dúvida sobre disponibilidade",
        },
      });

      await prisma.messageLog.create({
        data: {
          tenantId: tenant.id,
          leadId: lead.id,
          conversationId: conversation.id,
          channel: "EMAIL",
          direction: "INBOUND",
          fromAddress: lead.email ?? lead.phone ?? "desconhecido",
          body: "Olá! Vocês têm disponibilidade pra esse fim de semana? Somos 2 pessoas.",
          status: "RECEIVED",
          createdAt: new Date(Date.now() - (i + 1) * 3 * 60 * 60 * 1000),
        },
      });

      await prisma.messageLog.create({
        data: {
          tenantId: tenant.id,
          leadId: lead.id,
          conversationId: conversation.id,
          channel: "EMAIL",
          direction: "OUTBOUND",
          toAddress: lead.email ?? lead.phone ?? "desconhecido",
          subject: "Re: " + (conversation.subject ?? "Contato"),
          body: `Olá ${lead.name}! Sim, temos disponibilidade. Posso te ajudar a reservar agora mesmo.`,
          status: "SIMULATED",
          isSimulated: true,
          providerName: "mock",
          sentAt: new Date(Date.now() - i * 3 * 60 * 60 * 1000),
          createdAt: new Date(Date.now() - i * 3 * 60 * 60 * 1000),
        },
      });

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date(Date.now() - i * 3 * 60 * 60 * 1000) },
      });
    }

    // --- Resposta a chamada perdida (Módulo 3 — VoiceProvider) ----------------
    const voiceLogExists = await prisma.voiceCallLog.findFirst({ where: { tenantId: tenant.id } });
    if (!voiceLogExists) {
      await prisma.voiceCallLog.create({
        data: {
          tenantId: tenant.id,
          fromNumber: "+5548999995555",
          toNumber: tenant.phone ?? "+554100000000",
          status: "MISSED",
          autoResponseSent: true,
          autoResponseBody: `Olá! Você ligou pra ${tenant.name} mas não conseguimos atender agora. Em breve retornamos!`,
          isSimulated: true,
          createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
      });
    }

    // --- Pesquisa de palavras-chave de exemplo (Módulo 3 — mock) --------------
    const keywordSearchExists = await prisma.keywordResearchResult.findFirst({
      where: { tenantId: tenant.id },
    });
    if (!keywordSearchExists) {
      await prisma.keywordResearchResult.create({
        data: {
          tenantId: tenant.id,
          seedKeyword: def.industry.toLowerCase(),
          provider: "mock",
          resultsJson: [
            { keyword: `${def.industry.toLowerCase()} perto de mim`, monthlySearches: 880, difficulty: "Média", cpcCents: 210 },
            { keyword: `${def.industry.toLowerCase()} preço`, monthlySearches: 320, difficulty: "Baixa", cpcCents: 95 },
          ],
        },
      });
    }

    // --- Fatura de exemplo (Stripe Billing — só pro tenant ativo) -------------
    if (def.status === "ACTIVE" && tenant.planId) {
      const invoiceExists = await prisma.invoice.findFirst({ where: { tenantId: tenant.id } });
      if (!invoiceExists) {
        const plan = await prisma.plan.findUnique({ where: { id: tenant.planId } });
        await prisma.invoice.create({
          data: {
            tenantId: tenant.id,
            amountCents: plan?.priceCents ?? 29700,
            status: "PAID",
            periodStart: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            periodEnd: new Date(),
            createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          },
        });
      }
    }

    // --- Um enrollment concluído, pra automações não parecerem "vazias" -------
    const wonLead = await prisma.lead.findFirst({ where: { tenantId: tenant.id, stage: "WON" } });
    if (wonLead) {
      const enrollmentExists = await prisma.sequenceEnrollment.findFirst({
        where: { tenantId: tenant.id, leadId: wonLead.id },
      });
      if (!enrollmentExists) {
        await prisma.sequenceEnrollment.create({
          data: {
            tenantId: tenant.id,
            sequenceId: sequence.id,
            leadId: wonLead.id,
            currentStepOrder: 1,
            status: "COMPLETED",
            enrolledAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            completedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          },
        });
      }
    }
  }
}
