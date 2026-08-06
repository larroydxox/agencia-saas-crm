import "server-only";

import type { MessageChannel } from "@prisma/client";
import { getTenantDb } from "@/server/db/tenant-db";

export async function listMessageTemplates(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.messageTemplate.findMany({ orderBy: { createdAt: "desc" } });
}

export interface CreateTemplateInput {
  name: string;
  channel: MessageChannel;
  subject?: string;
  body: string;
}

export async function createMessageTemplate(tenantId: string, input: CreateTemplateInput) {
  const db = getTenantDb(tenantId);
  return db.messageTemplate.create({
    data: { tenantId, name: input.name, channel: input.channel, subject: input.subject, body: input.body },
  });
}

export async function deleteMessageTemplate(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.messageTemplate.delete({ where: { id } });
}
