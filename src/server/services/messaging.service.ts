// Nota: NÃO importa "server-only" de propósito — este módulo é usado tanto
// pelas Server Actions do Next.js quanto pelo worker standalone do BullMQ
// (src/server/queue/worker.ts, rodado via `tsx`, fora do Next). O pacote
// "server-only" sempre lança erro fora do pipeline de bundling do Next,
// então quebraria o worker. A garantia de "isso não roda no client" aqui
// vem só de nunca ser importado por um componente Client.

import type { ConversationChannel, MessageChannel } from "@prisma/client";

import { getTenantDb } from "@/server/db/tenant-db";
import { emailProvider } from "@/server/adapters/messaging/email-resend.adapter";
import { smsProvider, whatsAppProvider } from "@/server/adapters/messaging/sms-twilio.adapter";
import type { SendResult } from "@/server/adapters/messaging/types";

export interface DispatchMessageInput {
  leadId?: string;
  conversationId?: string;
  channel: MessageChannel;
  to: string;
  subject?: string;
  body: string;
}

const MESSAGE_TO_CONVERSATION_CHANNEL: Partial<Record<MessageChannel, ConversationChannel>> = {
  EMAIL: "EMAIL",
  SMS: "SMS",
  WHATSAPP: "WHATSAPP",
};

/**
 * Acha (ou cria) a conversa do lead nesse canal — é o que faz o Inbox
 * unificado funcionar: toda mensagem enviada/recebida por um lead cai na
 * mesma thread, sem precisar que quem chama dispatchMessage saiba disso.
 */
async function findOrCreateConversation(
  db: ReturnType<typeof getTenantDb>,
  tenantId: string,
  leadId: string,
  channel: MessageChannel,
) {
  const conversationChannel = MESSAGE_TO_CONVERSATION_CHANNEL[channel];
  if (!conversationChannel) return undefined;

  const existing = await db.conversation.findFirst({
    where: { leadId, channel: conversationChannel },
    orderBy: { lastMessageAt: "desc" },
  });

  if (existing) {
    await db.conversation.update({
      where: { id: existing.id },
      data: { lastMessageAt: new Date(), status: "OPEN" },
    });
    return existing;
  }

  return db.conversation.create({
    data: { tenantId, leadId, channel: conversationChannel, status: "OPEN" },
  });
}

/**
 * Ponto único de envio de mensagens (Módulo 3 — MessagingProvider). Sempre
 * grava um MessageLog, envie de verdade ou simule, então tanto o Inbox
 * quanto os relatórios enxergam tudo pelo mesmo lugar.
 */
export async function dispatchMessage(tenantId: string, input: DispatchMessageInput) {
  const db = getTenantDb(tenantId);

  let conversationId = input.conversationId;
  if (!conversationId && input.leadId) {
    const conversation = await findOrCreateConversation(db, tenantId, input.leadId, input.channel);
    conversationId = conversation?.id;
  }

  let result: SendResult;
  switch (input.channel) {
    case "EMAIL":
      result = await emailProvider.send({
        to: input.to,
        subject: input.subject ?? "Mensagem",
        html: input.body.replace(/\n/g, "<br/>"),
      });
      break;
    case "WHATSAPP":
      result = await whatsAppProvider.send({ to: input.to, body: input.body });
      break;
    case "SMS":
      result = await smsProvider.send({ to: input.to, body: input.body });
      break;
    default:
      result = { success: false, simulated: false, providerName: "unsupported", error: `Canal ${input.channel} não suporta envio direto.` };
  }

  const log = await db.messageLog.create({
    data: {
      tenantId,
      leadId: input.leadId,
      conversationId,
      channel: input.channel,
      direction: "OUTBOUND",
      toAddress: input.to,
      subject: input.subject,
      body: input.body,
      status: result.success ? (result.simulated ? "SIMULATED" : "SENT") : "FAILED",
      isSimulated: result.simulated,
      providerName: result.providerName,
      providerMessageId: result.providerMessageId,
      errorMessage: result.error,
      sentAt: result.success ? new Date() : null,
    },
  });

  if (input.leadId) {
    await db.leadActivity.create({
      data: {
        tenantId,
        leadId: input.leadId,
        type: input.channel === "EMAIL" ? "EMAIL_SENT" : "SMS_SENT",
        content: result.success
          ? `${input.channel} enviado${result.simulated ? " (simulado)" : ""}: "${input.subject ?? input.body.slice(0, 60)}"`
          : `Falha ao enviar ${input.channel}: ${result.error}`,
      },
    });
  }

  return { log, result };
}
