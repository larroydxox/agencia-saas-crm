import Link from "next/link";
import { Mail, MessageSquare, Phone, Search, MapPin } from "lucide-react";

import { requireTenantAdmin } from "@/lib/session";
import { getGoogleBusinessSettings } from "@/server/services/google-business.service";
import { listVoiceCallLogs } from "@/server/services/voice.service";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { IntegrationStatusBadge } from "@/components/integrations/integration-status-badge";
import { GoogleBusinessForm } from "@/components/integrations/google-business-form";
import { SimulateCallButton } from "@/components/integrations/simulate-call-button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const session = await requireTenantAdmin();

  const [googleSettings, callLogs] = await Promise.all([
    getGoogleBusinessSettings(session.user.tenantId),
    listVoiceCallLogs(session.user.tenantId),
  ]);

  const emailConfigured = Boolean(process.env.RESEND_API_KEY);
  const smsConfigured = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_PHONE_NUMBER);
  const whatsappConfigured = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_WHATSAPP_NUMBER);
  const voiceConfigured = Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_VOICE_WEBHOOK_BASE_URL);
  const keywordConfigured = Boolean(process.env.KEYWORD_RESEARCH_API_KEY);

  const googleData = (googleSettings?.configJson as {
    profileUrl?: string;
    publicReviewUrl?: string;
    manualRating?: number;
    manualReviewCount?: number;
    notes?: string;
  }) ?? null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Integrações</h1>
        <p className="text-sm text-muted-foreground">
          Status dos provedores externos. Sem credencial real configurada, tudo funciona em modo
          simulado — nada quebra, só não sai de verdade. Detalhes de como conectar cada um em{" "}
          <code>INTEGRATIONS-TODO.md</code> na raiz do projeto.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Email (Resend)</p>
                <p className="text-xs text-muted-foreground">Follow-ups, reativação, respostas do inbox</p>
              </div>
            </div>
            <IntegrationStatusBadge configured={emailConfigured} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">SMS (Twilio)</p>
                <p className="text-xs text-muted-foreground">Follow-ups, reativação, resposta a chamada perdida</p>
              </div>
            </div>
            <IntegrationStatusBadge configured={smsConfigured} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">WhatsApp (Twilio)</p>
                <p className="text-xs text-muted-foreground">Follow-ups, reativação, inbox</p>
              </div>
            </div>
            <IntegrationStatusBadge configured={whatsappConfigured} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Voz / chamada perdida (Twilio)</p>
                <p className="text-xs text-muted-foreground">Resposta automática por SMS</p>
              </div>
            </div>
            <IntegrationStatusBadge configured={voiceConfigured} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Google Meu Negócio</p>
                <p className="text-xs text-muted-foreground">OAuth pendente de aprovação — modo manual abaixo</p>
              </div>
            </div>
            <IntegrationStatusBadge configured={googleSettings?.status === "CONFIGURED"} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between gap-3 p-4">
            <div className="flex items-center gap-3">
              <Search className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium">Pesquisa de palavras-chave</p>
                <p className="text-xs text-muted-foreground">
                  Disponível em <Link href="/app/seo" className="underline">SEO</Link>
                </p>
              </div>
            </div>
            <IntegrationStatusBadge configured={keywordConfigured} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Google Meu Negócio — dados manuais</CardTitle>
          <CardDescription>
            Enquanto a API oficial não está aprovada, cole aqui o link do perfil e da página de
            reviews. É esse link que o roteamento de feedback usa pra pedir avaliações públicas.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GoogleBusinessForm initial={googleData} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Resposta a chamada perdida</CardTitle>
            <CardDescription>
              Sem número Twilio configurado ainda, use o botão pra testar o fluxo completo.
            </CardDescription>
          </div>
          <SimulateCallButton />
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border p-0">
          {callLogs.length === 0 && (
            <p className="p-4 text-center text-sm text-muted-foreground">Nenhuma chamada registrada ainda.</p>
          )}
          {callLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between p-3 text-sm">
              <div>
                <p className="font-medium">{log.fromNumber}</p>
                <p className="text-xs text-muted-foreground">{log.autoResponseBody}</p>
              </div>
              <div className="flex items-center gap-2">
                {log.isSimulated && <Badge variant="secondary">Simulado</Badge>}
                <span className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
