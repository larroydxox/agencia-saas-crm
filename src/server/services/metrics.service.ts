import "server-only";

import { prisma } from "@/lib/prisma";
import { INTERVAL_MONTHS } from "@/server/services/plan.service";

function startOfMonth(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

/** Métricas agregadas de toda a plataforma — usadas no dashboard do super admin. */
export async function getPlatformOverview() {
  const monthStart = startOfMonth();

  const [
    totalTenants,
    activeTenants,
    trialTenants,
    suspendedTenants,
    leadsThisMonth,
    leadsAllTime,
    messagesThisMonth,
    reviewsThisMonth,
    activeTenantsWithPlan,
    recentAuditLogs,
    recentTenants,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: "ACTIVE" } }),
    prisma.tenant.count({ where: { status: "TRIAL" } }),
    prisma.tenant.count({ where: { status: "SUSPENDED" } }),
    prisma.lead.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.lead.count(),
    prisma.messageLog.count({
      where: { createdAt: { gte: monthStart }, status: { in: ["SENT", "SIMULATED", "DELIVERED"] } },
    }),
    prisma.review.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.tenant.findMany({
      where: { status: "ACTIVE", planId: { not: null } },
      select: { plan: { select: { priceCents: true, interval: true } } },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { tenant: { select: { name: true, slug: true } } },
    }),
    prisma.tenant.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
  ]);

  const mrrCents = activeTenantsWithPlan.reduce((sum, t) => {
    if (!t.plan) return sum;
    return sum + t.plan.priceCents / INTERVAL_MONTHS[t.plan.interval];
  }, 0);

  return {
    totalTenants,
    activeTenants,
    trialTenants,
    suspendedTenants,
    leadsThisMonth,
    leadsAllTime,
    messagesThisMonth,
    reviewsThisMonth,
    mrrCents: Math.round(mrrCents),
    recentAuditLogs,
    recentTenants,
  };
}

/** Métricas de um tenant específico — usadas na tela de detalhe do super admin. */
export async function getTenantUsageMetrics(tenantId: string) {
  const monthStart = startOfMonth();

  const [
    leadsThisMonth,
    leadsTotal,
    leadsByStage,
    messagesThisMonth,
    messagesByChannel,
    reviewsTotal,
    openAlerts,
    landingPageStats,
    activeSequences,
    digitalCardsCount,
    usersCount,
  ] = await Promise.all([
    prisma.lead.count({ where: { tenantId, createdAt: { gte: monthStart } } }),
    prisma.lead.count({ where: { tenantId } }),
    prisma.lead.groupBy({ by: ["stage"], where: { tenantId }, _count: true }),
    prisma.messageLog.count({ where: { tenantId, createdAt: { gte: monthStart } } }),
    prisma.messageLog.groupBy({ by: ["channel"], where: { tenantId }, _count: true }),
    prisma.review.count({ where: { tenantId } }),
    prisma.internalAlert.count({ where: { tenantId, status: "OPEN" } }),
    prisma.landingPage.aggregate({
      where: { tenantId },
      _sum: { viewsCount: true, submitCount: true },
      _count: true,
    }),
    prisma.followUpSequence.count({ where: { tenantId, isActive: true } }),
    prisma.digitalCard.count({ where: { tenantId } }),
    prisma.user.count({ where: { tenantId } }),
  ]);

  return {
    leadsThisMonth,
    leadsTotal,
    leadsByStage,
    messagesThisMonth,
    messagesByChannel,
    reviewsTotal,
    openAlerts,
    landingPageViews: landingPageStats._sum.viewsCount ?? 0,
    landingPageSubmits: landingPageStats._sum.submitCount ?? 0,
    landingPageCount: landingPageStats._count,
    activeSequences,
    digitalCardsCount,
    usersCount,
  };
}
