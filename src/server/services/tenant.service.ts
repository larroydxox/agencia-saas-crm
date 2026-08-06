import "server-only";

import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { generateTempPassword } from "@/lib/random";
import { slugify } from "@/lib/utils";
import type { TenantStatus } from "@prisma/client";

export interface CreateTenantInput {
  name: string;
  slug?: string;
  industry?: string;
  planId?: string;
  phone?: string;
  email?: string;
  address?: string;
  primaryColor?: string;
  adminName: string;
  adminEmail: string;
}

export async function listTenantsWithSummary() {
  const tenants = await prisma.tenant.findMany({
    include: {
      plan: true,
      _count: { select: { users: true, leads: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const lastLogins = await prisma.loginEvent.groupBy({
    by: ["tenantId"],
    _max: { createdAt: true },
    where: { tenantId: { not: null } },
  });
  const lastLoginMap = new Map(lastLogins.map((l) => [l.tenantId, l._max.createdAt]));

  return tenants.map((t) => ({
    ...t,
    lastLoginAt: lastLoginMap.get(t.id) ?? null,
  }));
}

export async function getTenantDetail(tenantId: string) {
  return prisma.tenant.findUnique({
    where: { id: tenantId },
    include: {
      plan: true,
      users: { orderBy: { createdAt: "asc" } },
      _count: { select: { leads: true, landingPages: true, digitalCards: true } },
    },
  });
}

async function ensureUniqueSlug(base: string): Promise<string> {
  const baseSlug = slugify(base) || "tenant";
  let slug = baseSlug;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await prisma.tenant.findUnique({ where: { slug } })) {
    n += 1;
    slug = `${baseSlug}-${n}`;
  }
  return slug;
}

export async function createTenant(input: CreateTenantInput) {
  const slug = await ensureUniqueSlug(input.slug || input.name);
  const tempPassword = generateTempPassword();

  const tenant = await prisma.tenant.create({
    data: {
      name: input.name,
      slug,
      industry: input.industry,
      planId: input.planId || null,
      phone: input.phone,
      email: input.email,
      address: input.address,
      primaryColor: input.primaryColor || "#4f46e5",
      status: "TRIAL",
      trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      planRenewsAt: input.planId ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null,
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      tenantId: tenant.id,
      email: input.adminEmail.toLowerCase().trim(),
      name: input.adminName,
      role: "TENANT_ADMIN",
      passwordHash: await hashPassword(tempPassword),
    },
  });

  // Semeia as configurações de integração como "não configurado" (mock) por padrão.
  const providers = [
    "EMAIL_RESEND",
    "SMS_TWILIO",
    "WHATSAPP_TWILIO",
    "VOICE_TWILIO",
    "GOOGLE_BUSINESS",
    "KEYWORD_RESEARCH",
  ] as const;
  await prisma.tenantIntegrationSetting.createMany({
    data: providers.map((provider) => ({ tenantId: tenant.id, provider })),
    skipDuplicates: true,
  });

  return { tenant, adminUser, tempPassword };
}

export interface UpdateTenantInput {
  name?: string;
  industry?: string;
  phone?: string;
  email?: string;
  address?: string;
  primaryColor?: string;
  logoUrl?: string;
}

export async function updateTenant(tenantId: string, input: UpdateTenantInput) {
  return prisma.tenant.update({ where: { id: tenantId }, data: input });
}

export async function changeTenantPlan(tenantId: string, planId: string | null) {
  return prisma.tenant.update({
    where: { id: tenantId },
    data: {
      planId,
      planRenewsAt: planId ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null,
    },
  });
}

export async function setTenantStatus(
  tenantId: string,
  status: TenantStatus,
  reason?: string,
) {
  return prisma.tenant.update({
    where: { id: tenantId },
    data: {
      status,
      suspendedAt: status === "SUSPENDED" ? new Date() : null,
      suspendedReason: status === "SUSPENDED" ? reason ?? null : null,
    },
  });
}

export async function deleteTenant(tenantId: string) {
  return prisma.tenant.delete({ where: { id: tenantId } });
}

export async function resetTenantAdminPassword(tenantId: string, userId: string) {
  const tempPassword = generateTempPassword();
  const user = await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(tempPassword) },
  });
  if (user.tenantId !== tenantId) {
    throw new Error("Usuário não pertence a este tenant.");
  }
  return { user, tempPassword };
}
