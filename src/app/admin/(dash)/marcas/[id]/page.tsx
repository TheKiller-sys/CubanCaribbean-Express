import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TaxonomyForm } from "@/components/admin/taxonomy-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deleteBrandAction } from "@/app/admin/actions";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function EditBrandPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("catalog:read");
  const { id } = await params;

  const brand = await prisma.brand.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });

  if (!brand) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link
        href="/admin/marcas"
        className="inline-flex items-center gap-1.5 text-[0.8125rem] font-medium text-silver-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Volver a marcas
      </Link>

      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">{brand.name}</h1>
        <p className="mt-1 font-mono text-[0.75rem] text-silver-500">
          {brand.slug} · {brand._count.products} producto(s)
        </p>
      </div>

      <TaxonomyForm
        kind="brand"
        item={{
          id: brand.id,
          name: brand.name,
          slug: brand.slug,
          country: brand.country,
          description: brand.description,
          logoUrl: brand.logoUrl,
          isActive: brand.isActive,
        }}
      />

      <div className="rounded-xl border border-red-200 bg-red-50/60 p-5">
        <h2 className="text-[0.9375rem] font-semibold text-red-800">Zona de riesgo</h2>
        <p className="mt-1 text-[0.8125rem] text-red-700">
          {brand._count.products > 0
            ? `Esta marca tiene ${brand._count.products} producto(s). Cámbiales la marca antes de eliminarla, o desactívala.`
            : "Eliminar es permanente. La marca no tiene productos asociados."}
        </p>
        <form action={deleteBrandAction} className="mt-3">
          <input type="hidden" name="id" value={brand.id} />
          <ConfirmSubmit
            className="border-red-300 bg-white px-3 py-1.5 text-[0.75rem]"
            message={`¿Eliminar la marca «${brand.name}»? Esta acción no se puede deshacer.`}
          >
            Eliminar marca
          </ConfirmSubmit>
        </form>
      </div>
    </div>
  );
}
