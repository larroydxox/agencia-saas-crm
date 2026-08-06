import "server-only";

import { getTenantDb } from "@/server/db/tenant-db";
import { hashPassword } from "@/lib/password";
import { generateTempPassword } from "@/lib/random";

export async function listTeamMembers(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.user.findMany({ orderBy: { createdAt: "asc" } });
}

export async function inviteStaffMember(tenantId: string, name: string, email: string) {
  const db = getTenantDb(tenantId);
  const tempPassword = generateTempPassword();

  const user = await db.user.create({
    data: {
      name,
      email: email.toLowerCase().trim(),
      role: "TENANT_STAFF",
      passwordHash: await hashPassword(tempPassword),
    },
  });

  return { user, tempPassword };
}

export async function setMemberActive(tenantId: string, userId: string, isActive: boolean) {
  const db = getTenantDb(tenantId);
  return db.user.update({ where: { id: userId }, data: { isActive } });
}

export async function removeMember(tenantId: string, userId: string) {
  const db = getTenantDb(tenantId);
  return db.user.delete({ where: { id: userId } });
}
