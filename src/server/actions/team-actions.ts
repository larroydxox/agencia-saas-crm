"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";

import { requireTenantAdmin } from "@/lib/session";
import * as teamService from "@/server/services/team.service";
import { logAudit, AuditAction } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

function isUniqueConstraintError(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

export async function inviteStaffMemberAction(
  _prevState: unknown,
  formData: FormData,
): Promise<ActionResult<{ email: string; tempPassword: string }>> {
  const session = await requireTenantAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  if (!name || !email) return { success: false, error: "Preencha nome e email." };

  try {
    const { user, tempPassword } = await teamService.inviteStaffMember(session.user.tenantId, name, email);

    await logAudit({
      tenantId: session.user.tenantId,
      actorId: session.user.id,
      actorRole: session.user.role,
      actorLabel: session.user.email,
      action: AuditAction.USER_CREATED,
      targetType: "User",
      targetId: user.id,
    });

    revalidatePath("/app/team");
    return { success: true, data: { email: user.email, tempPassword } };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { success: false, error: "Já existe um usuário com esse email." };
    }
    return { success: false, error: "Erro ao convidar. Tente novamente." };
  }
}

export async function setMemberActiveAction(userId: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireTenantAdmin();
  await teamService.setMemberActive(session.user.tenantId, userId, isActive);

  await logAudit({
    tenantId: session.user.tenantId,
    actorId: session.user.id,
    actorRole: session.user.role,
    actorLabel: session.user.email,
    action: AuditAction.USER_DEACTIVATED,
    targetType: "User",
    targetId: userId,
    metadata: { isActive },
  });

  revalidatePath("/app/team");
  return { success: true };
}

export async function removeMemberAction(userId: string): Promise<ActionResult> {
  const session = await requireTenantAdmin();
  if (userId === session.user.id) {
    return { success: false, error: "Você não pode remover a si mesmo." };
  }
  await teamService.removeMember(session.user.tenantId, userId);
  revalidatePath("/app/team");
  return { success: true };
}
