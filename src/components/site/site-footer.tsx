import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { FOOTER_NAV } from "@/lib/constants";
import { company, isPlaceholder } from "@/lib/env";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10 bg-navy-950 text-silver-300">
      <div className="container py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2fr]">
          <div>
            <Link href="/" className="inline-block mb-2">
              <img 
                src="/cuba.png" 
                alt="Cuban Caribbean Express" 
                className="h-16 w-auto object-contain"
              />
            </Link>

        <div className="mt-14 flex flex-col gap-4 border-t border-white/10 pt-6 text-[0.75rem] text-silver-500 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {company.legalName}. Todos los derechos reservados.
          </p>
          <p className="max-w-xl text-silver-500">
            La información del catálogo está sujeta a disponibilidad y verificación técnica.
            Los tiempos de entrega se confirman por escrito en cada cotización.
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: { href: string; label: string }[];
}) {
  return (
    <div>
      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-cyan-300/70">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-[0.8125rem] text-silver-400 transition-colors hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
