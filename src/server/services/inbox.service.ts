import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { dispatchMessage } from "@/server/services/messaging.service";
import type { MessageChannel } from "@prisma/client";

export async function listConversations(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.conversation.findMany({
    include: {
      lead: { select: { id: true, name: true, email: true, phone: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { lastMessageAt: "desc" },
  });
}

export async function getConversationDetail(tenantId: string, id: string) {
  const db = getTenantDb(tenantId);
  return db.conversation.findUnique({
    where: { id },
    include: {
      lead: true,
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function toggleConversationStatus(tenantId: string, id: string, status: "OPEN" | "CLOSED") {
  const db = getTenantDb(tenantId);
  return db.conversation.update({ where: { id }, data: { status } });
}

/** Responde uma conversa — descobre o canal/contato certo a partir da própria conversa. */
export async function sendReply(tenantId: string, conversationId: string, body: string) {
  const db = getTenantDb(tenantId);
  const conversation = await db.conversation.findUnique({
    where: { id: conversationId },
    include: { lead: true },
  });
  if (!conversation || !conversation.lead) {
    throw new Error("Conversa não encontrada.");
  }

  // Formulário do site não tem canal de resposta direta embutido — a
  // resposta sai por email (se o lead tiver email cadastrado).
  const channel: MessageChannel = conversation.channel === "WEBSITE_FORM" ? "EMAIL" : (conversation.channel as MessageChannel);
  const to = channel === "EMAIL" ? conversation.lead.email : conversation.lead.phone;

  if (!to) {
    throw new Error(`Lead não tem contato cadastrado pro canal ${channel}.`);
  }

  return dispatchMessage(tenantId, {
    leadId: conversation.leadId ?? undefined,
    conversationId: conversation.id,
    channel,
    to,
    subject: conversation.subject ?? undefined,
    body,
  });
}
