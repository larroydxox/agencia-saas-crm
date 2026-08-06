import { prisma } from "@/lib/prisma";
import { getTenantDb } from "@/server/db/tenant-db";
import { dispatchMessage } from "@/server/services/messaging.service";
import { renderTemplate } from "@/lib/template";
import type { ReactivationMessageJobData } from "@/server/queue/jobs";

export async function processReactivationMessageJob(data: ReactivationMessageJobData) {
  const { tenantId, leadId, channel, templateId } = data;
  const db = getTenantDb(tenantId);

  const [lead, template, tenant] = await Promise.all([
    db.lead.findUnique({ where: { id: leadId } }),
    db.messageTemplate.findUnique({ where: { id: templateId } }),
    prisma.tenant.findUnique({ where: { id: tenantId } }),
  ]);

  if (!lead || !template) return;

  const to = channel === "EMAIL" ? lead.email : lead.phone;
  if (!to) {
    console.log(`[worker] lead ${lead.id} sem contato pro canal ${channel} — reativação pulada.`);
    return;
  }

  const vars = { leadName: lead.name, tenantName: tenant?.name ?? "" };
  await dispatchMessage(tenantId, {
    leadId: lead.id,
    channel,
    to,
    subject: template.subject ? renderTemplate(template.subject, vars) : undefined,
    body: renderTemplate(template.body, vars),
  });
}
