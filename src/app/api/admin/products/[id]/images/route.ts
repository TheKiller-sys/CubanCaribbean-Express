import { NextResponse } from "next/server";

import { audit } from "@/lib/audit";
import { prisma } from "@/lib/db";
import { requestContext, requirePermission } from "@/lib/auth/session";
import { StorageError, removeStoredImage, storeProductImage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function authError(error: unknown): NextResponse | null {
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }
  if (error instanceof Error && error.message === "FORBIDDEN") {
    return NextResponse.json({ error: "Sin permisos sobre el catálogo." }, { status: 403 });
  }
  return null;
}

/**
 * Defensa CSRF adicional: la cookie de sesión es SameSite=Lax, pero exigimos
 * que el Origin coincida con el Host para operaciones de escritura.
 */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // curl / pruebas internas sin Origin
  const host = request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request, { params }: Params) {
  let user;
  try {
    user = await requirePermission("catalog:write");
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    throw error;
  }

  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    select: { id: true, name: true, sku: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Se esperaba multipart/form-data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Adjunta un archivo en el campo «file»." }, { status: 400 });
  }

  try {
    const stored = await storeProductImage(product.id, file);
    const { context } = { context: await requestContext() };

    const existing = await prisma.productImage.count({ where: { productId: product.id } });
    const isPrimary = existing === 0;

    const image = await prisma.productImage.create({
      data: {
        productId: product.id,
        url: stored.url,
        alt: product.name,
        isPrimary,
        sortOrder: existing,
      },
      select: { id: true, url: true, alt: true, isPrimary: true },
    });

    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "catalog.image.upload",
      entity: "ProductImage",
      entityId: image.id,
      metadata: { productId: product.id, sku: product.sku, url: stored.url, bytes: stored.bytes },
      ip: context.ip,
      userAgent: context.userAgent,
    });

    return NextResponse.json({ image }, { status: 201 });
  } catch (error) {
    if (error instanceof StorageError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 400 });
    }
    console.error("[product-image.upload]", error);
    return NextResponse.json(
      { error: "No se pudo guardar la imagen en el almacenamiento." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  let user;
  try {
    user = await requirePermission("catalog:write");
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    throw error;
  }

  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }

  const { id } = await params;

  let body: { imageId?: string };
  try {
    body = (await request.json()) as { imageId?: string };
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (!body.imageId) {
    return NextResponse.json({ error: "Falta imageId." }, { status: 400 });
  }

  const image = await prisma.productImage.findFirst({
    where: { id: body.imageId, productId: id },
    select: { id: true, productId: true },
  });
  if (!image) {
    return NextResponse.json({ error: "Imagen no encontrada en este producto." }, { status: 404 });
  }

  await prisma.$transaction([
    prisma.productImage.updateMany({
      where: { productId: image.productId },
      data: { isPrimary: false },
    }),
    prisma.productImage.update({ where: { id: image.id }, data: { isPrimary: true } }),
  ]);

  const { context } = { context: await requestContext() };
  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: "catalog.image.primary",
    entity: "ProductImage",
    entityId: image.id,
    metadata: { productId: image.productId },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: Params) {
  let user;
  try {
    user = await requirePermission("catalog:write");
  } catch (error) {
    const response = authError(error);
    if (response) return response;
    throw error;
  }

  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  }

  const { id } = await params;
  const imageId = new URL(request.url).searchParams.get("imageId");
  if (!imageId) {
    return NextResponse.json({ error: "Falta el parámetro imageId." }, { status: 400 });
  }

  const image = await prisma.productImage.findFirst({
    where: { id: imageId, productId: id },
    select: { id: true, url: true, productId: true, isPrimary: true },
  });
  if (!image) {
    return NextResponse.json({ error: "Imagen no encontrada en este producto." }, { status: 404 });
  }

  await prisma.productImage.delete({ where: { id: image.id } });
  await removeStoredImage(image.url);

  // Si se borró la principal, ascender la primera restante.
  if (image.isPrimary) {
    const next = await prisma.productImage.findFirst({
      where: { productId: image.productId },
      orderBy: { sortOrder: "asc" },
      select: { id: true },
    });
    if (next) {
      await prisma.productImage.update({ where: { id: next.id }, data: { isPrimary: true } });
    }
  }

  const { context } = { context: await requestContext() };
  await audit({
    userId: user.id,
    actorEmail: user.email,
    action: "catalog.image.delete",
    entity: "ProductImage",
    entityId: image.id,
    metadata: { productId: image.productId, url: image.url },
    ip: context.ip,
    userAgent: context.userAgent,
  });

  return NextResponse.json({ ok: true });
}
