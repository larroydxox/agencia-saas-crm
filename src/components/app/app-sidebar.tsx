"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  KanbanSquare,
  Globe,
  Inbox,
  Star,
  Workflow,
  RotateCcw,
  BarChart3,
  IdCard,
  Search,
  Plug,
  UsersRound,
  CreditCard,
  Settings,
  Rocket,
} from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/app", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/app/leads", label: "Leads (CRM)", icon: KanbanSquare },
  { href: "/app/landing-pages", label: "Landing Pages", icon: Globe },
  { href: "/app/inbox", label: "Inbox", icon: Inbox },
  { href: "/app/reputation", label: "Reputação", icon: Star },
  { href: "/app/automations", label: "Automações", icon: Workflow },
  { href: "/app/reactivation", label: "Reativação", icon: RotateCcw },
  { href: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/app/digital-cards", label: "Cartões digitais", icon: IdCard },
  { href: "/app/seo", label: "SEO", icon: Search },
  { href: "/app/integrations", label: "Integrações", icon: Plug, adminOnly: true },
  { href: "/app/team", label: "Equipe", icon: UsersRound, adminOnly: true },
  { href: "/app/billing", label: "Cobrança", icon: CreditCard, adminOnly: true },
  { href: "/app/settings", label: "Configurações", icon: Settings, adminOnly: true },
];

export function AppSidebar({
  tenantName,
  role,
}: {
  tenantName: string;
  role: "TENANT_ADMIN" | "TENANT_STAFF";
}) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-background md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <Rocket className="h-5 w-5 text-primary" />
        <span className="truncate font-semibold">{tenantName}</span>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        {NAV_ITEMS.filter((item) => !item.adminOnly || role === "TENANT_ADMIN").map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
