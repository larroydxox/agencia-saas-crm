import "server-only";

import { getStripeClient } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";
import { getTenantDb } from "@/server/db/tenant-db";

function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

/** Cria (ou reaproveita) o Customer no Stripe e devolve a URL do Checkout hospedado. */
export async function createCheckoutSession(tenantId: string): Promise<string> {
  const stripe = getStripeClient();
  if (!stripe) {
    throw new Error(
      "Stripe não configurado nesse ambiente. Peça pro super admin preencher STRIPE_SECRET_KEY no .env.",
    );
  }

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, include: { plan: true } });
  if (!tenant) throw new Error("Tenant não encontrado.");
  if (!tenant.plan?.stripePriceId) {
    throw new Error(
      "O plano atual ainda não tem um Price ID do Stripe cadastrado. Peça pro super admin configurar em Planos.",
    );
  }

  let customerId = tenant.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe.customers.create({
      name: tenant.name,
      email: tenant.email ?? undefined,
      metadata: { tenantId: tenant.id },
    });
    customerId = customer.id;
    await prisma.tenant.update({ where: { id: tenant.id }, data: { stripeCustomerId: customerId } });
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: tenant.plan.stripePriceId, quantity: 1 }],
    success_url: `${appUrl()}/app/billing?success=1`,
    cancel_url: `${appUrl()}/app/billing?canceled=1`,
    metadata: { tenantId: tenant.id },
    subscription_data: { metadata: { tenantId: tenant.id } },
  });

  if (!session.url) throw new Error("O Stripe não retornou uma URL de checkout.");
  return session.url;
}

/** URL do portal de cobrança hospedado do Stripe (trocar cartão, cancelar, ver faturas). */
export async function createBillingPortalSession(tenantId: string): Promise<string> {
  const stripe = getStripeClient();
  if (!stripe) throw new Error("Stripe não configurado nesse ambiente.");

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant?.stripeCustomerId) {
    throw new Error("Esse tenant ainda não tem uma assinatura Stripe ativa.");
  }

  const session = await stripe.billingPortal.sessions.create({
    customer: tenant.stripeCustomerId,
    return_url: `${appUrl()}/app/billing`,
  });

  return session.url;
}

export async function listInvoices(tenantId: string) {
  const db = getTenantDb(tenantId);
  return db.invoice.findMany({ orderBy: { createdAt: "desc" } });
}

export async function getBillingSummary(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, include: { plan: true } });
  return {
    hasStripeCustomer: Boolean(tenant?.stripeCustomerId),
    hasActiveSubscription: Boolean(tenant?.stripeSubscriptionId),
    plan: tenant?.plan ?? null,
    planRenewsAt: tenant?.planRenewsAt ?? null,
    status: tenant?.status ?? "TRIAL",
  };
}
