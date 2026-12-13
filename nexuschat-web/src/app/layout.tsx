import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";

const titulo = Bricolage_Grotesque({ subsets: ["latin"], variable: "--fonte-titulo" });
const corpo = Figtree({ subsets: ["latin"], variable: "--fonte-corpo" });

export const metadata: Metadata = {
  title: "Kova",
  description: "Chat em tempo real para jogar e conversar com os amigos",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
