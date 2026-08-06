import { listPlans } from "@/server/services/plan.service";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreatePlanDialog } from "@/components/admin/create-plan-dialog";
import { PlanActiveSwitch } from "@/components/admin/plan-active-switch";
import { formatCurrencyBRL } from "@/lib/utils";

export const dynamic = "force-dynamic";

const INTERVAL_LABELS: Record<string, string> = {
  MONTHLY: "Mensal",
  QUARTERLY: "Trimestral",
  SEMIANNUAL: "Semestral",
  ANNUAL: "Anual",
};

export default async function AdminPlansPage() {
  const plans = await listPlans();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Planos</h1>
          <p className="text-sm text-muted-foreground">
            Planos disponíveis pra atribuir aos tenants. Preços em modo teste do Stripe — ver
            INTEGRATIONS-TODO.md.
          </p>
        </div>
        <CreatePlanDialog />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Intervalo</TableHead>
                <TableHead>Preço</TableHead>
                <TableHead>Tenants</TableHead>
                <TableHead>Limites</TableHead>
                <TableHead>Stripe Price ID</TableHead>
                <TableHead>Ativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-medium">{plan.name}</TableCell>
                  <TableCell>{INTERVAL_LABELS[plan.interval]}</TableCell>
                  <TableCell>{formatCurrencyBRL(plan.priceCents)}</TableCell>
                  <TableCell>{plan._count.tenants}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {plan.maxUsers} usuários · {plan.maxLeadsPerMo} leads/mês · {plan.maxSmsPerMo} SMS/mês
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {plan.stripePriceId ?? (
                      <span className="italic">
                        não configurado{" "}
                        <span title="TODO-INTEGRATION: crie o Price no Stripe Dashboard (modo teste) e cole o ID aqui.">
                          ⓘ
                        </span>
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <PlanActiveSwitch planId={plan.id} isActive={plan.isActive} />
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
