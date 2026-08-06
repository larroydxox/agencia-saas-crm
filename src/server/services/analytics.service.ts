import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";

const SOURCE_LABELS: Record<string, string> = {
  manual: "Manual",
  landing_page: "Landing page",
  reactivation: "Reativação",
  inbox: "Inbox",
};

export async function getLeadsByDay(tenantId: string, days = 30) {
  const db = getTenantDb(tenantId);
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - (days - 1));

  const leads = await db.lead.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true },
  });

  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(d.getDate() + i);
    buckets.set(d.toISOString().slice(0, 10), 0);
  }
  for (const lead of leads) {
    const key = lead.createdAt.toISOString().slice(0, 10);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  return Array.from(buckets.entries()).map(([date, count]) => ({
    date,
    label: new Date(`${date}T00:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
    count,
  }));
}

export async function getLeadsBySource(tenantId: string) {
  const db = getTenantDb(tenantId);
  const groups = await db.lead.groupBy({ by: ["source"], _count: true });
  return groups
    .map((g) => ({ source: g.source, label: SOURCE_LABELS[g.source] ?? g.source, count: g._count }))
    .sort((a, b) => b.count - a.count);
}

export async function getFunnel(tenantId: string) {
  const db = getTenantDb(tenantId);
  const groups = await db.lead.groupBy({ by: ["stage"], _count: true });
  const order = ["NEW", "CONTACTED", "QUALIFIED", "WON", "LOST"];
  const map = new Map(groups.map((g) => [g.stage, g._count]));
  return order.map((stage) => ({ stage, count: map.get(stage as never) ?? 0 }));
}

export async function getConversionSummary(tenantId: string) {
  const db = getTenantDb(tenantId);
  const [total, won, lost] = await Promise.all([
    db.lead.count(),
    db.lead.count({ where: { stage: "WON" } }),
    db.lead.count({ where: { stage: "LOST" } }),
  ]);
  const decided = won + lost;
  return {
    total,
    won,
    lost,
    conversionRate: total > 0 ? (won / total) * 100 : 0,
    winRateOfDecided: decided > 0 ? (won / decided) * 100 : 0,
  };
}
