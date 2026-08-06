import { notFound } from "next/navigation";

import { requireTenantUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { AppSidebar } from "@/components/app/app-sidebar";
import { UserMenu } from "@/components/shared/user-menu";
import { ImpersonationBanner } from "@/components/shared/impersonation-banner";

export default async function TenantAppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireTenantUser();
  const tenant = await prisma.tenant.findUnique({ where: { id: session.user.tenantId } });
  if (!tenant) notFound();

  return (
    <div className="flex min-h-screen flex-col">
      {session.user.impersonatorId && (
        <ImpersonationBanner
          tenantName={tenant.name}
          impersonatorEmail={session.user.impersonatorEmail ?? ""}
        />
      )}
      <div className="flex flex-1">
        <AppSidebar tenantName={tenant.name} role={session.user.role as "TENANT_ADMIN" | "TENANT_STAFF"} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
            <div className="text-sm text-muted-foreground">{tenant.industry ?? tenant.name}</div>
            <UserMenu name={session.user.name} email={session.user.email} signOutRedirect="/login" />
          </header>
          <main className="flex-1 overflow-x-hidden bg-muted/30 p-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
