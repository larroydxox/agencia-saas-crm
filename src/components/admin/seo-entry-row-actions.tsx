"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import type { SeoEntryStatus } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateSeoEntryStatusAction, deleteSeoEntryAction } from "@/server/actions/seo-actions";

export function SeoEntryRowActions({
  tenantId,
  entryId,
  status,
}: {
  tenantId: string;
  entryId: string;
  status: SeoEntryStatus;
}) {
  const router = useRouter();

  async function handleStatusChange(value: string) {
    const result = await updateSeoEntryStatusAction(tenantId, entryId, value as SeoEntryStatus);
    if (result.success) router.refresh();
    else toast.error(result.error);
  }

  async function handleDelete() {
    const result = await deleteSeoEntryAction(tenantId, entryId);
    if (result.success) {
      toast.success("Removido.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select defaultValue={status} onValueChange={handleStatusChange}>
        <SelectTrigger className="h-8 w-40 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="PLANNED">Planejado</SelectItem>
          <SelectItem value="IN_PROGRESS">Em andamento</SelectItem>
          <SelectItem value="DONE">Concluído</SelectItem>
        </SelectContent>
      </Select>
      <Button variant="ghost" size="icon" onClick={handleDelete}>
        <Trash2 className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
}
