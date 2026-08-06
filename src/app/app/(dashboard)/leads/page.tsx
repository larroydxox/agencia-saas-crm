import type { LeadStage } from "@prisma/client";

import { requireTenantUser } from "@/lib/session";
import { listLeadsForKanban, STAGE_ORDER } from "@/server/services/lead.service";
import { getTenantDb } from "@/server/db/tenant-db";
import { KanbanBoard } from "@/components/leads/kanban-board";
import { CreateLeadDialog } from "@/components/leads/create-lead-dialog";
import type { KanbanLead } from "@/components/leads/kanban-card";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const session = await requireTenantUser();
  const [columnsMap, members] = await Promise.all([
    listLeadsForKanban(session.user.tenantId),
    getTenantDb(session.user.tenantId).user.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const columns = Object.fromEntries(
    STAGE_ORDER.map((s) => [s, columnsMap.get(s) ?? []]),
  ) as unknown as Record<LeadStage, KanbanLead[]>;

  const totalLeads = STAGE_ORDER.reduce((sum, s) => sum + columns[s].length, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground">
            {totalLeads} lead{totalLeads === 1 ? "" : "s"} no funil. Arraste os cartões entre as
            colunas pra mudar o estágio.
          </p>
        </div>
        <CreateLeadDialog />
      </div>

      <KanbanBoard initialColumns={columns} members={members} />
    </div>
  );
}
