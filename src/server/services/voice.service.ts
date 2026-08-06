import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { prisma } from "@/lib/prisma";
import { dispatchMessage } from "@/server/services/messaging.service";
import * as leadService from "@/server/services/lead.service";

/**
 * Resposta automática a chamada perdida (Módulo 3 — VoiceProvider).
 *
 * TODO-INTEGRATION: pra funcionar de verdade com ligações reais:
 *   1. Compre um número Twilio com capacidade de voz (Console > Phone Numbers).
 *   2. Configure o webhook de voz do número pra apontar pra
 *      POST /api/webhooks/twilio/voice desse app (precisa de URL pública —
 *      use ngrok em dev: `ngrok http 3000`).
 *   3. No handler do webhook, detecte chamada não atendida
 *      (`CallStatus=no-answer` ou `busy`) e chame handleMissedCall() abaixo.
 *   4. Twilio também tem "Answering Rules"/Studio Flow pra fazer isso sem
 *      código, se preferir não mexer no webhook.
 * Custo aproximado: número Twilio ~US$1-2/mês + tarifa por minuto de voz
 * (varia por país, ~US$0.0085/min recebendo no Brasil).
 *
 * Sem número configurado, use o botão "Simular chamada perdida" no painel
 * de Integrações — dispara esse mesmo fluxo com dados de teste.
 */
export async function handleMissedCall(tenantId: string, fromNumber: string, toNumber: string) {
  const db = getTenantDb(tenantId);
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });

  let lead = await db.lead.findFirst({ where: { phone: fromNumber } });
  if (!lead) {
    lead = await leadService.createLead(tenantId, {
      name: `Chamada perdida (${fromNumber})`,
      phone: fromNumber,
      source: "manual",
    });
  }

  const responseBody = `Olá! Você ligou pra ${tenant?.name ?? "nós"} mas não conseguimos atender agora. Em breve retornamos — se preferir, responda esse SMS com sua dúvida.`;

  const { result } = await dispatchMessage(tenantId, {
    leadId: lead.id,
    channel: "SMS",
    to: fromNumber,
    body: responseBody,
  });

  return db.voiceCallLog.create({
    data: {
      tenantId,
      fromNumber,
      toNumber,
      status: "MISSED",
      autoResponseSent: result.success,
      autoResponseBody: responseBody,
      isSimulated: result.simulated,
    },
  });
}

export async function listVoiceCallLogs(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.voiceCallLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
}
