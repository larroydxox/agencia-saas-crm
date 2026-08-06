import "server-only";

import { prisma } from "@/lib/prisma";
import type { PlanInterval } from "@prisma/client";

export async function listPlans() {
  return prisma.plan.findMany({
    orderBy: { priceCents: "asc" },
    include: { _count: { select: { tenants: true } } },
  });
}

export interface UpsertPlanInput {
  name: string;
  interval: PlanInterval;
  priceCents: number;
  maxUsers: number;
  maxLeadsPerMo: number;
  maxSmsPerMo: number;
  maxLandingPage: number;
  includesVoice: boolean;
  stripePriceId?: string;
}

export async function createPlan(input: UpsertPlanInput) {
  return prisma.plan.create({ data: input });
}

export async function updatePlan(planId: string, input: Partial<UpsertPlanInput>) {
  return prisma.plan.update({ where: { id: planId }, data: input });
}

export async function setPlanActive(planId: string, isActive: boolean) {
  return prisma.plan.update({ where: { id: planId }, data: { isActive } });
}

/** Fator de normalização mensal do intervalo — usado pro cálculo de MRR. */
export const INTERVAL_MONTHS: Record<PlanInterval, number> = {
  MONTHLY: 1,
  QUARTERLY: 3,
  SEMIANNUAL: 6,
  ANNUAL: 12,
};
