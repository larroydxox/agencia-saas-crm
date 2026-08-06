import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Phone, Mail, Globe, MessageCircle, Link2 } from "lucide-react";

import { getPublicDigitalCard, registerCardView } from "@/server/services/digital-card.service";
import { getInitials } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: { tenantSlug: string; cardSlug: string };
}): Promise<Metadata> {
  const result = await getPublicDigitalCard(params.tenantSlug, params.cardSlug);
  if (!result) return {};
  return { title: `${result.card.fullName} — Cartão digital` };
}

export default async function DigitalCardPage({
  params,
}: {
  params: { tenantSlug: string; cardSlug: string };
}) {
  const result = await getPublicDigitalCard(params.tenantSlug, params.cardSlug);
  if (!result) notFound();

  const { tenant, card } = result;
  void registerCardView(card.id);

  const social = (card.socialLinks as { instagram?: string } | null) ?? {};

  const links = [
    card.phone && { href: `tel:${card.phone}`, icon: Phone, label: "Ligar" },
    card.whatsapp && {
      href: `https://wa.me/${card.whatsapp.replace(/\D/g, "")}`,
      icon: MessageCircle,
      label: "WhatsApp",
    },
    card.email && { href: `mailto:${card.email}`, icon: Mail, label: "Email" },
    card.website && { href: card.website, icon: Globe, label: "Site" },
    social.instagram && { href: social.instagram, icon: Link2, label: "Instagram" },
  ].filter(Boolean) as { href: string; icon: typeof Phone; label: string }[];

  return (
    <div
      className="flex min-h-screen flex-col items-center gap-6 px-6 py-16"
      style={{ background: `linear-gradient(180deg, ${card.themeColor}15 0%, transparent 45%)` }}
    >
      <div
        className="flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold text-white shadow-lg"
        style={{ backgroundColor: card.themeColor }}
      >
        {getInitials(card.fullName)}
      </div>

      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-2xl font-bold">{card.fullName}</h1>
        {card.jobTitle && <p className="text-sm font-medium text-muted-foreground">{card.jobTitle}</p>}
        <p className="text-xs uppercase tracking-wide text-muted-foreground">{tenant.name}</p>
      </div>

      {card.bio && <p className="max-w-sm text-center text-sm text-muted-foreground">{card.bio}</p>}

      <div className="flex w-full max-w-sm flex-col gap-3">
        {links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target={link.href.startsWith("http") ? "_blank" : undefined}
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm transition-transform hover:scale-[1.02]"
          >
            <link.icon className="h-5 w-5" style={{ color: card.themeColor }} />
            <span className="text-sm font-medium">{link.label}</span>
          </a>
        ))}
        {links.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">Nenhum contato cadastrado ainda.</p>
        )}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">Cartão de visita digital · {tenant.name}</p>
    </div>
  );
}
