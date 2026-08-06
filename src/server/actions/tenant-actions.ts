"use server";

import { revalidatePath } from "next/cache";
import { Prisma, type TenantStatus } from "@prisma/client";

import { requireSuperAdmin } from "@/lib/session";
import * as tenantService from "@/server/services/tenant.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export async function createTenantAction(
  _prevState: unknown,
  formData: FormData,
): Promise<ActionResult<{ tenantId: string; tempPassword: string; adminEmail: string }>> {
  const session = await requireSuperAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const adminName = String(formData.get("adminName") ?? "").trim();
  const adminEmail = String(formData.get("adminEmail") ?? "")
    .trim()
    .toLowerCase();
  const industry = String(formData.get("industry") ?? "").trim() || undefined;
  const planId = String(formData.get("planId") ?? "").trim() || undefined;
  const phone = String(formData.get("phone") ?? "").trim() || undefined;

  if (!name || !adminName || !adminEmail) {
    return { success: false, error: "Preencha nome do negócio, nome e email do responsável." };
  }

  try {
    const { tenant, tempPassword } = await tenantService.createTenant({
      name,
      adminName,
      adminEmail,
      industry,
      planId,
      phone,
    });

    await logAudit({
      actorId: session.user.id,
      actorRole: "SUPER_ADMIN",
      actorLabel: session.user.email,
      action: AuditAction.TENANT_CREATED,
      targetType: "Tenant",
      targetId: tenant.id,
      tenantId: tenant.id,
      metadata: { name: tenant.name, slug: tenant.slug },
    });

    revalidatePath("/admin/tenants");
    revalidatePath("/admin");
    return {
      success: true,
      data: { tenantId: tenant.id, tempPassword, adminEmail: tenant.email ?? adminEmail },
    };
  } catch (err) {
    console.error("[createTenantAction]", err);
    if (isUniqueConstraintError(err)) {
      return { success: false, error: "Já existe um usuário cadastrado com esse email." };
    }
    return { success: false, error: "Erro ao criar tenant. Tente novamente." };
  }
}

export async function updateTenantAction(tenantId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireSuperAdmin();

  await tenantService.updateTenant(tenantId, {
    name: String(formData.get("name") ?? "").trim() || undefined,
    industry: String(formData.get("industry") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    address: String(formData.get("address") ?? "").trim() || undefined,
    primaryColor: String(formData.get("primaryColor") ?? "").trim() || undefined,
  });

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.TENANT_UPDATED,
    targetType: "Tenant",
    targetId: tenantId,
    tenantId,
  });

  revalidatePath(`/admin/tenants/${tenantId}`);
  revalidatePath("/admin/tenants");
  return { success: true };
}

export async function changeTenantPlanAction(tenantId: string, planId: string): Promise<ActionResult> {
  const session = await requireSuperAdmin();
  const resolvedPlanId = planId === "none" ? null : planId;

  await tenantService.changeTenantPlan(tenantId, resolvedPlanId);

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.TENANT_PLAN_CHANGED,
    targetType: "Tenant",
    targetId: tenantId,
    tenantId,
    metadata: { newPlanId: resolvedPlanId },
  });

  revalidatePath(`/admin/tenants/${tenantId}`);
  revalidatePath("/admin/tenants");
  return { success: true };
}

export async function setTenantStatusAction(
  tenantId: string,
  status: TenantStatus,
  reason?: string,
): Promise<ActionResult> {
  const session = await requireSuperAdmin();

  await tenantService.setTenantStatus(tenantId, status, reason);

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: status === "SUSPENDED" ? AuditAction.TENANT_SUSPENDED : AuditAction.TENANT_REACTIVATED,
    targetType: "Tenant",
    targetId: tenantId,
    tenantId,
    metadata: { status, reason },
  });

  revalidatePath(`/admin/tenants/${tenantId}`);
  revalidatePath("/admin/tenants");
  revalidatePath("/admin");
  return { success: true };
}

export async function deleteTenantAction(tenantId: string): Promise<ActionResult> {
  const session = await requireSuperAdmin();

  const tenant = await tenantService.getTenantDetail(tenantId);
  await tenantService.deleteTenant(tenantId);

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.TENANT_DELETED,
    targetType: "Tenant",
    targetId: tenantId,
    tenantId: null,
    metadata: { name: tenant?.name, slug: tenant?.slug },
  });

  revalidatePath("/admin/tenants");
  revalidatePath("/admin");
  return { success: true };
}

export async function resetTenantAdminPasswordAction(
  tenantId: string,
  userId: string,
): Promise<ActionResult<{ tempPassword: string }>> {
  const session = await requireSuperAdmin();

  const { tempPassword } = await tenantService.resetTenantAdminPassword(tenantId, userId);

  await logAudit({
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: AuditAction.USER_UPDATED,
    targetType: "User",
    targetId: userId,
    tenantId,
    metadata: { action: "password_reset_by_super_admin" },
  });

  revalidatePath(`/admin/tenants/${tenantId}`);
  return { success: true, data: { tempPassword } };
}
