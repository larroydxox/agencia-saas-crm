"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { toggleSequenceActiveAction, deleteSequenceAction } from "@/server/actions/automation-actions";

export function SequenceRowActions({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();

  async function handleToggle(checked: boolean) {
    const result = await toggleSequenceActiveAction(id, checked);
    if (result.success) router.refresh();
    else toast.error(result.error);
  }

  async function handleDelete() {
    const result = await deleteSequenceAction(id);
    if (result.success) {
      toast.success("Sequência excluída.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Switch checked={isActive} onCheckedChange={handleToggle} />
      <Button variant="ghost" size="icon" onClick={handleDelete}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}
