export const dynamic = "force-dynamic";

import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { getBrands, getCategories } from "@/lib/services/catalog";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [categories, brands] = await Promise.all([getCategories(), getBrands()]);

  const grouped = categories.reduce((acc, c) => {
    if (!acc[c.division]) acc[c.division] = [];
    acc[c.division].push({ slug: c.slug, name: c.name, count: c._count.products });
    return acc;
  }, {} as Record<string, { slug: string; name: string; count: number }[]>);

  const navData = {
    groups: Object.entries(grouped).map(([division, items]) => ({ division, items })),
    brands: brands.map((b) => ({ slug: b.slug, name: b.name })),
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader data={navData} />
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
