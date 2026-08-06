import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Entrar — Painel do Cliente" };

export default async function TenantLoginPage() {
  const session = await getCurrentSession();
  if (session?.user.tenantId) {
    redirect("/app");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">Painel do Cliente</CardTitle>
          <CardDescription>Entre com o email e senha fornecidos pela sua agência.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm portal="tenant" redirectTo="/app" />
          <p className="mt-6 text-center text-xs text-muted-foreground">
            É a agência?{" "}
            <Link href="/admin/login" className="underline underline-offset-4">
              Entrar como Super Admin
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
