"use server";

import { revalidatePath } from "next/cache";
import type { MessageChannel } from "@prisma/client";

import { requireTenantUser } from "@/lib/session";
import * as reactivationService from "@/server/services/reactivation.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function previewInactiveLeadsAction(
  days: number,
): Promise<ActionResult<{ count: number }>> {
  const session = await requireTenantUser();
  const leads = await reactivationService.previewInactiveLeads(session.user.tenantId, days);
  return { success: true, data: { count: leads.length } };
}

export async function runReactivationCampaignAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();

  const name = String(formData.get("name") ?? "").trim();
  const inactiveDaysThreshold = Number(formData.get("inactiveDaysThreshold") ?? 30);
  const channel = String(formData.get("channel") ?? "EMAIL") as MessageChannel;
  const templateId = String(formData.get("templateId") ?? "");

  if (!name || !templateId) {
    return { success: false, error: "Preencha o nome da campanha e escolha um modelo." };
  }

  const { campaign, targeted } = await reactivationService.runReactivationCampaign(session.user.tenantId, {
    name,
    inactiveDaysThreshold,
    channel,
    templateId,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.CAMPAIGN_EXECUTED,
    targetType: "ReactivationCampaign",
    targetId: campaign.id,
    metadata: { targeted },
  });

  revalidatePath("/app/reactivation");
  return { success: true };
}
