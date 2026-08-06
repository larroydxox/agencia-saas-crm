"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Plus, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { createPlanAction } from "@/server/actions/plan-actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="animate-spin" />}
      Criar plano
    </Button>
  );
}

export function CreatePlanDialog() {
  const [open, setOpen] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    const result = await createPlanAction(formData);
    if (result.success) {
      toast.success("Plano criado.");
      setOpen(false);
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Novo plano
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo plano</DialogTitle>
          <DialogDescription>Planos ficam disponíveis pra atribuir aos tenants.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Nome</Label>
              <Input id="name" name="name" required placeholder="Ex: Mensal Plus" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="interval">Intervalo</Label>
              <Select name="interval" defaultValue="MONTHLY">
                <SelectTrigger id="interval">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MONTHLY">Mensal</SelectItem>
                  <SelectItem value="QUARTERLY">Trimestral</SelectItem>
                  <SelectItem value="SEMIANNUAL">Semestral</SelectItem>
                  <SelectItem value="ANNUAL">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="priceReais">Preço (R$, valor total do ciclo)</Label>
            <Input id="priceReais" name="priceReais" type="number" step="0.01" min="0" required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stripePriceId">Stripe Price ID (opcional)</Label>
            <Input id="stripePriceId" name="stripePriceId" placeholder="price_..." />
            <p className="text-xs text-muted-foreground">
              Crie o Price no Stripe Dashboard (modo teste) e cole o ID aqui — sem isso o tenant
              não consegue assinar esse plano pelo Stripe.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maxUsers">Máx. usuários</Label>
              <Input id="maxUsers" name="maxUsers" type="number" defaultValue={5} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maxLeadsPerMo">Leads/mês</Label>
              <Input id="maxLeadsPerMo" name="maxLeadsPerMo" type="number" defaultValue={500} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="maxSmsPerMo">SMS/mês</Label>
              <Input id="maxSmsPerMo" name="maxSmsPerMo" type="number" defaultValue={200} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="includesVoice" name="includesVoice" />
            <Label htmlFor="includesVoice">Inclui resposta automática de voz</Label>
          </div>
          <DialogFooter>
            <SubmitButton />
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
