import { DiceRollerOverlay } from "@/components/dice-roller-overlay";
import "@/styles/bestiary.css";
import { EffectTooltip } from "@/components/effect-tooltip";
import "./effect-tooltip.css";
import type { Metadata } from "next";
import "./aqwa-repertoire.css";
import "./bestiary.css";
import "./combat-cinema.css";
import "./cursed-runes.css";
import "./gaeria.css";
import "./globals.css";
import "./ignaria.css";
import "./noble-dossiers.css";
import "./royal-armaments.css";
import "./royal-signatures.css";
import "./skills.css";
import "./vampire.css";
import "./dossier-ornaments.css";

import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: {
    default: "Karmalização — Arquivo do Mundo",
    template: "%s | Karmalização",
  },
  description:
    "Livro de regras completo e criação de personagens para o sistema Karmalização.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="antialiased">
        {children}
        <DiceRollerOverlay />
        <EffectTooltip />
        <Toaster theme="dark" richColors position="top-right" />
      </body>
    </html>
  );
}
