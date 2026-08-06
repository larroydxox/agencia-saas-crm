"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, PhoneMissed } from "lucide-react";

import { Button } from "@/components/ui/button";
import { simulateMissedCallAction } from "@/server/actions/integration-actions";

export function SimulateCallButton() {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleClick() {
    setPending(true);
    const result = await simulateMissedCallAction();
    setPending(false);
    if (result.success) {
      toast.success("Chamada perdida simulada — SMS de resposta automática disparado (simulado).");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Button variant="outline" onClick={handleClick} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" /> : <PhoneMissed className="h-4 w-4" />}
      Simular chamada perdida
    </Button>
  );
}
