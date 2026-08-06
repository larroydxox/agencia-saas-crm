import "server-only";

import type { LeadStage } from "@prisma/client";
import { getTenantDb } from "@/server/db/tenant-db";
import { STAGE_LABELS, STAGE_ORDER } from "@/lib/lead-constants";

export { STAGE_ORDER, STAGE_LABELS };

export async function listLeadsForKanban(tenantId: string) {
  const db = getTenantDb(tenantId);
  const leads = await db.lead.findMany({
    include: { assignedTo: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });

  const byStage = new Map<LeadStage, typeof leads>();
  for (const stage of STAGE_ORDER) byStage.set(stage, []);
  for (const lead of leads) {
    byStage.get(lead.stage)?.push(lead);
  }
  return byStage;
}

export interface CreateLeadInput {
  name: string;
  email?: string;
  phone?: string;
  stage?: LeadStage;
  source?: string;
  valueCents?: number;
  notes?: string;
  customFields?: Record<string, unknown>;
  assignedToId?: string;
  landingPageId?: string;
}

export async function createLead(
  tenantId: string,
  input: CreateLeadInput,
  actorId?: string,
) {
  const db = getTenantDb(tenantId);
  const lead = await db.lead.create({
    data: {
      tenantId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      stage: input.stage ?? "NEW",
      source: input.source ?? "manual",
      valueCents: input.valueCents,
      notes: input.notes,
      customFields: input.customFields ?? {},
      assignedToId: input.assignedToId,
      landingPageId: input.landingPageId,
    },
  });

  await db.leadActivity.create({
    data: {
      tenantId,
      leadId: lead.id,
      actorId: actorId ?? null,
      type: "NOTE",
      content:
        input.source === "landing_page"
          ? "Lead capturado via landing page."
          : "Lead criado manualmente.",
    },
  });

  return lead;
}

export async function updateLeadStage(
  tenantId: string,
  leadId: string,
  newStage: LeadStage,
  actorId?: string,
) {
  const db = getTenantDb(tenantId);
  const lead = await db.lead.update({
    where: { id: leadId },
    data: { stage: newStage, lastContactAt: new Date() },
  });

  await db.leadActivity.create({
    data: {
      tenantId,
      leadId: lead.id,
      actorId: actorId ?? null,
      type: "STAGE_CHANGE",
      content: `Movido para "${STAGE_LABELS[newStage]}".`,
    },
  });

  return lead;
}

export interface UpdateLeadInput {
  name?: string;
  email?: string;
  phone?: string;
  valueCents?: number | null;
  assignedToId?: string | null;
  customFields?: Record<string, unknown>;
}

export async function updateLead(tenantId: string, leadId: string, input: UpdateLeadInput) {
  const db = getTenantDb(tenantId);
  return db.lead.update({ where: { id: leadId }, data: input });
}

export async function addLeadNote(
  tenantId: string,
  leadId: string,
  content: string,
  actorId?: string,
) {
  const db = getTenantDb(tenantId);
  await db.lead.update({ where: { id: leadId }, data: { lastContactAt: new Date() } });
  return db.leadActivity.create({
    data: { tenantId, leadId, actorId: actorId ?? null, type: "NOTE", content },
  });
}

export async function deleteLead(tenantId: string, leadId: string) {
  const db = getTenantDb(tenantId);
  return db.lead.delete({ where: { id: leadId } });
}

export async function getLeadDetail(tenantId: string, leadId: string) {
  const db = getTenantDb(tenantId);
  return db.lead.findUnique({
    where: { id: leadId },
    include: {
      assignedTo: { select: { id: true, name: true } },
      landingPage: { select: { title: true } },
      activities: {
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      },
      reviews: true,
    },
  });
}

/** Leads inativos há X dias — usado pela Etapa de reativação (Módulo 2 item 6). */
export async function listInactiveLeads(tenantId: string, inactiveDaysThreshold: number) {
  const db = getTenantDb(tenantId);
  const cutoff = new Date(Date.now() - inactiveDaysThreshold * 24 * 60 * 60 * 1000);
  return db.lead.findMany({
    where: {
      stage: { notIn: ["WON", "LOST"] },
      OR: [
        { lastContactAt: { lt: cutoff } },
        { lastContactAt: null, createdAt: { lt: cutoff } },
      ],
    },
    orderBy: { createdAt: "asc" },
  });
}
