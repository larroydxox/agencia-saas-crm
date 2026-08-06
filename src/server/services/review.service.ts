import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";

export interface CreateReviewInput {
  customerName: string;
  customerContact?: string;
  rating: number; // 1 a 5
  comment?: string;
  leadId?: string;
}

/**
 * Roteamento inteligente de feedback (Módulo 2 item 4):
 *   nota >= 4  -> pede review público (usa o link do Google Business se
 *                 já estiver configurado em Integrações; senão fica pendente)
 *   nota <= 3  -> cria alerta interno pro dono resolver antes que vire uma
 *                 review ruim publicada
 */
export async function createReview(tenantId: string, input: CreateReviewInput) {
  const db = getTenantDb(tenantId);

  const isPositive = input.rating >= 4;

  let publicReviewUrl: string | null = null;
  if (isPositive) {
    const googleSetting = await db.tenantIntegrationSetting.findUnique({
      where: { tenantId_provider: { tenantId, provider: "GOOGLE_BUSINESS" } },
    });
    const configured = googleSetting?.configJson as { publicReviewUrl?: string } | undefined;
    publicReviewUrl = configured?.publicReviewUrl ?? null;
    // TODO-INTEGRATION: quando o adapter GoogleBusinessProvider (Módulo 3)
    // tiver OAuth real, dá pra gerar esse link automaticamente pela API do
    // Google Business Profile em vez de depender do campo colado manualmente.
  }

  const review = await db.review.create({
    data: {
      tenantId,
      customerName: input.customerName,
      customerContact: input.customerContact,
      rating: input.rating,
      comment: input.comment,
      leadId: input.leadId,
      source: "MANUAL",
      routing: isPositive ? "PUBLIC_REQUESTED" : "INTERNAL_ALERT",
      publicReviewUrl,
    },
  });

  if (!isPositive) {
    await db.internalAlert.create({
      data: { tenantId, reviewId: review.id, status: "OPEN" },
    });
  }

  return review;
}

export async function listReviews(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.review.findMany({
    orderBy: { createdAt: "desc" },
    include: { internalAlert: true },
  });
}

export async function listAlerts(tenantId: string, status?: "OPEN" | "RESOLVED") {
  const db = getTenantDb(tenantId);
  return db.internalAlert.findMany({
    where: status ? { status } : undefined,
    include: { review: true, resolvedBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function resolveAlert(
  tenantId: string,
  alertId: string,
  resolvedById: string,
  resolutionNote?: string,
) {
  const db = getTenantDb(tenantId);
  return db.internalAlert.update({
    where: { id: alertId },
    data: { status: "RESOLVED", resolvedById, resolutionNote, resolvedAt: new Date() },
  });
}

export async function getReputationSummary(tenantId: string) {
  const db = getTenantDb(tenantId);
  const [total, avgResult, openAlerts, distribution] = await Promise.all([
    db.review.count(),
    db.review.aggregate({ _avg: { rating: true } }),
    db.internalAlert.count({ where: { status: "OPEN" } }),
    db.review.groupBy({ by: ["rating"], _count: true }),
  ]);

  return {
    total,
    averageRating: avgResult._avg.rating ?? 0,
    openAlerts,
    distribution,
  };
}
