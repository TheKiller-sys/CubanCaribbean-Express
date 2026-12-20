import Link from "next/link";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { Breadcrumbs, PageHero, OrganizationJsonLd } from "@/components/site/page-shell";
import { ProductCard } from "@/components/site/product-card";
import { Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import { SectionHeading } from "@/components/ui/section";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroVisual } from "@/components/site/hero-visual";
import { COMPANY_PILLARS, HERO_STATS } from "@/lib/content/site";
import { IMPORT_STAGES, COVERAGE_REGIONS } from "@/lib/constants";
import { getCatalogStats, getCategories, getFeaturedProducts } from "@/lib/services/catalog";
import { db, schema } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Importación y distribución para Cuba",
  description: "Abastecimiento internacional de electrodomésticos y alimentos.",
  alternates: { canonical: "/" },
};
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, stats, categories, articles] = await Promise.all([
    getFeaturedProducts(6), getCatalogStats(), getCategories(),
    db.select().from(schema.articles).where(eq(schema.articles.status, "PUBLISHED")).orderBy(desc(schema.articles.publishedAt)).limit(3),
  ]);

  return (
    <>
      <OrganizationJsonLd />
      <section className="relative overflow-hidden surface-dark">
        <div className="absolute inset-0 bg-grid-fine bg-grid opacity-[0.35]" aria-hidden />
        <div className="pointer-events-none absolute -right-24 top-0 hidden h-[560px] w-[560px] opacity-90 lg:block"><HeroVisual className="h-full w-full" /></div>
        <div className="container relative py-20 lg:py-28">
          <Reveal><span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.6875rem] font-medium uppercase tracking-[0.18em] text-cyan-200"><span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />Importación · Distribución · Cuba</span></Reveal>
          <div className="mt-7 max-w-3xl">
            <Reveal delay={0.05}><h1 className="font-display text-display-xl font-semibold text-white">Abastecimiento internacional con control operativo real.</h1></Reveal>
            <Reveal delay={0.12}><p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-silver-300">Importamos y distribuimos electrodomésticos y alimentos para el mercado cubano. Cada operación se documenta.</p></Reveal>
            <Reveal delay={0.18}><div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href="/cotizacion" size="lg" variant="gold">Solicitar cotización</ButtonLink>
              <ButtonLink href="/catalogo" size="lg" variant="outlineInvert">Explorar catálogo</ButtonLink>
            </div></Reveal>
          </div>
          <Reveal delay={0.24}><dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-8 border-t border-white/10 pt-8 md:grid-cols-4">
            {HERO_STATS.map((stat) => (<div key={stat.label}><dt className="text-[0.6875rem] uppercase tracking-[0.16em] text-silver-400">{stat.label}</dt><dd className="mt-1.5 font-display text-2xl font-semibold text-white">{stat.value}</dd></div>))}
          </dl></Reveal>
        </div>
      </section>

      <section className="border-b border-silver-200 bg-white py-20 lg:py-24"><div className="container">
        <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <Reveal><div>
            <p className="eyebrow">La compañía</p>
            <h2 className="mt-3 font-display text-display-md font-semibold text-navy-900">Dos divisiones, un mismo estándar de control.</h2>
            <p className="mt-5 text-[1.0625rem] leading-relaxed text-silver-600">Operamos electrodomésticos y alimentos con protocolos diferenciados.</p>
            <div className="mt-8 flex flex-wrap gap-3"><ButtonLink href="/empresa" variant="secondary">Conocer la empresa</ButtonLink><ButtonLink href="/logistica" variant="ghost">Ver el proceso</ButtonLink></div>
          </div></Reveal>
          <Stagger className="grid gap-4 sm:grid-cols-2">{COMPANY_PILLARS.map((p) => (<StaggerItem key={p.title}><div className="h-full rounded-xl border border-silver-200 bg-silver-50/60 p-6"><p className="font-display text-lg font-semibold text-navy-900">{p.title}</p><p className="mt-2 text-[0.875rem] leading-relaxed text-silver-600">{p.description}</p></div></StaggerItem>))}</Stagger>
        </div>
      </div></section>

      <section className="bg-white py-20 lg:py-24"><div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6"><SectionHeading eyebrow="Catálogo" title="Categorías principales" description={`${stats.products} productos, ${stats.brands} marcas, ${stats.categories} categorías.`} /><ButtonLink href="/catalogo" variant="secondary">Ver catálogo</ButtonLink></div>
        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {Array.from(new Set(categories.map((c) => c.division))).map((division) => {
            const list = categories.filter((c) => c.division === division).slice(0, 6);
            return (
              <div key={division} className="rounded-2xl border border-silver-200 p-7">
                <div className="flex items-center justify-between"><h3 className="font-display text-xl font-semibold text-navy-900">{division === "APPLIANCE" ? "Electrodomésticos" : division === "FOOD" ? "Alimentos" : division}</h3><Badge tone={division === "APPLIANCE" ? "brand" : "success"}>{list.length} categorías</Badge></div>
                <ul className="mt-5 divide-y divide-silver-100">{list.map((c) => (<li key={c.id}><Link href={`/catalogo?category=${c.slug}`} className="group flex items-center justify-between gap-4 py-2.5"><span className="text-[0.875rem] text-navy-800 group-hover:text-electric-700">{c.name}</span><span className="text-[0.75rem] text-silver-500">{c._count.products}</span></Link></li>))}</ul>
                <Link href={`/catalogo?division=${division}`} className="mt-5 inline-flex text-[0.8125rem] font-medium text-electric-700">Ver división completa →</Link>
              </div>
            );
          })}
        </div>
      </div></section>

      {featured.length > 0 && (<section className="border-y border-silver-200 bg-silver-50/60 py-20 lg:py-24"><div className="container">
        <SectionHeading eyebrow="Selección" title="Productos destacados" description="Referencias con mayor rotación comercial." />
        <div className="mt-12 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">{featured.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </div></section>)}

      <section className="bg-white py-20 lg:py-24"><div className="container">
        <SectionHeading eyebrow="Operación" title="El proceso de importación, paso a paso" description="Cada etapa tiene responsable, documento y punto de control." />
        <div className="mt-12 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-4">{IMPORT_STAGES.map((stage, index) => (<Reveal key={stage.step} delay={index * 0.04}><div className="border-t-2 border-navy-900/10 pt-4"><p className="font-mono text-[0.6875rem] font-semibold tracking-[0.16em] text-electric-600">{stage.step}</p><h3 className="mt-2 text-[0.9375rem] font-semibold text-navy-900">{stage.title}</h3><p className="mt-1.5 text-[0.8125rem] leading-relaxed text-silver-600">{stage.description}</p></div></Reveal>))}</div>
        <div className="mt-12"><ButtonLink href="/logistica" variant="secondary">Detalle del proceso</ButtonLink></div>
      </div></section>

      <section className="surface-dark py-20 lg:py-24"><div className="container">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div><SectionHeading invert eyebrow="Cobertura" title="Dónde entregamos" description="La cobertura se confirma por pedido." /><ButtonLink href="/cobertura" variant="outlineInvert" className="mt-8">Ver cobertura</ButtonLink></div>
          <ul className="divide-y divide-white/10 border-y border-white/10">{COVERAGE_REGIONS.map((r) => (<li key={r.name} className="flex items-start justify-between gap-6 py-4"><div><p className="text-[0.9375rem] font-medium text-white">{r.name}</p><p className="mt-0.5 text-[0.8125rem] text-silver-400">{r.detail}</p></div><Badge tone={r.status === "activa" ? "success" : "warning"} className="shrink-0">{r.status === "activa" ? "Activa" : "Condicionada"}</Badge></li>))}</ul>
        </div>
      </div></section>

      {articles.length > 0 && (<section className="bg-white py-20 lg:py-24"><div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6"><SectionHeading eyebrow="Actualidad" title="Noticias y operaciones" /><ButtonLink href="/noticias" variant="ghost">Todas las noticias</ButtonLink></div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{articles.map((a) => (<Link key={a.id} href={`/noticias/${a.slug}`} className="group rounded-xl border border-silver-200 p-6 hover:border-silver-300 hover:bg-silver-50/50"><p className="text-[0.6875rem] uppercase tracking-[0.14em] text-electric-600">{a.category}</p><h3 className="mt-2 font-display text-lg font-semibold leading-snug text-navy-900 group-hover:text-electric-700">{a.title}</h3><p className="mt-2 line-clamp-3 text-[0.8125rem] leading-relaxed text-silver-600">{a.excerpt}</p><p className="mt-4 text-[0.75rem] text-silver-500">{formatDate(a.publishedAt)}</p></Link>))}</div>
      </div></section>)}

      <section className="border-t border-silver-200 bg-gradient-to-b from-white to-silver-50 py-20"><div className="container">
        <div className="overflow-hidden rounded-2xl border border-navy-900/10 bg-navy-900 px-8 py-14 text-center shadow-lg sm:px-14">
          <p className="eyebrow-invert">Siguiente paso</p>
          <h2 className="mx-auto mt-3 max-w-2xl font-display text-display-md font-semibold text-white">Arma tu solicitud con varios productos y recíbela por escrito.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3"><ButtonLink href="/cotizacion" variant="gold" size="lg">Solicitar cotización</ButtonLink><ButtonLink href="/contacto" variant="outlineInvert" size="lg">Hablar con el equipo</ButtonLink></div>
        </div>
      </div></section>
    </>
  );
}
