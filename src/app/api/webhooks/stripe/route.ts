import { NextResponse, type NextRequest } from "next/server";
import type Stripe from "stripe";

import { getStripeClient } from "@/lib/stripe";
import { prisma } from "@/lib/prisma";

/**
 * Webhook do Stripe — TODO-INTEGRATION: no Dashboard do Stripe (modo teste),
 * vá em Developers > Webhooks > Add endpoint, aponte pra
 * `${SEU_DOMINIO}/api/webhooks/stripe`, e selecione os eventos:
 *   checkout.session.completed, invoice.paid, invoice.payment_failed,
 *   customer.subscription.updated, customer.subscription.deleted
 * Copie o "Signing secret" (whsec_...) pra STRIPE_WEBHOOK_SECRET no .env.
 *
 * Em dev local, mais fácil usar a Stripe CLI:
 *   stripe listen --forward-to localhost:3000/api/webhooks/stripe
 * (ela imprime o signing secret pra você colar no .env)
 */
export async function POST(req: NextRequest) {
  const stripe = getStripeClient();
  if (!stripe) {
    return NextResponse.json({ error: "Stripe não configurado nesse ambiente." }, { status: 503 });
  }

  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;
  try {
    if (webhookSecret && signature) {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } else {
      console.warn(
        "[stripe webhook] STRIPE_WEBHOOK_SECRET não configurado — aceitando payload sem verificar " +
          "assinatura. Isso é aceitável só em dev local; configure o secret antes de ir pra produção.",
      );
      event = JSON.parse(body) as Stripe.Event;
    }
  } catch (error) {
    console.error("[stripe webhook] assinatura inválida:", error);
    return NextResponse.json({ error: "Assinatura inválida" }, { status: 400 });
  }

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`[stripe webhook] falha ao processar evento ${event.type}:`, error);
    // Retorna 200 mesmo assim pra evitar retry infinito do Stripe em erros
    // que não vão se resolver sozinhos; o erro já foi logado acima.
  }

  return NextResponse.json({ received: true });
}

async function handleStripeEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const tenantId = session.metadata?.tenantId;
      if (!tenantId) break;

      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          stripeCustomerId: idOf(session.customer) ?? undefined,
          stripeSubscriptionId: idOf(session.subscription) ?? undefined,
          status: "ACTIVE",
          planRenewsAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
      break;
    }

    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = idOf(invoice.customer);
      if (!customerId) break;

      const tenant = await prisma.tenant.findFirst({ where: { stripeCustomerId: customerId } });
      if (!tenant) break;

      await prisma.invoice.upsert({
        where: { stripeInvoiceId: invoice.id },
        update: {
          status: "PAID",
          amountCents: invoice.amount_paid,
          hostedInvoiceUrl: invoice.hosted_invoice_url ?? undefined,
        },
        create: {
          tenantId: tenant.id,
          stripeInvoiceId: invoice.id,
          amountCents: invoice.amount_paid,
          status: "PAID",
          hostedInvoiceUrl: invoice.hosted_invoice_url ?? undefined,
          periodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : undefined,
          periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
        },
      });

      await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          status: "ACTIVE",
          planRenewsAt: invoice.period_end ? new Date(invoice.period_end * 1000) : undefined,
        },
      });
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = idOf(invoice.customer);
      if (!customerId) break;
      const tenant = await prisma.tenant.findFirst({ where: { stripeCustomerId: customerId } });
      if (tenant) {
        console.warn(`[stripe webhook] pagamento falhou pro tenant ${tenant.id} (${tenant.name})`);
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const tenant = await prisma.tenant.findFirst({ where: { stripeSubscriptionId: subscription.id } });
      if (tenant) {
        await prisma.tenant.update({ where: { id: tenant.id }, data: { status: "CANCELED" } });
      }
      break;
    }

    default:
      break;
  }
}

function idOf(value: string | { id: string } | null | undefined): string | undefined {
  if (!value) return undefined;
  return typeof value === "string" ? value : value.id;
}
