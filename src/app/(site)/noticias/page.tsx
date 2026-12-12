import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/page-shell";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Noticias",
  description: "Noticias, operaciones y actualidad de CubanCaribbean Express.",
  alternates: { canonical: "/noticias" },
};

export const revalidate = 120;

export default async function NewsPage() {
  const articles = await prisma.article.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    select: {
      id: true,
      slug: true,
      title: true,
      excerpt: true,
      category: true,
      publishedAt: true,
    },
  });

  return (
    <>
      <PageHero
        eyebrow="Actualidad"
        title="Noticias y operaciones"
        description="Comunicaciones oficiales sobre catálogo, logística y actividad comercial."
        breadcrumbs={[{ label: "Noticias" }]}
      />

      <section className="bg-white py-16">
        <div className="container">
          {articles.length === 0 ? (
            <p className="rounded-xl border border-dashed border-silver-300 bg-silver-50/50 p-12 text-center text-[0.875rem] text-silver-600">
              Todavía no hay noticias publicadas.
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {articles.map((article) => (
                <Link
                  key={article.id}
                  href={`/noticias/${article.slug}`}
                  className="group rounded-xl border border-silver-200 p-6 transition-colors hover:border-silver-300 hover:bg-silver-50/40"
                >
                  <p className="text-[0.6875rem] uppercase tracking-[0.14em] text-electric-600">
                    {article.category}
                  </p>
                  <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-navy-900 group-hover:text-electric-700">
                    {article.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-[0.8125rem] leading-relaxed text-silver-600">
                    {article.excerpt}
                  </p>
                  <p className="mt-4 text-[0.75rem] text-silver-500">{formatDate(article.publishedAt)}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
