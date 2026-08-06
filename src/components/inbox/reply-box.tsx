"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Send, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendReplyAction } from "@/server/actions/inbox-actions";

export function ReplyBox({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const [body, setBody] = React.useState("");
  const [pending, setPending] = React.useState(false);

  async function handleSend() {
    if (!body.trim()) return;
    setPending(true);
    const result = await sendReplyAction(conversationId, body);
    setPending(false);
    if (result.success) {
      setBody("");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex flex-col gap-2 border-t border-border p-3">
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Escreva uma resposta..."
        rows={3}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void handleSend();
          }
        }}
      />
      <Button onClick={handleSend} disabled={pending || !body.trim()} className="self-end">
        {pending ? <Loader2 className="animate-spin" /> : <Send className="h-4 w-4" />}
        Enviar
      </Button>
    </div>
  );
}
