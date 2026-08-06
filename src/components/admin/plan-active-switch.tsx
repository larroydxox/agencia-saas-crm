"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { togglePlanActiveAction } from "@/server/actions/plan-actions";

export function PlanActiveSwitch({ planId, isActive }: { planId: string; isActive: boolean }) {
  const router = useRouter();

  async function handleChange(checked: boolean) {
    const result = await togglePlanActiveAction(planId, checked);
    if (result.success) {
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return <Switch checked={isActive} onCheckedChange={handleChange} />;
}
