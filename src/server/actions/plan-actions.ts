"use server";

import { revalidatePath } from "next/cache";
import type { PlanInterval } from "@prisma/client";

import { requireSuperAdmin } from "@/lib/session";
import * as planService from "@/server/services/plan.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult = { success: true } | { success: false; error: string };

export async function createPlanAction(formData: FormData): Promise<ActionResult> {
  const session = await requireSuperAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const interval = String(formData.get("interval") ?? "MONTHLY") as PlanInterval;
  const priceReais = Number(formData.get("priceReais") ?? 0);

  if (!name || !Number.isFinite(priceReais) || priceReais <= 0) {
    return { success: false, error: "Preencha nome e preço válidos." };
  }

  const plan = await planService.createPlan({
    name,
    interval,
    priceCents: Math.round(priceReais * 100),
    maxUsers: Number(formData.get("maxUsers") ?? 5),
    maxLeadsPerMo: Number(formData.get("maxLeadsPerMo") ?? 500),
    maxSmsPerMo: Number(formData.get("maxSmsPerMo") ?? 200),
    maxLandingPage: Number(formData.get("maxLandingPage") ?? 3),
    includesVoice: formData.get("includesVoice") === "on",
    stripePriceId: String(formData.get("stripePriceId") ?? "").trim() || undefined,
  });

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.PLAN_CREATED,
    targetType: "Plan",
    targetId: plan.id,
    metadata: { name: plan.name },
  });

  revalidatePath("/admin/plans");
  return { success: true };
}

export async function updatePlanStripePriceIdAction(
  planId: string,
  stripePriceId: string,
): Promise<ActionResult> {
  const session = await requireSuperAdmin();
  await planService.updatePlan(planId, { stripePriceId: stripePriceId.trim() || undefined });

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.PLAN_UPDATED,
    targetType: "Plan",
    targetId: planId,
    metadata: { stripePriceId },
  });

  revalidatePath("/admin/plans");
  return { success: true };
}

export async function togglePlanActiveAction(planId: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireSuperAdmin();
  await planService.setPlanActive(planId, isActive);

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.PLAN_UPDATED,
    targetType: "Plan",
    targetId: planId,
    metadata: { isActive },
  });

  revalidatePath("/admin/plans");
  return { success: true };
}
