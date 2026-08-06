// Sem "server-only": também é usado pelo worker standalone (tsx, fora do Next).
import type { EmailProvider, SendResult } from "@/server/adapters/messaging/types";

/**
 * Adapter de email — Resend (https://resend.com).
 *
 * TODO-INTEGRATION: pra sair do modo simulado:
 *   1. Crie uma conta em https://resend.com (free tier: 3.000 emails/mês,
 *      100/dia — suficiente pro MVP).
 *   2. Verifique um domínio próprio (Settings > Domains) — sem isso só dá
 *      pra enviar pro seu próprio email de cadastro.
 *   3. Gere uma API key em API Keys e coloque em RESEND_API_KEY no .env.
 *   4. Ajuste EMAIL_FROM no .env pro remetente que você verificou.
 * Custo aproximado: grátis até 3.000 emails/mês; planos pagos a partir de
 * US$20/mês pra volumes maiores.
 *
 * Sem a API key, todo envio cai automaticamente no modo simulado abaixo —
 * nada quebra, só fica registrado como "SIMULATED" no MessageLog.
 */
class ResendEmailProvider implements EmailProvider {
  async send(input: { to: string; subject: string; html: string }): Promise<SendResult> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || "Agência <onboarding@resend.dev>";

    if (!apiKey) {
      console.log(`[email:mock] Para: ${input.to} | Assunto: ${input.subject}`);
      return { success: true, simulated: true, providerName: "mock" };
    }

    try {
      // Import dinâmico: evita custo de bundle quando não configurado.
      const { Resend } = await import("resend");
      const resend = new Resend(apiKey);
      const result = await resend.emails.send({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      });

      if (result.error) {
        return {
          success: false,
          simulated: false,
          providerName: "resend",
          error: result.error.message,
        };
      }

      return {
        success: true,
        simulated: false,
        providerName: "resend",
        providerMessageId: result.data?.id,
      };
    } catch (error) {
      return {
        success: false,
        simulated: false,
        providerName: "resend",
        error: error instanceof Error ? error.message : "Erro desconhecido ao enviar email.",
      };
    }
  }
}

export const emailProvider = new ResendEmailProvider();
