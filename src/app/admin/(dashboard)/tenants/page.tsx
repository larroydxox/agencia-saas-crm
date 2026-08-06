import Link from "next/link";

import { listTenantsWithSummary } from "@/server/services/tenant.service";
import { listPlans } from "@/server/services/plan.service";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TenantStatusBadge } from "@/components/admin/tenant-status-badge";
import { TenantPlanSelect } from "@/components/admin/tenant-plan-select";
import { TenantRowActions } from "@/components/admin/tenant-row-actions";
import { CreateTenantDialog } from "@/components/admin/create-tenant-dialog";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminTenantsPage() {
  const [tenants, plans] = await Promise.all([listTenantsWithSummary(), listPlans()]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tenants</h1>
          <p className="text-sm text-muted-foreground">
            {tenants.length} cliente{tenants.length === 1 ? "" : "s"} cadastrado
            {tenants.length === 1 ? "" : "s"} na plataforma.
          </p>
        </div>
        <CreateTenantDialog plans={plans.filter((p) => p.isActive)} />
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Plano</TableHead>
                <TableHead>Usuários</TableHead>
                <TableHead>Leads</TableHead>
                <TableHead>Cadastrado em</TableHead>
                <TableHead>Último login</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-muted-foreground">
                    Nenhum tenant cadastrado ainda. Clique em &ldquo;Novo tenant&rdquo; pra começar.
                  </TableCell>
                </TableRow>
              )}
              {tenants.map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableCell>
                    <Link
                      href={`/admin/tenants/${tenant.id}`}
                      className="font-medium hover:underline"
                    >
                      {tenant.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">/{tenant.slug}</p>
                  </TableCell>
                  <TableCell>
                    <TenantStatusBadge status={tenant.status} />
                  </TableCell>
                  <TableCell>
                    <TenantPlanSelect
                      tenantId={tenant.id}
                      currentPlanId={tenant.planId}
                      plans={plans}
                    />
                  </TableCell>
                  <TableCell>{tenant._count.users}</TableCell>
                  <TableCell>{tenant._count.leads}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDateTime(tenant.createdAt)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {tenant.lastLoginAt ? formatDateTime(tenant.lastLoginAt) : "Nunca"}
                  </TableCell>
                  <TableCell>
                    <TenantRowActions tenant={tenant} />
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
