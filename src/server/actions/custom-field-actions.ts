"use server";

import { revalidatePath } from "next/cache";
import type { CustomFieldType } from "@prisma/client";

import { requireTenantAdmin } from "@/lib/session";
import * as customFieldService from "@/server/services/custom-field.service";

type ActionResult = { success: true } | { success: false; error: string };

export async function createCustomFieldAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantAdmin();

  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { success: false, error: "Dê um nome pro campo." };

  const key = label
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  try {
    await customFieldService.createCustomField(session.user.tenantId, {
      key,
      label,
      fieldType: String(formData.get("fieldType") ?? "TEXT") as CustomFieldType,
      isRequired: formData.get("isRequired") === "on",
    });
  } catch {
    return { success: false, error: "Já existe um campo parecido com esse nome." };
  }

  revalidatePath("/app/settings");
  return { success: true };
}

export async function deleteCustomFieldAction(id: string): Promise<ActionResult> {
  const session = await requireTenantAdmin();
  await customFieldService.deleteCustomField(session.user.tenantId, id);
  revalidatePath("/app/settings");
  return { success: true };
}
