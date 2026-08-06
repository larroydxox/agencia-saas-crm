"use client";

import * as React from "react";
import { useFormState, useFormStatus } from "react-dom";
import { Plus, Loader2 } from "lucide-react";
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
import { CopyableField } from "@/components/shared/copyable-field";
import { inviteStaffMemberAction } from "@/server/actions/team-actions";

const initialState = { success: false as const, error: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending && <Loader2 className="animate-spin" />}
      Convidar
    </Button>
  );
}

export function InviteStaffDialog() {
  const [open, setOpen] = React.useState(false);
  const [state, formAction] = useFormState(inviteStaffMemberAction, initialState);

  React.useEffect(() => {
    if (!state.success && state.error) toast.error(state.error);
  }, [state]);

  const created = state.success ? state.data : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> Convidar membro
        </Button>
      </DialogTrigger>
      <DialogContent>
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Membro convidado! 🎉</DialogTitle>
              <DialogDescription>Envie essas credenciais — a senha só aparece agora.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-3">
              <CopyableField label="Email de acesso" value={created.email} />
              <CopyableField label="Senha temporária" value={created.tempPassword} />
            </div>
            <Button onClick={() => setOpen(false)}>Concluir</Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Convidar membro da equipe</DialogTitle>
              <DialogDescription>
                Cria um acesso de equipe (TENANT_STAFF) com permissões limitadas.
              </DialogDescription>
            </DialogHeader>
            <form action={formAction} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" name="name" required />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required />
              </div>
              <SubmitButton />
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
