"use server";

import { revalidatePath } from "next/cache";
import type { LeadStage } from "@prisma/client";

import { requireTenantUser } from "@/lib/session";
import * as leadService from "@/server/services/lead.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";
import { enrollLeadInTriggeredSequences } from "@/server/services/sequence.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function createLeadAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const session = await requireTenantUser();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { success: false, error: "Nome é obrigatório." };

  const valueRaw = String(formData.get("valueCents") ?? "").trim();

  const lead = await leadService.createLead(
    session.user.tenantId,
    {
      name,
      email: String(formData.get("email") ?? "").trim() || undefined,
      phone: String(formData.get("phone") ?? "").trim() || undefined,
      valueCents: valueRaw ? Math.round(Number(valueRaw) * 100) : undefined,
      source: "manual",
    },
    session.user.id,
  );

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.LEAD_CREATED,
    targetType: "Lead",
    targetId: lead.id,
  });

  await enrollLeadInTriggeredSequences(session.user.tenantId, lead.id, "LEAD_CREATED");

  revalidatePath("/app/leads");
  revalidatePath("/app");
  return { success: true, data: { id: lead.id } };
}

export async function updateLeadStageAction(leadId: string, newStage: LeadStage): Promise<ActionResult> {
  const session = await requireTenantUser();

  await leadService.updateLeadStage(session.user.tenantId, leadId, newStage, session.user.id);

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.LEAD_STAGE_CHANGED,
    targetType: "Lead",
    targetId: leadId,
    metadata: { newStage },
  });

  await enrollLeadInTriggeredSequences(session.user.tenantId, leadId, "STAGE_CHANGED");

  revalidatePath("/app/leads");
  return { success: true };
}

export async function addLeadNoteAction(leadId: string, content: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  if (!content.trim()) return { success: false, error: "Escreva algo antes de salvar." };

  await leadService.addLeadNote(session.user.tenantId, leadId, content.trim(), session.user.id);
  revalidatePath("/app/leads");
  return { success: true };
}

export async function updateLeadAction(leadId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();

  const valueRaw = String(formData.get("valueCents") ?? "").trim();
  await leadService.updateLead(session.user.tenantId, leadId, {
    name: String(formData.get("name") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    valueCents: valueRaw ? Math.round(Number(valueRaw) * 100) : null,
  });

  revalidatePath("/app/leads");
  return { success: true };
}

export async function assignLeadAction(leadId: string, userId: string | null): Promise<ActionResult> {
  const session = await requireTenantUser();
  await leadService.updateLead(session.user.tenantId, leadId, { assignedToId: userId });
  revalidatePath("/app/leads");
  return { success: true };
}

export async function deleteLeadAction(leadId: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await leadService.deleteLead(session.user.tenantId, leadId);

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.LEAD_DELETED,
    targetType: "Lead",
    targetId: leadId,
  });

  revalidatePath("/app/leads");
  return { success: true };
}
