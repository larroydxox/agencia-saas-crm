import { requireSuperAdmin } from "@/lib/session";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { UserMenu } from "@/components/shared/user-menu";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSuperAdmin();

  return (
    <div className="flex min-h-screen bg-muted/30">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
          <div className="text-sm text-muted-foreground">
            Painel da agência · todos os tenants
          </div>
          <UserMenu name={session.user.name} email={session.user.email} signOutRedirect="/admin/login" />
        </header>
        <main className="flex-1 overflow-x-hidden p-6">{children}</main>
      </div>
    </div>
  );
}
