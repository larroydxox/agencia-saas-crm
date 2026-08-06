"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Trash2, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createCustomFieldAction, deleteCustomFieldAction } from "@/server/actions/custom-field-actions";

interface CustomField {
  id: string;
  key: string;
  label: string;
  fieldType: string;
  isRequired: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  TEXT: "Texto",
  NUMBER: "Número",
  DATE: "Data",
  SELECT: "Lista",
  BOOLEAN: "Sim/Não",
};

export function CustomFieldsManager({ fields }: { fields: CustomField[] }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function handleCreate(formData: FormData) {
    setPending(true);
    const result = await createCustomFieldAction(formData);
    setPending(false);
    if (result.success) {
      toast.success("Campo criado.");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function handleDelete(id: string) {
    const result = await deleteCustomFieldAction(id);
    if (result.success) {
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col divide-y divide-border">
        {fields.length === 0 && (
          <p className="py-4 text-sm text-muted-foreground">Nenhum campo customizado ainda.</p>
        )}
        {fields.map((field) => (
          <div key={field.id} className="flex items-center justify-between py-2.5">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium">{field.label}</span>
              <Badge variant="outline" className="text-[10px]">
                {TYPE_LABELS[field.fieldType] ?? field.fieldType}
              </Badge>
              {field.isRequired && (
                <Badge variant="secondary" className="text-[10px]">
                  Obrigatório
                </Badge>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(field.id)}>
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <form action={handleCreate} className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="label">Nome do campo</Label>
          <Input id="label" name="label" required placeholder="Ex: Data de check-in" className="w-48" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="fieldType">Tipo</Label>
          <Select name="fieldType" defaultValue="TEXT">
            <SelectTrigger id="fieldType" className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TEXT">Texto</SelectItem>
              <SelectItem value="NUMBER">Número</SelectItem>
              <SelectItem value="DATE">Data</SelectItem>
              <SelectItem value="SELECT">Lista</SelectItem>
              <SelectItem value="BOOLEAN">Sim/Não</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2 pb-2">
          <Switch id="isRequired" name="isRequired" />
          <Label htmlFor="isRequired">Obrigatório</Label>
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Plus className="h-4 w-4" />}
          Adicionar
        </Button>
      </form>
    </div>
  );
}
