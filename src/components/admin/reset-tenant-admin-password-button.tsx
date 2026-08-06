"use client";

import * as React from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CopyableField } from "@/components/shared/copyable-field";
import { resetTenantAdminPasswordAction } from "@/server/actions/tenant-actions";

export function ResetTenantAdminPasswordButton({
  tenantId,
  userId,
  userEmail,
}: {
  tenantId: string;
  userId: string;
  userEmail: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [tempPassword, setTempPassword] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleClick() {
    setBusy(true);
    const result = await resetTenantAdminPasswordAction(tenantId, userId);
    setBusy(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    if (!result.data) {
      toast.error("Resposta inesperada do servidor.");
      return;
    }
    setTempPassword(result.data.tempPassword);
    setOpen(true);
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={handleClick} disabled={busy}>
        <KeyRound className="mr-1.5 h-3.5 w-3.5" /> Redefinir senha
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Senha redefinida</DialogTitle>
            <DialogDescription>
              Envie a nova senha temporária pro usuário. Ela só é exibida agora.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <CopyableField label="Email" value={userEmail} />
            {tempPassword && <CopyableField label="Nova senha temporária" value={tempPassword} />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
