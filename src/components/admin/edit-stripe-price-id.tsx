"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Check, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { updatePlanStripePriceIdAction } from "@/server/actions/plan-actions";

export function EditStripePriceId({ planId, value }: { planId: string; value: string | null }) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value ?? "");

  async function handleSave() {
    const result = await updatePlanStripePriceIdAction(planId, draft);
    if (result.success) {
      setEditing(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
      >
        {value || <span className="italic">não configurado</span>}
        <Pencil className="h-3 w-3" />
      </button>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="price_..."
        className="h-7 w-36 text-xs"
        autoFocus
      />
      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleSave}>
        <Check className="h-3.5 w-3.5" />
      </Button>
      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditing(false)}>
        <X className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
