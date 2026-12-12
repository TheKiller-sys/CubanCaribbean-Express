import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { TaxonomyForm } from "@/components/admin/taxonomy-form";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function NewBrandPage() {
  await requirePermission("catalog:write");

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        href="/admin/marcas"
        className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a marcas
      </Link>
      <h1 className="font-display text-2xl font-semibold text-navy-900">Nueva marca</h1>
      <TaxonomyForm kind="brand" />
    </div>
  );
}
