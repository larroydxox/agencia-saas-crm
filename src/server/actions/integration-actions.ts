"use server";

import { revalidatePath } from "next/cache";

import { requireTenantAdmin } from "@/lib/session";
import { handleMissedCall } from "@/server/services/voice.service";
import { saveManualGoogleBusinessData } from "@/server/services/google-business.service";
import { searchKeywords } from "@/server/services/keyword-research.service";
import type { KeywordSuggestion } from "@/server/adapters/keyword-research/mock.adapter";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function simulateMissedCallAction(): Promise<ActionResult> {
  const session = await requireTenantAdmin();
  const fakeNumber = `+55119${Math.floor(10000000 + Math.random() * 89999999)}`;

  await handleMissedCall(session.user.tenantId, fakeNumber, "+551140000000");

  revalidatePath("/app/integrations");
  return { success: true };
}

export async function saveGoogleBusinessDataAction(formData: FormData): Promise<ActionResult> {
  const session = await requireTenantAdmin();

  await saveManualGoogleBusinessData(session.user.tenantId, {
    profileUrl: String(formData.get("profileUrl") ?? "").trim() || undefined,
    publicReviewUrl: String(formData.get("publicReviewUrl") ?? "").trim() || undefined,
    manualRating: formData.get("manualRating") ? Number(formData.get("manualRating")) : undefined,
    manualReviewCount: formData.get("manualReviewCount")
      ? Number(formData.get("manualReviewCount"))
      : undefined,
    notes: String(formData.get("notes") ?? "").trim() || undefined,
  });

  revalidatePath("/app/integrations");
  return { success: true };
}

export async function searchKeywordsAction(
  seedKeyword: string,
): Promise<ActionResult<{ results: KeywordSuggestion[] }>> {
  const session = await requireTenantAdmin();
  if (!seedKeyword.trim()) return { success: false, error: "Digite uma palavra-chave semente." };

  const results = await searchKeywords(session.user.tenantId, seedKeyword.trim());
  revalidatePath("/app/seo");
  return { success: true, data: { results } };
}
