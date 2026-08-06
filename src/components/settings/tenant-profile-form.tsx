"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateOwnTenantAction } from "@/server/actions/tenant-settings-actions";

interface TenantProfile {
  name: string;
  industry: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  primaryColor: string;
}

export function TenantProfileForm({ tenant }: { tenant: TenantProfile }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleSubmit(formData: FormData) {
    setPending(true);
    const result = await updateOwnTenantAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Dados salvos.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <form action={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Nome do negócio</Label>
          <Input id="name" name="name" defaultValue={tenant.name} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="industry">Ramo</Label>
          <Input id="industry" name="industry" defaultValue={tenant.industry ?? ""} />
        </div>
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
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? <Loader2 className="animate-spin" /> : <Save className="h-4 w-4" />}
        Salvar
      </Button>
    </form>
  );
}
