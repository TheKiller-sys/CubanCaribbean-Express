"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { MAIN_NAV } from "@/lib/constants";
import { ButtonLink } from "@/components/ui/button";

export type NavCategory = { slug: string; name: string; count: number };
export type HeaderData = {
  appliance: NavCategory[];
  food: NavCategory[];
  brands: { slug: string; name: string }[];
};

export function SiteHeader({ data }: { data: HeaderData }) {
  const [open, setOpen] = useState(false);
  const [mega, setMega] = useState<null | "catalog" | "appliance" | "food">(null);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy-950/85 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Inicio">
          <span className="relative flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-br from-electric-500 to-cyan-500 shadow-glow">
            <span className="font-display text-[0.9375rem] font-bold text-white">C</span>
          </span>
          <span className="leading-none">
            <span className="block text-[0.9375rem] font-semibold tracking-[-0.01em] text-white">
              CubanCaribbean
            </span>
            <span className="block text-[0.625rem] font-medium uppercase tracking-[0.24em] text-cyan-300/80">
              Express
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" onMouseLeave={() => setMega(null)}>
          {MAIN_NAV.map((item) => {
            const isCatalog = item.href === "/catalogo";
            const isAppliance = item.href === "/electrodomesticos";
            const isFood = item.href === "/alimentos";
            const hasMega = isCatalog || isAppliance || isFood;
            const key = isCatalog ? "catalog" : isAppliance ? "appliance" : isFood ? "food" : null;
            return (
              <div key={item.href} className="relative">
                <Link
                  href={item.href}
                  onMouseEnter={() => setMega(key)}
                  onFocus={() => setMega(key)}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-3 py-2 text-[0.8125rem] font-medium transition-colors",
                    pathname === item.href
                      ? "text-white"
                      : "text-silver-300 hover:text-white",
                  )}
                >
                  {item.label}
                  {hasMega && <ChevronDown className="h-3 w-3 opacity-50" />}
                </Link>
              </div>
            );
          })}
          <AnimatePresence>
            {mega && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-0 right-0 top-16 border-b border-white/10 bg-navy-950/98 shadow-xl backdrop-blur-xl"
              >
                <div className="container grid gap-8 py-8 md:grid-cols-3">
                  <MegaColumn
                    title="Electrodomésticos"
                    items={data.appliance.map((c) => ({
                      href: `/catalogo?category=${c.slug}`,
                      label: c.name,
                      badge: c.count,
                    }))}
                    footer={{ href: "/electrodomesticos", label: "Ver división completa" }}
                  />
                  <MegaColumn
                    title="Alimentos"
                    items={data.food.map((c) => ({
                      href: `/catalogo?category=${c.slug}`,
                      label: c.name,
                      badge: c.count,
                    }))}
                    footer={{ href: "/alimentos", label: "Ver división completa" }}
                  />
                  <div>
                    <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-cyan-300/70">
                      Marcas
                    </p>
                    <ul className="mt-4 grid grid-cols-2 gap-y-2">
                      {data.brands.slice(0, 8).map((brand) => (
                        <li key={brand.slug}>
                          <Link
                            href={`/marcas/${brand.slug}`}
                            className="text-[0.8125rem] text-silver-300 transition-colors hover:text-white"
                          >
                            {brand.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                    <Link
                      href="/cotizacion"
                      className="mt-6 inline-flex items-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-2 text-[0.8125rem] font-medium text-cyan-200 transition-colors hover:bg-cyan-400/15"
                    >
                      Solicitar cotización
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/cotizacion"
            className="hidden h-9 items-center rounded-md bg-white px-4 text-[0.8125rem] font-semibold text-navy-950 transition-colors hover:bg-silver-100 sm:inline-flex"
          >
            Cotizar
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 text-white lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/10 bg-navy-950 lg:hidden"
          >
            <div className="container space-y-1 py-4">
              {MAIN_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-2 py-2.5 text-sm text-silver-200 hover:bg-white/5 hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
              <div className="pt-2">
                <ButtonLink href="/cotizacion" variant="gold" size="md" className="w-full">
                  Solicitar cotización
                </ButtonLink>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

function MegaColumn({
  title,
  items,
  footer,
}: {
  title: string;
  items: { href: string; label: string; badge: number }[];
  footer: { href: string; label: string };
}) {
  return (
    <div>
      <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-cyan-300/70">{title}</p>
      <ul className="mt-4 space-y-2">
        {items.slice(0, 7).map((item) => (
          <li key={item.href} className="flex items-center justify-between gap-3">
            <Link
              href={item.href}
              className="text-[0.8125rem] text-silver-300 transition-colors hover:text-white"
            >
              {item.label}
            </Link>
            <span className="text-[0.6875rem] text-silver-500">{item.badge}</span>
          </li>
        ))}
      </ul>
      <Link
        href={footer.href}
        className="mt-4 inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-electric-300 transition-colors hover:text-electric-200"
      >
        {footer.label}
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
