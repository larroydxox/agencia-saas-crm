/**
 * Interface do adapter de mensageria — o resto do sistema (automações,
 * reativação, inbox) só conhece essa interface, nunca fala direto com
 * Resend/Twilio. Trocar de provedor = trocar só o arquivo do adapter.
 */
export interface SendResult {
  success: boolean;
  /** true quando não havia credencial real configurada e a mensagem foi só simulada. */
  simulated: boolean;
  providerMessageId?: string;
  providerName: string;
  error?: string;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<SendResult>;
}

export interface SendSmsInput {
  to: string;
  body: string;
}

export interface SmsProvider {
  send(input: SendSmsInput): Promise<SendResult>;
}

export interface SendWhatsAppInput {
  to: string;
  body: string;
}

export interface WhatsAppProvider {
  send(input: SendWhatsAppInput): Promise<SendResult>;
}
