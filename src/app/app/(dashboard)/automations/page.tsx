import { requireTenantUser } from "@/lib/session";
import { listSequences } from "@/server/services/sequence.service";
import { listMessageTemplates } from "@/server/services/message-template.service";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CreateSequenceDialog } from "@/components/automations/create-sequence-dialog";
import { CreateTemplateDialog } from "@/components/automations/create-template-dialog";
import { SequenceStepsDialog } from "@/components/automations/sequence-steps-dialog";
import { SequenceRowActions } from "@/components/automations/sequence-row-actions";
import { DeleteTemplateButton } from "@/components/automations/delete-template-button";

export const dynamic = "force-dynamic";

const TRIGGER_LABELS: Record<string, string> = {
  LEAD_CREATED: "Lead criado",
  STAGE_CHANGED: "Estágio mudou",
  MANUAL: "Manual",
  INACTIVITY: "Inatividade",
};

const CHANNEL_LABELS: Record<string, string> = { EMAIL: "Email", SMS: "SMS", WHATSAPP: "WhatsApp" };

export default async function AutomationsPage() {
  const session = await requireTenantUser();
  const [sequences, templates] = await Promise.all([
    listSequences(session.user.tenantId),
    listMessageTemplates(session.user.tenantId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Automações</h1>
        <p className="text-sm text-muted-foreground">
          Sequências de follow-up disparadas automaticamente e modelos de mensagem reutilizáveis.
        </p>
      </div>

      <Tabs defaultValue="sequences">
        <TabsList>
          <TabsTrigger value="sequences">Sequências ({sequences.length})</TabsTrigger>
          <TabsTrigger value="templates">Modelos de mensagem ({templates.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="sequences" className="flex flex-col gap-3">
          <div className="flex justify-end">
            <CreateSequenceDialog />
          </div>
          {sequences.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Nenhuma sequência ainda. Crie uma e adicione passos (mensagens agendadas).
              </CardContent>
            </Card>
          )}
          {sequences.map((seq) => (
            <Card key={seq.id}>
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{seq.name}</p>
                    <Badge variant="outline">{TRIGGER_LABELS[seq.trigger] ?? seq.trigger}</Badge>
                    {!seq.isActive && <Badge variant="secondary">Inativa</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {seq._count.enrollments} lead{seq._count.enrollments === 1 ? "" : "s"} inscritos
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <SequenceStepsDialog
                    sequenceId={seq.id}
                    sequenceName={seq.name}
                    steps={seq.steps}
                    templates={templates}
                  />
                  <SequenceRowActions id={seq.id} isActive={seq.isActive} />
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="templates" className="flex flex-col gap-3">
          <div className="flex justify-end">
            <CreateTemplateDialog />
          </div>
          {templates.length === 0 && (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Nenhum modelo ainda.
              </CardContent>
            </Card>
          )}
          {templates.map((t) => (
            <Card key={t.id}>
              <CardContent className="flex items-start justify-between gap-4 p-4">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{t.name}</p>
                    <Badge variant="outline">{CHANNEL_LABELS[t.channel] ?? t.channel}</Badge>
                  </div>
                  {t.subject && <p className="text-sm text-muted-foreground">Assunto: {t.subject}</p>}
                  <p className="max-w-lg truncate text-sm text-muted-foreground">{t.body}</p>
                </div>
                <DeleteTemplateButton id={t.id} />
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
