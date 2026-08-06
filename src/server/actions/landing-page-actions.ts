"use server";

import { revalidatePath } from "next/cache";

import { requireTenantUser } from "@/lib/session";
import * as landingPageService from "@/server/services/landing-page.service";
import * as leadService from "@/server/services/lead.service";
import { enrollLeadInTriggeredSequences } from "@/server/services/sequence.service";
import { prisma } from "@/lib/prisma";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function createLandingPageAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();

  const title = String(formData.get("title") ?? "").trim();
  const headline = String(formData.get("headline") ?? "").trim();
  if (!title || !headline) {
    return { success: false, error: "Preencha título e headline." };
  }

  await landingPageService.createLandingPage(session.user.tenantId, {
    title,
    headline,
    subheadline: String(formData.get("subheadline") ?? "").trim() || undefined,
    ctaText: String(formData.get("ctaText") ?? "").trim() || undefined,
    themeColor: String(formData.get("themeColor") ?? "").trim() || undefined,
  });

  revalidatePath("/app/landing-pages");
  return { success: true };
}

export async function togglePublishAction(id: string, isPublished: boolean): Promise<ActionResult> {
  const session = await requireTenantUser();
  await landingPageService.togglePublish(session.user.tenantId, id, isPublished);
  revalidatePath("/app/landing-pages");
  return { success: true };
}

export async function deleteLandingPageAction(id: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await landingPageService.deleteLandingPage(session.user.tenantId, id);
  revalidatePath("/app/landing-pages");
  return { success: true };
}

/**
 * Ação PÚBLICA — chamada a partir da landing page pública (sem sessão).
 * O tenantId nunca vem do cliente: resolvemos a partir do slug do tenant na
 * URL + validamos que a landing page pertence mesmo a esse tenant, evitando
 * que alguém injete um tenantId arbitrário e crie leads em outro tenant.
 */
export async function submitPublicLeadAction(
  tenantSlug: string,
  landingPageId: string,
  _prevState: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug } });
  if (!tenant || tenant.status === "SUSPENDED" || tenant.status === "CANCELED") {
    return { success: false, error: "Formulário indisponível no momento." };
  }

  const landingPage = await prisma.landingPage.findFirst({
    where: { id: landingPageId, tenantId: tenant.id, isPublished: true },
  });
  if (!landingPage) {
    return { success: false, error: "Formulário indisponível no momento." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || (!email && !phone)) {
    return { success: false, error: "Preencha seu nome e ao menos um contato (email ou telefone)." };
  }

  const lead = await leadService.createLead(tenant.id, {
    name,
    email: email || undefined,
    phone: phone || undefined,
    source: "landing_page",
    landingPageId: landingPage.id,
  });

  await prisma.landingPage.update({
    where: { id: landingPage.id },
    data: { submitCount: { increment: 1 } },
  });

  // Cai no Inbox unificado como mensagem recebida (Módulo 2 item 8).
  const conversation = await prisma.conversation.create({
    data: {
      tenantId: tenant.id,
      leadId: lead.id,
      channel: "WEBSITE_FORM",
      status: "OPEN",
      subject: `Formulário: ${landingPage.title}`,
    },
  });
  await prisma.messageLog.create({
    data: {
      tenantId: tenant.id,
      leadId: lead.id,
      conversationId: conversation.id,
      channel: "EMAIL", // formulário do site é tratado como canal "email" pro MessageLog (não tem SMS/WHATSAPP na origem)
      direction: "INBOUND",
      fromAddress: email || phone || "formulário",
      body: message || "(sem mensagem — só dados de contato preenchidos)",
      status: "RECEIVED",
    },
  });

  await enrollLeadInTriggeredSequences(tenant.id, lead.id, "LEAD_CREATED");

  return { success: true };
}
