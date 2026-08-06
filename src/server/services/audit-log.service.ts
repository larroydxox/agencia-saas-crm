import "server-only";

import { prisma } from "@/lib/prisma";
import type { UserRole } from "@prisma/client";

export interface LogAuditInput {
  tenantId?: string | null;
  actorId?: string | null;
  actorRole?: UserRole | null;
  actorLabel?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

/**
 * Registra uma entrada de auditoria ("quem fez o quê e quando"). Usado tanto
 * pelo painel Super Admin (ações globais, tenantId nulo) quanto por ações
 * dentro de um tenant. Nunca lança erro — auditoria não pode derrubar a
 * operação principal do usuário.
 */
export async function logAudit(input: LogAuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        tenantId: input.tenantId ?? null,
        actorId: input.actorId ?? null,
        actorRole: input.actorRole ?? null,
        actorLabel: input.actorLabel ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId,
        metadata: input.metadata as never,
        ipAddress: input.ipAddress ?? null,
      },
    });
  } catch (error) {
    console.error("[audit-log] falha ao registrar auditoria:", error);
  }
}

/** Constantes das ações mais usadas, pra evitar strings soltas espalhadas pelo código. */
export const AuditAction = {
  TENANT_CREATED: "TENANT_CREATED",
  TENANT_UPDATED: "TENANT_UPDATED",
  TENANT_SUSPENDED: "TENANT_SUSPENDED",
  TENANT_REACTIVATED: "TENANT_REACTIVATED",
  TENANT_DELETED: "TENANT_DELETED",
  TENANT_PLAN_CHANGED: "TENANT_PLAN_CHANGED",
  IMPERSONATION_START: "IMPERSONATION_START",
  IMPERSONATION_END: "IMPERSONATION_END",
  USER_CREATED: "USER_CREATED",
  USER_UPDATED: "USER_UPDATED",
  USER_DEACTIVATED: "USER_DEACTIVATED",
  LEAD_CREATED: "LEAD_CREATED",
  LEAD_STAGE_CHANGED: "LEAD_STAGE_CHANGED",
  LEAD_DELETED: "LEAD_DELETED",
  REVIEW_CREATED: "REVIEW_CREATED",
  ALERT_RESOLVED: "ALERT_RESOLVED",
  SEQUENCE_CREATED: "SEQUENCE_CREATED",
  CAMPAIGN_EXECUTED: "CAMPAIGN_EXECUTED",
  PLAN_CREATED: "PLAN_CREATED",
  PLAN_UPDATED: "PLAN_UPDATED",
} as const;
