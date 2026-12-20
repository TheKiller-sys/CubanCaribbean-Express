import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AVAILABILITY_LABEL, AVAILABILITY_TONE, DIVISION_LABEL } from "@/lib/constants";
import { cn, formatMoney } from "@/lib/utils";
import type { ProductCardData } from "@/lib/services/catalog";

export function ProductCard({
  product,
  className,
  priority = false,
}: {
  product: ProductCardData;
  className?: string;
  priority?: boolean;
}) {
  const image = product.images[0];

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-xl border border-silver-200 bg-white transition-all duration-300 ease-premium hover:-translate-y-0.5 hover:border-silver-300 hover:shadow-md",
        className,
      )}
    >
      <Link href={`/productos/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-silver-100">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image.url}
            alt={image.alt ?? product.name}
            loading={priority ? "eager" : "lazy"}
            className="h-full w-full object-cover transition-transform duration-500 ease-premium group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-silver-100 to-silver-200">
            <span className="font-display text-2xl text-silver-400">{product.name.slice(0, 1)}</span>
          </div>
        )}
        <span className="absolute left-3 top-3">
          <Badge tone="neutral" className="bg-white/90 text-[0.625rem] backdrop-blur sm:text-xs">
            {DIVISION_LABEL[product.division]}
          </Badge>
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
          <p className="text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-silver-500">
            {product.brand?.name ?? product.category.name}
          </p>
          <Badge tone={AVAILABILITY_TONE[product.availability]} dot className="text-[0.625rem] sm:text-xs">
            {AVAILABILITY_LABEL[product.availability]}
          </Badge>
        </div>

        <h3 className="mt-1.5 text-sm font-semibold leading-snug tracking-[-0.01em] text-navy-900 sm:text-[0.9375rem]">
          <Link href={`/productos/${product.slug}`} className="hover:text-electric-700">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-silver-600 sm:text-[0.8125rem]">
          {product.shortDescription}
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div>
            <p className="text-[0.625rem] uppercase tracking-[0.1em] text-silver-500 sm:text-[0.6875rem]">
              {product.isQuoteOnly ? "Precio" : "Desde"}
            </p>
            <p className="text-sm font-semibold text-navy-900 sm:text-[0.9375rem]">
              {product.isQuoteOnly ? "Bajo cotización" : formatMoney(product.priceCents, product.currency)}
            </p>
          </div>
          <Link
            href={`/productos/${product.slug}`}
            aria-label={`Ver ${product.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md border border-silver-300 text-navy-700 transition-colors group-hover:border-navy-900 group-hover:bg-navy-900 group-hover:text-white sm:h-9 sm:w-9"
          >
            <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
