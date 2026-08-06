"use server";

import { revalidatePath } from "next/cache";
import type { SeoEntryStatus, SeoEntryType } from "@prisma/client";

import { requireSuperAdmin } from "@/lib/session";
import * as seoService from "@/server/services/seo-progress.service";
import { logAudit } from "@/server/services/audit-log.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

/** Ações do Super Admin — é a agência que registra o progresso pro cliente ver. */
export async function createSeoEntryAction(tenantId: string, formData: FormData): Promise<ActionResult> {
  const session = await requireSuperAdmin();

  const title = String(formData.get("title") ?? "").trim();
  if (!title) return { success: false, error: "Dê um título pra esse item." };

  const entry = await seoService.createSeoProgressEntry(
    tenantId,
    {
      type: String(formData.get("type") ?? "OTHER") as SeoEntryType,
      title,
      description: String(formData.get("description") ?? "").trim() || undefined,
      url: String(formData.get("url") ?? "").trim() || undefined,
      status: String(formData.get("status") ?? "PLANNED") as SeoEntryStatus,
    },
    session.user.id,
  );

  await logAudit({
    tenantId,
    actorId: session.user.id,
    actorRole: "SUPER_ADMIN",
    actorLabel: session.user.email,
    action: "SEO_ENTRY_CREATED",
    targetType: "SeoProgressEntry",
    targetId: entry.id,
  });

  revalidatePath(`/admin/tenants/${tenantId}`);
  return { success: true };
}

export async function updateSeoEntryStatusAction(
  tenantId: string,
  entryId: string,
  status: SeoEntryStatus,
): Promise<ActionResult> {
  await requireSuperAdmin();
  await seoService.updateSeoProgressStatus(tenantId, entryId, status);
  revalidatePath(`/admin/tenants/${tenantId}`);
  return { success: true };
}

export async function deleteSeoEntryAction(tenantId: string, entryId: string): Promise<ActionResult> {
  await requireSuperAdmin();
  await seoService.deleteSeoProgressEntry(tenantId, entryId);
  revalidatePath(`/admin/tenants/${tenantId}`);
  return { success: true };
}
