import Link from "next/link";
import { Mail, MessageSquare, Globe, Inbox as InboxIcon } from "lucide-react";

import { requireTenantUser } from "@/lib/session";
import { listConversations, getConversationDetail } from "@/server/services/inbox.service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReplyBox } from "@/components/inbox/reply-box";
import { cn, formatDateTime, getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export const dynamic = "force-dynamic";

const CHANNEL_ICON: Record<string, typeof Mail> = {
  EMAIL: Mail,
  SMS: MessageSquare,
  WHATSAPP: MessageSquare,
  WEBSITE_FORM: Globe,
};

const CHANNEL_LABEL: Record<string, string> = {
  EMAIL: "Email",
  SMS: "SMS",
  WHATSAPP: "WhatsApp",
  WEBSITE_FORM: "Formulário do site",
};

export default async function InboxPage({ searchParams }: { searchParams: { c?: string } }) {
  const session = await requireTenantUser();
  const conversations = await listConversations(session.user.tenantId);

  const selectedId = searchParams.c ?? conversations[0]?.id;
  const detail = selectedId ? await getConversationDetail(session.user.tenantId, selectedId) : null;

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Inbox</h1>
        <p className="text-sm text-muted-foreground">
          Email e formulários do site unificados numa só caixa de entrada.
        </p>
      </div>

      <Card className="flex min-h-0 flex-1 overflow-hidden p-0">
        <div className="flex w-full max-w-xs shrink-0 flex-col overflow-y-auto border-r border-border">
          {conversations.length === 0 && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <InboxIcon className="h-8 w-8" />
              Nenhuma conversa ainda.
            </div>
          )}
          {conversations.map((c) => {
            const Icon = CHANNEL_ICON[c.channel] ?? Mail;
            const lastMessage = c.messages[0];
            return (
              <Link
                key={c.id}
                href={`/app/inbox?c=${c.id}`}
                className={cn(
                  "flex flex-col gap-1 border-b border-border p-3 text-sm transition-colors hover:bg-accent",
                  c.id === selectedId && "bg-accent",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium">
                    <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                    {c.lead?.name ?? "Lead removido"}
                  </span>
                  {c.status === "OPEN" && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                </div>
                {lastMessage && (
                  <p className="truncate text-xs text-muted-foreground">{lastMessage.body}</p>
                )}
                <span className="text-[10px] text-muted-foreground">{formatDateTime(c.lastMessageAt)}</span>
              </Link>
            );
          })}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {!detail ? (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
              Selecione uma conversa
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-border p-4">
                <Avatar>
                  <AvatarFallback>{getInitials(detail.lead?.name ?? "?")}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{detail.lead?.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {detail.lead?.email ?? detail.lead?.phone ?? "sem contato"}
                  </p>
                </div>
                <Badge variant="outline" className="ml-auto">
                  {CHANNEL_LABEL[detail.channel] ?? detail.channel}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
                {detail.messages.map((m) => (
                  <div
                    key={m.id}
                    className={cn(
                      "max-w-[75%] rounded-lg px-3 py-2 text-sm",
                      m.direction === "OUTBOUND"
                        ? "self-end bg-primary text-primary-foreground"
                        : "self-start bg-muted",
                    )}
                  >
                    {m.subject && <p className="mb-1 text-xs font-semibold opacity-80">{m.subject}</p>}
                    <p className="whitespace-pre-wrap">{m.body}</p>
                    <p className="mt-1 text-[10px] opacity-70">
                      {formatDateTime(m.createdAt)}
                      {m.isSimulated && " · simulado"}
                    </p>
                  </div>
                ))}
              </div>

              <ReplyBox conversationId={detail.id} />
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
