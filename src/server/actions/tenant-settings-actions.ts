"use server";

import { revalidatePath } from "next/cache";

import { requireTenantAdmin } from "@/lib/session";
import * as tenantService from "@/server/services/tenant.service";

type ActionResult = { success: true } | { success: false; error: string };

/** O próprio tenant editando os dados dele (diferente da versão do super admin em tenant-actions.ts). */
export async function updateOwnTenantAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantAdmin();

  await tenantService.updateTenant(session.user.tenantId, {
    name: String(formData.get("name") ?? "").trim() || undefined,
    industry: String(formData.get("industry") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    address: String(formData.get("address") ?? "").trim() || undefined,
    primaryColor: String(formData.get("primaryColor") ?? "").trim() || undefined,
  });

  revalidatePath("/app/settings");
  revalidatePath("/app");
  return { success: true };
}
