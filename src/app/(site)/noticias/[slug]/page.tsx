import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { Breadcrumbs } from "@/components/site/page-shell";
import { db, schema } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

type P = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
  const { slug } = await params;
  const [a] = await db.select().from(schema.articles).where(and(eq(schema.articles.slug, slug), eq(schema.articles.status, "PUBLISHED"))).limit(1);
  if (!a) return { title: "Noticia no encontrada" };
  return {
    title: a.title, description: a.excerpt,
    alternates: { canonical: `/noticias/${a.slug}` },
    openGraph: { title: a.title, description: a.excerpt, type: "article" },
  };
}

export default async function ArticlePage({ params }: { params: P }) {
  const { slug } = await params;
  const [article] = await db.select().from(schema.articles).where(and(eq(schema.articles.slug, slug), eq(schema.articles.status, "PUBLISHED"))).limit(1);
  if (!article) notFound();

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Article",
    headline: article.title, description: article.excerpt,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    author: { "@type": "Organization", name: env.appName },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="border-b border-silver-200 bg-silver-50/60">
        <div className="container py-4">
          <Breadcrumbs items={[{ href: "/noticias", label: "Noticias" }, { label: article.title }]} />
        </div>
      </div>
      <article className="bg-white py-14">
        <div className="container max-w-3xl">
          <p className="eyebrow">{article.category}</p>
          <h1 className="mt-3 font-display text-display-md font-semibold text-navy-900">{article.title}</h1>
          <p className="mt-4 text-[0.8125rem] text-silver-500">{formatDate(article.publishedAt)}</p>
          <div className="prose-editorial mt-8">
            {article.body.split("\n").filter((line) => line.trim().length > 0).map((paragraph, index) =>
              paragraph.startsWith("## ")
                ? <h2 key={index}>{paragraph.replace("## ", "")}</h2>
                : <p key={index}>{paragraph}</p>
            )}
          </div>
        </div>
      </article>
    </>
  );
}
