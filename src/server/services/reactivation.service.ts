import "server-only";

import type { MessageChannel } from "@prisma/client";

import { getTenantDb } from "@/server/db/tenant-db";
import { listInactiveLeads } from "@/server/services/lead.service";
import { enqueueReactivationMessage } from "@/server/queue/jobs";

export async function previewInactiveLeads(tenantId: string, days: number) {
  return listInactiveLeads(tenantId, days);
}

export async function listCampaigns(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.reactivationCampaign.findMany({ orderBy: { createdAt: "desc" } });
}

export interface RunCampaignInput {
  name: string;
  inactiveDaysThreshold: number;
  channel: MessageChannel;
  templateId: string;
}

/**
 * Cria a campanha e enfileira uma mensagem por lead inativo encontrado.
 * O envio de fato acontece no worker (assíncrono) — aqui só disparamos.
 */
export async function runReactivationCampaign(tenantId: string, input: RunCampaignInput) {
  const db = getTenantDb(tenantId);
  const inactiveLeads = await listInactiveLeads(tenantId, input.inactiveDaysThreshold);

  const campaign = await db.reactivationCampaign.create({
    data: {
      tenantId,
      name: input.name,
      inactiveDaysThreshold: input.inactiveDaysThreshold,
      channel: input.channel,
      templateId: input.templateId,
      status: "RUNNING",
      leadsTargetedCount: inactiveLeads.length,
      executedAt: new Date(),
    },
  });

  let enqueued = 0;
  for (const lead of inactiveLeads) {
    try {
      await enqueueReactivationMessage({
        type: "reactivation-message",
        tenantId,
        leadId: lead.id,
        campaignId: campaign.id,
        channel: input.channel,
        templateId: input.templateId,
      });
      enqueued += 1;
    } catch (error) {
      console.error("[reactivation] falha ao enfileirar lead", lead.id, error);
    }
  }

  await db.reactivationCampaign.update({
    where: { id: campaign.id },
    data: { status: "COMPLETED" },
  });

  return { campaign, targeted: inactiveLeads.length, enqueued };
}
