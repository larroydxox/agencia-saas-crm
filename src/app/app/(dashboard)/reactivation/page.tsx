import { requireTenantUser } from "@/lib/session";
import { listCampaigns } from "@/server/services/reactivation.service";
import { listMessageTemplates } from "@/server/services/message-template.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RunCampaignForm } from "@/components/reactivation/run-campaign-form";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CHANNEL_LABELS: Record<string, string> = { EMAIL: "Email", SMS: "SMS", WHATSAPP: "WhatsApp" };
const STATUS_VARIANT: Record<string, "secondary" | "warning" | "success"> = {
  DRAFT: "secondary",
  RUNNING: "warning",
  COMPLETED: "success",
};

export default async function ReactivationPage() {
  const session = await requireTenantUser();
  const [campaigns, templates] = await Promise.all([
    listCampaigns(session.user.tenantId),
    listMessageTemplates(session.user.tenantId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reativação de clientes</h1>
        <p className="text-sm text-muted-foreground">
          Encontre leads/clientes parados há X dias e dispare uma campanha de reengajamento.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        <RunCampaignForm templates={templates} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Histórico de campanhas</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Canal</TableHead>
                  <TableHead>Inatividade</TableHead>
                  <TableHead>Alcançados</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Quando</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {campaigns.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      Nenhuma campanha disparada ainda.
                    </TableCell>
                  </TableRow>
                )}
                {campaigns.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>{CHANNEL_LABELS[c.channel] ?? c.channel}</TableCell>
                    <TableCell>{c.inactiveDaysThreshold}+ dias</TableCell>
                    <TableCell>{c.leadsTargetedCount}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[c.status]}>{c.status}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.executedAt ? formatDateTime(c.executedAt) : "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
