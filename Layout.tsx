import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "ArgentoAI — Studio 3D & Fotografia AI per la Moda | Storefront Shopify",
  description:
    "Clona il workflow di fotografia di prodotto in 3D e AI in italiano con tema bianco-argento e backend Shopify.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body className={`${inter.className} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}
