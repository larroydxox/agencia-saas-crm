import Link from "next/link";
import { Building2, Users, MessageSquare, DollarSign, ArrowRight } from "lucide-react";

import { getPlatformOverview } from "@/server/services/metrics.service";
import { StatCard } from "@/components/shared/stat-card";
import { TenantStatusBadge } from "@/components/admin/tenant-status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatCurrencyBRL, formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const overview = await getPlatformOverview();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Visão geral de todos os tenants cadastrados na plataforma.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="MRR estimado"
          value={formatCurrencyBRL(overview.mrrCents)}
          icon={DollarSign}
          accent="success"
          hint={`${overview.activeTenants} tenants ativos`}
        />
        <StatCard
          label="Total de tenants"
          value={overview.totalTenants}
          icon={Building2}
          hint={`${overview.trialTenants} em trial · ${overview.suspendedTenants} suspensos`}
        />
        <StatCard
          label="Leads no mês"
          value={overview.leadsThisMonth}
          icon={Users}
          hint={`${overview.leadsAllTime} no total`}
        />
        <StatCard
          label="Mensagens no mês"
          value={overview.messagesThisMonth}
          icon={MessageSquare}
          hint={`${overview.reviewsThisMonth} reviews no mês`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Tenants recentes</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/tenants">
                Ver todos <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {overview.recentTenants.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhum tenant cadastrado ainda.</p>
            )}
            {overview.recentTenants.map((t) => (
              <Link
                key={t.id}
                href={`/admin/tenants/${t.id}`}
                className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm transition-colors hover:bg-accent"
              >
                <div>
                  <p className="font-medium">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Cadastrado em {formatDateTime(t.createdAt)}
                  </p>
                </div>
                <TenantStatusBadge status={t.status} />
              </Link>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Atividade recente (auditoria)</CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/audit-logs">
                Ver tudo <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {overview.recentAuditLogs.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma atividade registrada ainda.</p>
            )}
            {overview.recentAuditLogs.map((log) => (
              <div key={log.id} className="flex items-start justify-between gap-3 text-sm">
                <div>
                  <p className="font-medium">{log.action}</p>
                  <p className="text-xs text-muted-foreground">
                    {log.actorLabel ?? "sistema"} {log.tenant ? `· ${log.tenant.name}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(log.createdAt)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
