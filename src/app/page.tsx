import Link from "next/link";
import { redirect } from "next/navigation";
import { Rocket } from "lucide-react";

import { getCurrentSession } from "@/lib/session";
import { Button } from "@/components/ui/button";

export default async function HomePage() {
  const session = await getCurrentSession();
  if (session?.user.role === "SUPER_ADMIN") redirect("/admin");
  if (session?.user.tenantId) redirect("/app");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-gradient-to-b from-primary/5 to-background p-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
        <Rocket className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Plataforma da Agência
        </h1>
        <p className="max-w-md text-muted-foreground">
          CRM, geração de leads, reputação e automações de marketing pros
          clientes da sua agência — tudo em um só lugar.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/login">Entrar como cliente</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/admin/login">Entrar como agência (Super Admin)</Link>
        </Button>
      </div>
    </div>
  );
}
