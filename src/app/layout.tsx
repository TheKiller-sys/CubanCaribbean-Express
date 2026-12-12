import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { env, company } from "@/lib/env";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  axes: ["SOFT", "WONK"],
});

export const metadata: Metadata = {
  metadataBase: new URL(env.appUrl),
  title: {
    default: `${env.appName} — Importación y distribución de electrodomésticos y alimentos`,
    template: `%s · ${env.appName}`,
  },
  description:
    "Plataforma de importación y distribución de electrodomésticos y alimentos para Cuba. Cotización comercial, control de inventario y logística internacional verificada.",
  applicationName: env.appName,
  authors: [{ name: company.legalName }],
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: env.appName,
    title: `${env.appName} — Importación y distribución`,
    description:
      "Electrodomésticos y alimentos con abastecimiento internacional, control documental y logística coordinada.",
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#080f22",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="min-h-screen bg-white font-sans">
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        {children}
      </body>
    </html>
  );
}
