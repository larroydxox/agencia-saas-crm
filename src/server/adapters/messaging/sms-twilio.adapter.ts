// Sem "server-only": também é usado pelo worker standalone (tsx, fora do Next).
import type { SmsProvider, WhatsAppProvider, SendResult } from "@/server/adapters/messaging/types";

/**
 * Adapter de SMS/WhatsApp — Twilio (https://www.twilio.com).
 *
 * TODO-INTEGRATION: pra sair do modo simulado:
 *   SMS:
 *   1. Crie conta em https://www.twilio.com/try-twilio (ganha crédito de
 *      teste grátis).
 *   2. Compre um número de telefone com capacidade SMS (Phone Numbers >
 *      Buy a number) — custo aproximado US$1-2/mês + ~US$0.0079/SMS (varia
 *      por país).
 *   3. Pegue Account SID e Auth Token no Console Dashboard.
 *   4. Preencha TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
 *      no .env.
 *
 *   WhatsApp (Business API via Twilio):
 *   1. Ative o Twilio WhatsApp Sandbox (dev/teste, grátis) ou solicite
 *      acesso ao WhatsApp Business Profile (produção — precisa de
 *      aprovação do Meta, pode levar alguns dias, requer CNPJ verificado).
 *   2. Preencha TWILIO_WHATSAPP_NUMBER no .env (formato "whatsapp:+55...").
 *   Custo aproximado: varia por categoria de conversa, ~US$0.005-0.08 por
 *   mensagem dependendo do país/categoria.
 *
 * Sem essas credenciais, todo envio cai automaticamente no modo simulado —
 * a mensagem é registrada no banco (MessageLog) e aparece no painel como
 * "enviado (simulado)", sem custo e sem quebrar o fluxo.
 */
class TwilioMessagingProvider implements SmsProvider, WhatsAppProvider {
  private isConfigured(): boolean {
    return Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);
  }

  private async sendVia(from: string | undefined, to: string, body: string): Promise<SendResult> {
    if (!this.isConfigured() || !from) {
      console.log(`[sms/whatsapp:mock] Para: ${to} | ${body}`);
      return { success: true, simulated: true, providerName: "mock" };
    }

    try {
      const twilio = (await import("twilio")).default;
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      const message = await client.messages.create({ from, to, body });
      return {
        success: true,
        simulated: false,
        providerName: "twilio",
        providerMessageId: message.sid,
      };
    } catch (error) {
      return {
        success: false,
        simulated: false,
        providerName: "twilio",
        error: error instanceof Error ? error.message : "Erro desconhecido ao enviar mensagem.",
      };
    }
  }

  async send(input: { to: string; body: string }): Promise<SendResult> {
    return this.sendVia(process.env.TWILIO_PHONE_NUMBER, input.to, input.body);
  }

  async sendWhatsApp(input: { to: string; body: string }): Promise<SendResult> {
    const from = process.env.TWILIO_WHATSAPP_NUMBER;
    return this.sendVia(from, `whatsapp:${input.to}`, input.body);
  }
}

const provider = new TwilioMessagingProvider();

export const smsProvider: SmsProvider = { send: (input) => provider.send(input) };
export const whatsAppProvider: WhatsAppProvider = {
  send: (input) => provider.sendWhatsApp(input),
};
