"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createSequenceAction } from "@/server/actions/automation-actions";

export function CreateSequenceDialog() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await createSequenceAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Sequência criada. Adicione os passos em seguida.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Nova sequência
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova sequência de follow-up</DialogTitle>
          <DialogDescription>
            Depois de criar, adicione os passos (mensagens agendadas) clicando em &ldquo;Passos&rdquo;.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" required placeholder="Ex: Boas-vindas automáticas" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="trigger">Gatilho</Label>
            <Select name="trigger" defaultValue="LEAD_CREATED">
              <SelectTrigger id="trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="LEAD_CREATED">Quando um lead é criado</SelectItem>
                <SelectItem value="STAGE_CHANGED">Quando o estágio do lead muda</SelectItem>
                <SelectItem value="MANUAL">Só manual (sem gatilho automático)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Criar sequência
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
