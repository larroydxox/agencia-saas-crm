"use server";

import { revalidatePath } from "next/cache";

import { requireTenantUser } from "@/lib/session";
import * as cardService from "@/server/services/digital-card.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function createDigitalCardAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantUser();
  const fullName = String(formData.get("fullName") ?? "").trim();
  if (!fullName) return { success: false, error: "Preencha o nome." };

  await cardService.createDigitalCard(session.user.tenantId, {
    fullName,
    jobTitle: String(formData.get("jobTitle") ?? "").trim() || undefined,
    bio: String(formData.get("bio") ?? "").trim() || undefined,
    phone: String(formData.get("phone") ?? "").trim() || undefined,
    whatsapp: String(formData.get("whatsapp") ?? "").trim() || undefined,
    email: String(formData.get("email") ?? "").trim() || undefined,
    website: String(formData.get("website") ?? "").trim() || undefined,
    instagram: String(formData.get("instagram") ?? "").trim() || undefined,
    themeColor: String(formData.get("themeColor") ?? "").trim() || undefined,
  });

  revalidatePath("/app/digital-cards");
  return { success: true };
}

export async function toggleDigitalCardActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  const session = await requireTenantUser();
  await cardService.toggleDigitalCardActive(session.user.tenantId, id, isActive);
  revalidatePath("/app/digital-cards");
  return { success: true };
}

export async function deleteDigitalCardAction(id: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  await cardService.deleteDigitalCard(session.user.tenantId, id);
  revalidatePath("/app/digital-cards");
  return { success: true };
}
