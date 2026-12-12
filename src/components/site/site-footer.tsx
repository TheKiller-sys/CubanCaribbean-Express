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
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-electric-500 to-cyan-500">
                <span className="font-display text-[0.9375rem] font-bold text-white">C</span>
              </span>
              <span>
                <span className="block text-[0.9375rem] font-semibold text-white">CubanCaribbean</span>
                <span className="block text-[0.625rem] uppercase tracking-[0.24em] text-cyan-300/80">
                  Express
                </span>
              </span>
            </div>
            <p className="mt-5 max-w-sm text-[0.875rem] leading-relaxed text-silver-400">
              Importación y distribución de electrodomésticos y alimentos para el mercado cubano.
              Abastecimiento internacional, control documental y logística coordinada.
            </p>
            <ul className="mt-6 space-y-2.5 text-[0.8125rem]">
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400/70" />
                <a href={`mailto:${company.email}`} className="hover:text-white">
                  {company.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400/70" />
                <span className={isPlaceholder(company.phone) ? "text-silver-500" : ""}>
                  {company.phone}
                  {isPlaceholder(company.phone) && (
                    <span className="ml-1.5 rounded bg-white/5 px-1.5 py-0.5 text-[0.625rem] uppercase tracking-wider text-silver-500">
                      pendiente
                    </span>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400/70" />
                <span className={isPlaceholder(company.address) ? "text-silver-500" : ""}>
                  {company.address}
                </span>
              </li>
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            <FooterColumn title="Empresa" links={FOOTER_NAV.empresa} />
            <FooterColumn title="Catálogo" links={FOOTER_NAV.catalogo} />
            <FooterColumn title="Legal" links={FOOTER_NAV.legal} />
          </div>
        </div>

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
