import Stripe from "stripe";

/**
 * Cliente Stripe — cobrança da agência sobre os tenants (Módulo 3, mas essa
 * integração é real de verdade, não mock: o Stripe tem modo de teste
 * gratuito, então não faz sentido simular).
 *
 * TODO-INTEGRATION: crie uma conta em https://dashboard.stripe.com/register
 * (grátis, modo teste sem custo nenhum). Em Developers > API keys, copie a
 * Secret key de teste (começa com "sk_test_") pra STRIPE_SECRET_KEY no
 * .env. Crie os produtos/preços em Product catalog e cole os Price IDs
 * (começam com "price_") nos planos em /admin/plans. Pra rodar
 * webhooks localmente: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
 * (imprime o STRIPE_WEBHOOK_SECRET pra colar no .env).
 */
let cachedClient: Stripe | null = null;

export function getStripeClient(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;

  if (!cachedClient) {
    cachedClient = new Stripe(key, { apiVersion: "2026-07-29.dahlia" });
  }
  return cachedClient;
}

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}
