"use client";

import * as React from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CopyableField } from "@/components/shared/copyable-field";
import { createTenantAction } from "@/server/actions/tenant-actions";

interface PlanOption {
  id: string;
  name: string;
}

const initialState = { success: false as const, error: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending && <Loader2 className="animate-spin" />}
      Criar tenant
    </Button>
  );
}

export function CreateTenantDialog({ plans }: { plans: PlanOption[] }) {
  const [open, setOpen] = React.useState(false);
  const [state, formAction] = useFormState(createTenantAction, initialState);

  React.useEffect(() => {
    if (!state.success && state.error) {
      toast.error(state.error);
    }
  }, [state]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
  }

  const created = state.success ? state.data : null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Novo tenant
        </Button>
      </DialogTrigger>
      <DialogContent>
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Tenant criado! 🎉</DialogTitle>
              <DialogDescription>
                Copie as credenciais abaixo e envie pro cliente — essa senha só aparece agora.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <CopyableField label="Email de acesso" value={created.adminEmail} />
              <CopyableField label="Senha temporária" value={created.tempPassword} />
            </div>
            <Button
              onClick={() => {
                setOpen(false);
              }}
            >
              Concluir
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Novo tenant</DialogTitle>
              <DialogDescription>
                Cadastra um novo cliente da agência e o primeiro usuário administrador dele.
              </DialogDescription>
            </DialogHeader>
            <form action={formAction} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Nome do negócio</Label>
                <Input id="name" name="name" required placeholder="Ex: Pousada Vista Mar" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="industry">Ramo (opcional)</Label>
                <Input id="industry" name="industry" placeholder="Ex: Hospedagem / Airbnb" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="phone">Telefone</Label>
                  <Input id="phone" name="phone" placeholder="+55 11 90000-0000" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="planId">Plano inicial</Label>
                  <Select name="planId">
                    <SelectTrigger id="planId">
                      <SelectValue placeholder="Sem plano (trial)" />
                    </SelectTrigger>
                    <SelectContent>
                      {plans.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="h-px bg-border" />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="adminName">Nome do responsável</Label>
                <Input id="adminName" name="adminName" required placeholder="Ex: Maria Silva" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="adminEmail">Email do responsável</Label>
                <Input
                  id="adminEmail"
                  name="adminEmail"
                  type="email"
                  required
                  placeholder="maria@negocio.com"
                />
              </div>
              <SubmitButton />
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
