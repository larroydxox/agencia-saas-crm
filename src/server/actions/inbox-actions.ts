"use server";

import { revalidatePath } from "next/cache";

import { requireTenantUser } from "@/lib/session";
import * as inboxService from "@/server/services/inbox.service";

type ActionResult<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export async function sendReplyAction(conversationId: string, body: string): Promise<ActionResult> {
  const session = await requireTenantUser();
  if (!body.trim()) return { success: false, error: "Escreva uma mensagem antes de enviar." };

  try {
    await inboxService.sendReply(session.user.tenantId, conversationId, body.trim());
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Erro ao enviar." };
  }

  revalidatePath("/app/inbox");
  return { success: true };
}

export async function toggleConversationStatusAction(
  conversationId: string,
  status: "OPEN" | "CLOSED",
): Promise<ActionResult> {
  const session = await requireTenantUser();
  await inboxService.toggleConversationStatus(session.user.tenantId, conversationId, status);
  revalidatePath("/app/inbox");
  return { success: true };
}
