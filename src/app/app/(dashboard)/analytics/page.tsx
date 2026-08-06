import { TrendingUp, Users, Target, Trophy } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import {
  getLeadsByDay,
  getLeadsBySource,
  getFunnel,
  getConversionSummary,
} from "@/server/services/analytics.service";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LeadsByDayChart } from "@/components/analytics/leads-by-day-chart";
import { LeadsBySourceChart } from "@/components/analytics/leads-by-source-chart";
import { FunnelChart } from "@/components/analytics/funnel-chart";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const session = await requireTenantUser();
  const [byDay, bySource, funnel, conversion] = await Promise.all([
    getLeadsByDay(session.user.tenantId, 30),
    getLeadsBySource(session.user.tenantId),
    getFunnel(session.user.tenantId),
    getConversionSummary(session.user.tenantId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">Leads dos últimos 30 dias, origem e conversão.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Leads (total)" value={conversion.total} icon={Users} />
        <StatCard label="Fechados" value={conversion.won} icon={Trophy} accent="success" />
        <StatCard
          label="Taxa de conversão"
          value={`${conversion.conversionRate.toFixed(1)}%`}
          icon={TrendingUp}
          hint="fechados / total de leads"
        />
        <StatCard
          label="Taxa de vitória"
          value={`${conversion.winRateOfDecided.toFixed(1)}%`}
          icon={Target}
          hint="fechados / (fechados + perdidos)"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Leads por dia (últimos 30 dias)</CardTitle>
        </CardHeader>
        <CardContent>
          <LeadsByDayChart data={byDay} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Origem dos leads</CardTitle>
          </CardHeader>
          <CardContent>
            {bySource.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">Sem dados ainda.</p>
            ) : (
              <LeadsBySourceChart data={bySource} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Funil de conversão</CardTitle>
          </CardHeader>
          <CardContent>
            <FunnelChart data={funnel} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
