"use server";

import { revalidatePath } from "next/cache";
import type { MessageChannel, SequenceTrigger } from "@prisma/client";

import { requireTenantUser } from "@/lib/session";
import * as templateService from "@/server/services/message-template.service";
import * as sequenceService from "@/server/services/sequence.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

// --- Templates ---------------------------------------------------------------

export async function createTemplateAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();
  const name = String(formData.get("name") ?? "").trim();
  const channel = String(formData.get("channel") ?? "EMAIL") as MessageChannel;
  const body = String(formData.get("body") ?? "").trim();

  if (!name || !body) return { success: false, error: "Preencha nome e corpo da mensagem." };

  await templateService.createMessageTemplate(session.user.tenantId, {
    name,
    channel,
    subject: String(formData.get("subject") ?? "").trim() || undefined,
    body,
  });

  revalidatePath("/app/automations");
  return { success: true };
}

export async function deleteTemplateAction(id: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await templateService.deleteMessageTemplate(session.user.tenantId, id);
  revalidatePath("/app/automations");
  return { success: true };
}

// --- Sequências ---------------------------------------------------------------

export async function createSequenceAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();
  const name = String(formData.get("name") ?? "").trim();
  const trigger = String(formData.get("trigger") ?? "MANUAL") as SequenceTrigger;
  if (!name) return { success: false, error: "Dê um nome pra sequência." };

  const sequence = await sequenceService.createSequence(session.user.tenantId, name, trigger);

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.SEQUENCE_CREATED,
    targetType: "FollowUpSequence",
    targetId: sequence.id,
  });

  revalidatePath("/app/automations");
  return { success: true };
}

export async function toggleSequenceActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireTenantUser();
  await sequenceService.toggleSequenceActive(session.user.tenantId, id, isActive);
  revalidatePath("/app/automations");
  return { success: true };
}

export async function deleteSequenceAction(id: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await sequenceService.deleteSequence(session.user.tenantId, id);
  revalidatePath("/app/automations");
  return { success: true };
}

export async function addSequenceStepAction(sequenceId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();
  const channel = String(formData.get("channel") ?? "EMAIL") as MessageChannel;
  const templateId = String(formData.get("templateId") ?? "");
  const delayMinutes = Number(formData.get("delayMinutes") ?? 0);

  if (!templateId) return { success: false, error: "Escolha um modelo de mensagem." };

  await sequenceService.addSequenceStep(session.user.tenantId, sequenceId, {
    channel,
    templateId,
    delayMinutes: Number.isFinite(delayMinutes) ? Math.max(0, delayMinutes) : 0,
  });

  revalidatePath("/app/automations");
  return { success: true };
}

export async function removeSequenceStepAction(stepId: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await sequenceService.removeSequenceStep(session.user.tenantId, stepId);
  revalidatePath("/app/automations");
  return { success: true };
}
