// Nota: NÃO importa "server-only" de propósito — este módulo é usado tanto
// pelas Server Actions do Next.js quanto pelo worker standalone do BullMQ
// (src/server/queue/worker.ts, rodado via `tsx`, fora do Next). O pacote
// "server-only" sempre lança erro fora do pipeline de bundling do Next,
// então quebraria o worker. A garantia de "isso não roda no client" aqui
// vem só de nunca ser importado por um componente Client.

import type { MessageChannel } from "@prisma/client";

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

/**
 * Ponto único de envio de mensagens (Módulo 3 — MessagingProvider). Sempre
 * grava um MessageLog, envie de verdade ou simule, então tanto o Inbox
 * quanto os relatórios enxergam tudo pelo mesmo lugar.
 */
export async function dispatchMessage(tenantId: string, input: DispatchMessageInput) {
  const db = getTenantDb(tenantId);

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
      conversationId: input.conversationId,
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
