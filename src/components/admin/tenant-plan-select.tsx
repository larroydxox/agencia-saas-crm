"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { changeTenantPlanAction } from "@/server/actions/tenant-actions";

export function TenantPlanSelect({
  tenantId,
  currentPlanId,
  plans,
}: {
  tenantId: string;
  currentPlanId: string | null;
  plans: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleChange(value: string) {
    setPending(true);
    const result = await changeTenantPlanAction(tenantId, value);
    setPending(false);
    if (result.success) {
      toast.success("Plano atualizado.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Select defaultValue={currentPlanId ?? "none"} onValueChange={handleChange} disabled={pending}>
      <SelectTrigger className="h-8 w-40 text-xs">
        <SelectValue placeholder="Sem plano" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Sem plano</SelectItem>
        {plans.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
