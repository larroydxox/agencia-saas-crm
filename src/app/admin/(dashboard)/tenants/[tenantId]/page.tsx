import { notFound } from "next/navigation";
import { Users, MessagesSquare, Star, Rows3, IdCard } from "lucide-react";

import { getTenantDetail } from "@/server/services/tenant.service";
import { getTenantUsageMetrics } from "@/server/services/metrics.service";
import { listPlans } from "@/server/services/plan.service";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/shared/stat-card";
import { TenantStatusBadge } from "@/components/admin/tenant-status-badge";
import { TenantPlanSelect } from "@/components/admin/tenant-plan-select";
import { EditTenantDialog } from "@/components/admin/edit-tenant-dialog";
import { ResetTenantAdminPasswordButton } from "@/components/admin/reset-tenant-admin-password-button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function TenantDetailPage({ params }: { params: { tenantId: string } }) {
  const tenant = await getTenantDetail(params.tenantId);
  if (!tenant) notFound();

  const [metrics, plans, auditLogs] = await Promise.all([
    getTenantUsageMetrics(tenant.id),
    listPlans(),
    prisma.auditLog.findMany({
      where: { tenantId: tenant.id },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const stageLabels: Record<string, string> = {
    NEW: "Novo",
    CONTACTED: "Contatado",
    QUALIFIED: "Qualificado",
    WON: "Fechado",
    LOST: "Perdido",
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{tenant.name}</h1>
            <TenantStatusBadge status={tenant.status} />
          </div>
          <p className="text-sm text-muted-foreground">
            /{tenant.slug} · {tenant.industry ?? "Ramo não informado"} · cadastrado em{" "}
            {formatDateTime(tenant.createdAt)}
          </p>
          {tenant.status === "SUSPENDED" && tenant.suspendedReason && (
            <p className="mt-1 text-sm text-destructive">Motivo: {tenant.suspendedReason}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <TenantPlanSelect tenantId={tenant.id} currentPlanId={tenant.planId} plans={plans} />
          <EditTenantDialog
            tenant={{
              id: tenant.id,
              name: tenant.name,
              industry: tenant.industry,
              phone: tenant.phone,
              email: tenant.email,
              address: tenant.address,
              primaryColor: tenant.primaryColor,
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Leads no mês" value={metrics.leadsThisMonth} icon={Users} hint={`${metrics.leadsTotal} no total`} />
        <StatCard label="Mensagens no mês" value={metrics.messagesThisMonth} icon={MessagesSquare} />
        <StatCard label="Reviews" value={metrics.reviewsTotal} icon={Star} hint={`${metrics.openAlerts} alertas abertos`} accent={metrics.openAlerts > 0 ? "warning" : "default"} />
        <StatCard label="Cartões digitais" value={metrics.digitalCardsCount} icon={IdCard} hint={`${metrics.activeSequences} automações ativas`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Rows3 className="h-4 w-4" /> Pipeline de leads
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {metrics.leadsByStage.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum lead ainda.</p>
            )}
            {metrics.leadsByStage.map((g) => (
              <div key={g.stage} className="flex items-center justify-between text-sm">
                <span>{stageLabels[g.stage] ?? g.stage}</span>
                <Badge variant="secondary">{g._count}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Landing pages</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Páginas publicadas</span>
              <span className="font-medium">{metrics.landingPageCount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Visualizações</span>
              <span className="font-medium">{metrics.landingPageViews}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Formulários enviados</span>
              <span className="font-medium">{metrics.landingPageSubmits}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Taxa de conversão</span>
              <span className="font-medium">
                {metrics.landingPageViews > 0
                  ? `${((metrics.landingPageSubmits / metrics.landingPageViews) * 100).toFixed(1)}%`
                  : "—"}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Usuários ({tenant.users.length})</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col divide-y divide-border">
          {tenant.users.map((user) => (
            <div key={user.id} className="flex items-center justify-between py-2.5 text-sm">
              <div>
                <p className="font-medium">
                  {user.name}{" "}
                  <Badge variant="outline" className="ml-1 align-middle text-[10px]">
                    {user.role === "TENANT_ADMIN" ? "Admin" : "Equipe"}
                  </Badge>
                </p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">
                  {user.lastLoginAt ? `último login ${formatDateTime(user.lastLoginAt)}` : "nunca logou"}
                </span>
                {user.role === "TENANT_ADMIN" && (
                  <ResetTenantAdminPasswordButton
                    tenantId={tenant.id}
                    userId={user.id}
                    userEmail={user.email}
                  />
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Auditoria deste tenant</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {auditLogs.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma atividade registrada ainda.</p>
          )}
          {auditLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between text-sm">
              <span>
                <span className="font-medium">{log.action}</span>{" "}
                <span className="text-muted-foreground">por {log.actorLabel ?? "sistema"}</span>
              </span>
              <span className="text-xs text-muted-foreground">{formatDateTime(log.createdAt)}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
