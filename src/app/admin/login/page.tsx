import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { getCurrentSession } from "@/lib/session";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Entrar — Super Admin" };

export default async function AdminLoginPage() {
  const session = await getCurrentSession();
  if (session?.user.role === "SUPER_ADMIN") {
    redirect("/admin");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <Card className="w-full max-w-sm border-zinc-800 bg-zinc-900 text-zinc-50">
        <CardHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/20">
            <ShieldCheck className="h-5 w-5 text-primary" />
          </div>
          <CardTitle className="text-2xl">Super Admin</CardTitle>
          <CardDescription className="text-zinc-400">
            Acesso restrito da agência. Gerencia todos os tenants cadastrados.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="[&_label]:text-zinc-300 [&_input]:border-zinc-700 [&_input]:bg-zinc-800 [&_input]:text-zinc-50">
            <LoginForm portal="admin" redirectTo="/admin" />
          </div>
          <p className="mt-6 text-center text-xs text-zinc-500">
            É cliente da agência?{" "}
            <Link href="/login" className="underline underline-offset-4">
              Entrar no painel do cliente
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
