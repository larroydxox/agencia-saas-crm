import type { TenantStatus } from "@prisma/client";

import { Badge } from "@/components/ui/badge";

const STATUS_CONFIG: Record<TenantStatus, { label: string; variant: "success" | "secondary" | "destructive" | "warning" }> = {
  ACTIVE: { label: "Ativo", variant: "success" },
  TRIAL: { label: "Trial", variant: "warning" },
  SUSPENDED: { label: "Suspenso", variant: "destructive" },
  CANCELED: { label: "Cancelado", variant: "secondary" },
};

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  const config = STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
