"use server";

import { redirect } from "next/navigation";

import { requireTenantAdmin } from "@/lib/session";
import * as billingService from "@/server/services/billing.service";

type ActionResult = { success: false; error: string };

export async function startCheckoutAction(): Promise<ActionResult | never> {
  const session = await requireTenantAdmin();

  let url: string;
  try {
    url = await billingService.createCheckoutSession(session.user.tenantId);
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Erro ao iniciar checkout." };
  }

  redirect(url);
}

export async function openBillingPortalAction(): Promise<ActionResult | never> {
  const session = await requireTenantAdmin();

  let url: string;
  try {
    url = await billingService.createBillingPortalSession(session.user.tenantId);
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Erro ao abrir portal." };
  }

  redirect(url);
}
