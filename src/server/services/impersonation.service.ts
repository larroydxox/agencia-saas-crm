import "server-only";

import { encode, type JWT } from "next-auth/jwt";

import { prisma } from "@/lib/prisma";
import { SESSION_MAX_AGE_SECONDS } from "@/lib/auth-cookies";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

const secret = process.env.NEXTAUTH_SECRET ?? "";

/**
 * Constrói o JWT (já assinado/encriptado, pronto pra virar cookie) para o
 * SUPER_ADMIN "entrar como" um TENANT_ADMIN do tenant alvo. Mantém
 * `impersonatorId` no token pra o app saber mostrar a faixa "Você está
 * vendo como X" e permitir voltar.
 */
export async function buildImpersonationToken(params: {
  superAdmin: { id: string; email: string; name: string };
  tenantId: string;
}): Promise<{ jwt: string; asUser: { id: string; email: string; name: string } } | null> {
  const tenant = await prisma.tenant.findUnique({ where: { id: params.tenantId } });
  if (!tenant) return null;

  const tenantAdmin = await prisma.user.findFirst({
    where: { tenantId: tenant.id, role: "TENANT_ADMIN", isActive: true },
    orderBy: { createdAt: "asc" },
  });
  if (!tenantAdmin) return null;

  const token: JWT = {
    id: tenantAdmin.id,
    sub: tenantAdmin.id,
    email: tenantAdmin.email,
    name: tenantAdmin.name,
    role: tenantAdmin.role,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    avatarUrl: tenantAdmin.avatarUrl,
    impersonatorId: params.superAdmin.id,
    impersonatorEmail: params.superAdmin.email,
    impersonatorName: params.superAdmin.name,
  };

  const jwt = await encode({ token, secret, maxAge: SESSION_MAX_AGE_SECONDS });

  await logAudit({
    tenantId: tenant.id,
    actorId: params.superAdmin.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: params.superAdmin.email,
    action: AuditAction.IMPERSONATION_START,
    targetType: "Tenant",
    targetId: tenant.id,
    metadata: { asUserId: tenantAdmin.id, asUserEmail: tenantAdmin.email },
  });

  return { jwt, asUser: { id: tenantAdmin.id, email: tenantAdmin.email, name: tenantAdmin.name } };
}

/** Reconstrói o JWT original do super admin, encerrando a impersonation. */
export async function buildStopImpersonationToken(params: {
  impersonatorId: string;
  tenantId: string | null;
}): Promise<string | null> {
  const superAdmin = await prisma.user.findUnique({ where: { id: params.impersonatorId } });
  if (!superAdmin || superAdmin.role !== "SUPER_ADMIN") return null;

  const token: JWT = {
    id: superAdmin.id,
    sub: superAdmin.id,
    email: superAdmin.email,
    name: superAdmin.name,
    role: superAdmin.role,
    tenantId: null,
    tenantSlug: null,
    avatarUrl: superAdmin.avatarUrl,
  };

  const jwt = await encode({ token, secret, maxAge: SESSION_MAX_AGE_SECONDS });

  await logAudit({
    tenantId: params.tenantId,
    actorId: superAdmin.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: superAdmin.email,
    action: AuditAction.IMPERSONATION_END,
    targetType: "Tenant",
    targetId: params.tenantId ?? undefined,
  });

  return jwt;
}
