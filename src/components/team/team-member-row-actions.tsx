"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { setMemberActiveAction, removeMemberAction } from "@/server/actions/team-actions";

export function TeamMemberRowActions({
  userId,
  isActive,
  isSelf,
}: {
  userId: string;
  isActive: boolean;
  isSelf: boolean;
}) {
  const router = useRouter();

  async function handleToggle(checked: boolean) {
    const result = await setMemberActiveAction(userId, checked);
    if (result.success) router.refresh();
    else toast.error(result.error);
  }

  async function handleRemove() {
    const result = await removeMemberAction(userId);
    if (result.success) {
      toast.success("Membro removido.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (isSelf) {
    return <span className="text-xs text-muted-foreground">Você</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <Switch checked={isActive} onCheckedChange={handleToggle} />
      <Button variant="ghost" size="icon" onClick={handleRemove}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}
