"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { deleteTemplateAction } from "@/server/actions/automation-actions";

export function DeleteTemplateButton({ id }: { id: string }) {
  const router = useRouter();

  async function handleDelete() {
    const result = await deleteTemplateAction(id);
    if (result.success) {
      toast.success("Modelo excluído.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Button variant="ghost" size="icon" onClick={handleDelete}>
      <Trash2 className="h-4 w-4 text-destructive" />
    </Button>
  );
}
