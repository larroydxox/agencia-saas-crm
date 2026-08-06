import { Users, Star, Inbox as InboxIcon, Globe } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { getTenantDb } from "@/server/db/tenant-db";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function TenantDashboardPage() {
  const session = await requireTenantUser();
  const db = getTenantDb(session.user.tenantId);

  const [leadsTotal, leadsNew, reviewsTotal, openAlerts, landingPages] = await Promise.all([
    db.lead.count(),
    db.lead.count({ where: { stage: "NEW" } }),
    db.review.count(),
    db.internalAlert.count({ where: { status: "OPEN" } }),
    db.landingPage.count({ where: { isPublished: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Olá, {session.user.name.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-muted-foreground">Aqui está um resumo do seu negócio.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Leads no funil" value={leadsTotal} icon={Users} hint={`${leadsNew} novos`} />
        <StatCard
          label="Alertas de reputação"
          value={openAlerts}
          icon={Star}
          accent={openAlerts > 0 ? "warning" : "default"}
        />
        <StatCard label="Reviews recebidas" value={reviewsTotal} icon={InboxIcon} />
        <StatCard label="Landing pages ativas" value={landingPages} icon={Globe} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Próximos passos</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          O painel completo (kanban de leads, inbox, automações, analytics) está em construção nos
          próximos módulos. Use o menu lateral pra navegar conforme cada área ficar pronta.
        </CardContent>
      </Card>
    </div>
  );
}
