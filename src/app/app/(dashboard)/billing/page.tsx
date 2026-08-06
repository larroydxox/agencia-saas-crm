import { CreditCard, ExternalLink, CheckCircle2 } from "lucide-react";

import { requireTenantAdmin } from "@/lib/session";
import { getBillingSummary, listInvoices } from "@/server/services/billing.service";
import { isStripeConfigured } from "@/lib/stripe";
import { startCheckoutAction, openBillingPortalAction } from "@/server/actions/billing-actions";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TenantStatusBadge } from "@/components/admin/tenant-status-badge";
import { formatCurrencyBRL, formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Wrappers só pra casar o tipo de retorno esperado por `<form action>`
// (void) com nossas actions, que retornam ActionResult no caminho de erro
// (no caminho de sucesso elas nunca retornam — redirect() lança e interrompe).
async function checkoutFormAction() {
  "use server";
  await startCheckoutAction();
}

async function billingPortalFormAction() {
  "use server";
  await openBillingPortalAction();
}

const INTERVAL_LABELS: Record<string, string> = {
  MONTHLY: "/mês",
  QUARTERLY: "/trimestre",
  SEMIANNUAL: "/semestre",
  ANNUAL: "/ano",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: { success?: string; canceled?: string };
}) {
  const session = await requireTenantAdmin();
  const [summary, invoices] = await Promise.all([
    getBillingSummary(session.user.tenantId),
    listInvoices(session.user.tenantId),
  ]);

  const stripeReady = isStripeConfigured();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cobrança</h1>
        <p className="text-sm text-muted-foreground">Seu plano, pagamento e histórico de faturas.</p>
      </div>

      {searchParams.success && (
        <Card className="border-success/40 bg-success/5">
          <CardContent className="flex items-center gap-2 p-4 text-sm text-success">
            <CheckCircle2 className="h-4 w-4" /> Assinatura confirmada! Pode levar alguns segundos pra
            atualizar aqui.
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <CreditCard className="h-4 w-4" /> Plano atual
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold">{summary.plan?.name ?? "Sem plano atribuído"}</p>
              {summary.plan && (
                <p className="text-sm text-muted-foreground">
                  {formatCurrencyBRL(summary.plan.priceCents)}
                  {INTERVAL_LABELS[summary.plan.interval]}
                </p>
              )}
              {summary.planRenewsAt && (
                <p className="text-xs text-muted-foreground">
                  Renova em {formatDate(summary.planRenewsAt)}
                </p>
              )}
            </div>
            <TenantStatusBadge status={summary.status} />
          </div>

          {!stripeReady ? (
            <p className="rounded-md bg-muted/60 p-3 text-sm text-muted-foreground">
              O pagamento online ainda não está configurado pela agência (Stripe em modo de teste
              pendente). Fale direto com quem administra sua conta.
            </p>
          ) : summary.hasActiveSubscription ? (
            <form action={billingPortalFormAction}>
              <Button type="submit" variant="outline">
                Gerenciar pagamento <ExternalLink className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <form action={checkoutFormAction}>
              <Button type="submit" disabled={!summary.plan}>
                Assinar agora <ExternalLink className="h-4 w-4" />
              </Button>
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Faturas</CardTitle>
          <CardDescription>Histórico de cobranças (sincronizado via webhook do Stripe).</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-muted-foreground">
                    Nenhuma fatura ainda.
                  </TableCell>
                </TableRow>
              )}
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell>{formatDate(inv.createdAt)}</TableCell>
                  <TableCell>{formatCurrencyBRL(inv.amountCents)}</TableCell>
                  <TableCell>
                    <Badge variant={inv.status === "PAID" ? "success" : "secondary"}>{inv.status}</Badge>
                  </TableCell>
                  <TableCell>
                    {inv.hostedInvoiceUrl && (
                      <a
                        href={inv.hostedInvoiceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        Ver fatura
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
