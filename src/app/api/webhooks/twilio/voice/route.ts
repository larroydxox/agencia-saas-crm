import { NextResponse, type NextRequest } from "next/server";

import { prisma } from "@/lib/prisma";
import { handleMissedCall } from "@/server/services/voice.service";

/**
 * Webhook de voz do Twilio — TODO-INTEGRATION (ver comentário completo em
 * src/server/services/voice.service.ts). Configure a URL pública desse
 * endpoint como "A call comes in" webhook do seu número Twilio (Console >
 * Phone Numbers > seu número > Voice Configuration).
 *
 * Achamos o tenant dono do número via TenantIntegrationSetting
 * (provider=VOICE_TWILIO, configJson.phoneNumber = número "To" da ligação).
 */
export async function POST(req: NextRequest) {
  const form = await req.formData();
  const from = String(form.get("From") ?? "");
  const to = String(form.get("To") ?? "");
  const callStatus = String(form.get("CallStatus") ?? "");

  if (from && to && (callStatus === "no-answer" || callStatus === "busy" || callStatus === "failed")) {
    const setting = await prisma.tenantIntegrationSetting.findFirst({
      where: {
        provider: "VOICE_TWILIO",
        configJson: { path: ["phoneNumber"], equals: to },
      },
    });

    if (setting) {
      await handleMissedCall(setting.tenantId, from, to).catch((error) => {
        console.error("[webhook:twilio:voice] falha ao processar chamada perdida:", error);
      });
    } else {
      console.warn(`[webhook:twilio:voice] nenhum tenant configurado pro número ${to}`);
    }
  }

  // TwiML vazio — customize aqui se quiser tocar uma mensagem de voz também
  // (ex: <Say>Deixe seu recado após o sinal.</Say><Record/>).
  return new NextResponse("<Response></Response>", {
    headers: { "Content-Type": "text/xml" },
  });
}
