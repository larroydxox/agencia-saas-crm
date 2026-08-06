import { NextResponse, type NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import * as leadService from "@/server/services/lead.service";

/**
 * Webhook de SMS/WhatsApp inbound do Twilio — TODO-INTEGRATION: configure a
 * URL pública desse endpoint em "A message comes in" (Console > Phone
 * Numbers > seu número > Messaging Configuration), ou no WhatsApp Sandbox.
 * Sem isso, respostas do cliente por SMS/WhatsApp não chegam no Inbox
 * automaticamente (o envio funciona, o recebimento precisa desse webhook).
 */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const from = String(form.get("From") ?? "").replace("whatsapp:", "");
  const to = String(form.get("To") ?? "");
  const body = String(form.get("Body") ?? "");
  const isWhatsApp = String(form.get("From") ?? "").startsWith("whatsapp:");

  if (from && body) {
    const provider = isWhatsApp ? "WHATSAPP_TWILIO" : "SMS_TWILIO";
    const setting = await prisma.tenantIntegrationSetting.findFirst({
      where: { provider, configJson: { path: ["phoneNumber"], equals: to } },
    });

    if (setting) {
      const tenantId = setting.tenantId;
      let lead = await prisma.lead.findFirst({ where: { tenantId, phone: from } });
      if (!lead) {
        lead = await leadService.createLead(tenantId, {
          name: `${isWhatsApp ? "WhatsApp" : "SMS"} de ${from}`,
          phone: from,
          source: "manual",
        });
      }

      const channel = isWhatsApp ? "WHATSAPP" : "SMS";
      let conversation = await prisma.conversation.findFirst({
        where: { tenantId, leadId: lead.id, channel },
      });
      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: { tenantId, leadId: lead.id, channel, status: "OPEN" },
        });
      } else {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: { lastMessageAt: new Date(), status: "OPEN" },
        });
      }

      await prisma.messageLog.create({
        data: {
          tenantId,
          leadId: lead.id,
          conversationId: conversation.id,
          channel,
          direction: "INBOUND",
          fromAddress: from,
          body,
          status: "RECEIVED",
        },
      });
    } else {
      console.warn(`[webhook:twilio:sms] nenhum tenant configurado pro número ${to}`);
    }
  }

  return new NextResponse("<Response></Response>", { headers: { "Content-Type": "text/xml" } });
}
