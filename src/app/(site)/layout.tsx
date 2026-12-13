export const dynamic = "force-dynamic";

import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { getBrands, getCategories } from "@/lib/services/catalog";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [categories, brands] = await Promise.all([getCategories(), getBrands()]);

  const navData = {
    appliance: categories
      .filter((c) => c.division === "APPLIANCE")
      .map((c) => ({ slug: c.slug, name: c.name, count: c._count.products })),
    food: categories
      .filter((c) => c.division === "FOOD")
      .map((c) => ({ slug: c.slug, name: c.name, count: c._count.products })),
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
