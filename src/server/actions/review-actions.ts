"use server";

import { revalidatePath } from "next/cache";

import { requireTenantUser } from "@/lib/session";
import * as reviewService from "@/server/services/review.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function createReviewAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();

  const customerName = String(formData.get("customerName") ?? "").trim();
  const rating = Number(formData.get("rating") ?? 0);

  if (!customerName || rating < 1 || rating > 5) {
    return { success: false, error: "Preencha o nome do cliente e uma nota de 1 a 5." };
  }

  const review = await reviewService.createReview(session.user.tenantId, {
    customerName,
    customerContact: String(formData.get("customerContact") ?? "").trim() || undefined,
    rating,
    comment: String(formData.get("comment") ?? "").trim() || undefined,
  });

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.REVIEW_CREATED,
    targetType: "Review",
    targetId: review.id,
    metadata: { rating, routing: review.routing },
  });

  revalidatePath("/app/reputation");
  revalidatePath("/app");
  return { success: true };
}

export async function resolveAlertAction(alertId: string, note: string): Promise<ActionResult> {
  const session = await requireTenantUser();

  await reviewService.resolveAlert(session.user.tenantId, alertId, session.user.id, note || undefined);

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.ALERT_RESOLVED,
    targetType: "InternalAlert",
    targetId: alertId,
  });

  revalidatePath("/app/reputation");
  return { success: true };
}
