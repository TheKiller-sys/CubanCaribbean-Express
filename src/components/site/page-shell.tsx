import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { company, env } from "@/lib/env";

export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-1.5 text-[0.75rem]">
      <Link href="/" className="text-silver-500 transition-colors hover:text-navy-900">
        Inicio
      </Link>
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
          <ChevronRight className="h-3 w-3 text-silver-400" />
          {item.href ? (
            <Link href={item.href} className="text-silver-500 transition-colors hover:text-navy-900">
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-medium text-navy-900">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumbs,
  children,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumbs?: { href?: string; label: string }[];
  children?: React.ReactNode;
  align?: "left" | "center";
}) {
  return (
    <section className="border-b border-silver-200 bg-gradient-to-b from-silver-50 to-white">
      <div className="container py-12 lg:py-16">
        {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
        <div className={cn("mt-5", align === "center" && "mx-auto max-w-3xl text-center")}>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="mt-2 font-display text-display-lg font-semibold text-navy-900">{title}</h1>
          {description && (
            <p className="mt-4 max-w-2xl text-[1.0625rem] leading-relaxed text-silver-600">
              {description}
            </p>
          )}
          {children && <div className="mt-7">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export function OrganizationJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.legalName,
    url: env.appUrl,
    email: company.email,
    description:
      "Importación y distribución de electrodomésticos y alimentos para el mercado cubano.",
    areaServed: { "@type": "Country", name: "Cuba" },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function ArticleJsonLd() {
  return <OrganizationJsonLd />;
}

export function ProductJsonLd({
  name,
  description,
  sku,
  brand,
  priceCents,
  currency,
  availability,
  slug,
}: {
  name: string;
  description: string;
  sku: string;
  brand?: string | null;
  priceCents?: number | null;
  currency: string;
  availability: string;
  slug: string;
}) {
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    sku,
    brand: brand ? { "@type": "Brand", name: brand } : undefined,
    url: `${env.appUrl}/productos/${slug}`,
    offers: {
      "@type": "Offer",
      priceCurrency: currency,
      ...(priceCents ? { price: (priceCents / 100).toFixed(2) } : {}),
      availability:
        availability === "IN_STOCK"
          ? "https://schema.org/InStock"
          : availability === "ON_ORDER"
            ? "https://schema.org/PreOrder"
            : "https://schema.org/LimitedAvailability",
      url: `${env.appUrl}/productos/${slug}`,
    },
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
