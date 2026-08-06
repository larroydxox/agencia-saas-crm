/**
 * Seed inicial — cria o Super Admin e os planos padrão.
 * O seed completo (tenants de exemplo, leads, reviews etc.) fica em
 * prisma/seed-data/*.ts e é chamado a partir daqui — ver Etapa final
 * (README + INTEGRATIONS-TODO.md) para o dataset de demonstração completo.
 */
import { PrismaClient, PlanInterval } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { seedDemoTenants } from "./seed-data/demo-tenants";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed...");

  // --- Planos padrão -----------------------------------------------------
  const planDefs = [
    { name: "Mensal", interval: PlanInterval.MONTHLY, priceCents: 29700 },
    { name: "Trimestral", interval: PlanInterval.QUARTERLY, priceCents: 79700 },
    { name: "Semestral", interval: PlanInterval.SEMIANNUAL, priceCents: 143700 },
    { name: "Anual", interval: PlanInterval.ANNUAL, priceCents: 250700 },
  ];

  const plans = [];
  for (const def of planDefs) {
    const plan = await prisma.plan.upsert({
      where: { id: `plan-${def.interval.toLowerCase()}` },
      update: { name: def.name, priceCents: def.priceCents },
      create: {
        id: `plan-${def.interval.toLowerCase()}`,
        name: def.name,
        interval: def.interval,
        priceCents: def.priceCents,
        maxUsers: 10,
        maxLeadsPerMo: 1000,
        maxSmsPerMo: 500,
        maxLandingPage: 10,
        includesVoice: def.interval !== PlanInterval.MONTHLY,
      },
    });
    plans.push(plan);
    console.log(`  ✔ Plano "${plan.name}" pronto`);
  }

  // --- Super Admin ---------------------------------------------------------
  const superAdminEmail = (process.env.SUPER_ADMIN_EMAIL ?? "admin@agencia.local").toLowerCase();
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD ?? "SuperAdmin123!";

  await prisma.user.upsert({
    where: { email: superAdminEmail },
    update: {},
    create: {
      email: superAdminEmail,
      passwordHash: await hashPassword(superAdminPassword),
      name: "Administrador da Agência",
      role: "SUPER_ADMIN",
      tenantId: null,
    },
  });
  console.log(`  ✔ Super Admin pronto: ${superAdminEmail} / ${superAdminPassword}`);

  // --- Tenants de demonstração --------------------------------------------
  await seedDemoTenants(prisma, plans);

  console.log("✅ Seed concluído.");
}

main()
  .catch((error) => {
    console.error("❌ Erro no seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
