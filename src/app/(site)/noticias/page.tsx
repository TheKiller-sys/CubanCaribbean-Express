import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { PageHero } from "@/components/site/page-shell";
import { db, schema } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Noticias", description: "Noticias, operaciones y actualidad.",
  alternates: { canonical: "/noticias" },
};
export const dynamic = "force-dynamic";

export default async function NewsPage() {
  const articles = await db.select().from(schema.articles).where(eq(schema.articles.status, "PUBLISHED")).orderBy(desc(schema.articles.publishedAt));
  return (
    <>
      <PageHero eyebrow="Actualidad" title="Noticias y operaciones"
        description="Comunicaciones oficiales sobre catálogo, logística y actividad comercial."
        breadcrumbs={[{ label: "Noticias" }]} />
      <section className="bg-white py-16">
        <div className="container">
          {articles.length === 0 ? (
            <p className="rounded-xl border border-dashed border-silver-300 bg-silver-50/50 p-12 text-center text-[0.875rem] text-silver-600">Todavía no hay noticias.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((a) => (
                <Link key={a.id} href={`/noticias/${a.slug}`} className="group rounded-xl border border-silver-200 p-6 hover:border-silver-300 hover:bg-silver-50/40">
                  <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-electric-600">{a.category}</p>
                  <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-navy-900 group-hover:text-electric-700">{a.title}</h2>
                  <p className="mt-2 line-clamp-3 text-[0.8125rem] leading-relaxed text-silver-600">{a.excerpt}</p>
                  <p className="mt-4 text-[0.75rem] text-silver-500">{formatDate(a.publishedAt)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
