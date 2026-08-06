"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2 } from "lucide-react";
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
import { updateTenantAction } from "@/server/actions/tenant-actions";

interface TenantEditable {
  id: string;
  name: string;
  industry: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  primaryColor: string;
}

export function EditTenantDialog({ tenant }: { tenant: TenantEditable }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await updateTenantAction(tenant.id, formData);
    setPending(false);
    if (result.success) {
      toast.success("Dados do tenant atualizados.");
      setOpen(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar {tenant.name}</DialogTitle>
          <DialogDescription>Dados cadastrais do tenant.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input id="name" name="name" defaultValue={tenant.name} required />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="industry">Ramo</Label>
            <Input id="industry" name="industry" defaultValue={tenant.industry ?? ""} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="phone">Telefone</Label>
              <Input id="phone" name="phone" defaultValue={tenant.phone ?? ""} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" defaultValue={tenant.email ?? ""} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="address">Endereço</Label>
            <Input id="address" name="address" defaultValue={tenant.address ?? ""} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="primaryColor">Cor de marca</Label>
            <Input
              id="primaryColor"
              name="primaryColor"
              type="color"
              defaultValue={tenant.primaryColor}
              className="h-10 w-20 p-1"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
