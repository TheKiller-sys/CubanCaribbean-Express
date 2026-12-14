import { NextResponse } from "next/server";
import { eq, and, count } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { audit } from "@/lib/audit";
import { requestContext, requirePermission } from "@/lib/auth/session";
import { StorageError, removeStoredImage, storeProductImage } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type P = { params: Promise<{ id: string }> };
const authErr = (e: unknown) =>
  e instanceof Error && e.message === "UNAUTHORIZED" ? NextResponse.json({ error: "No autenticado." }, { status: 401 }) :
  e instanceof Error && e.message === "FORBIDDEN" ? NextResponse.json({ error: "Sin permisos." }, { status: 403 }) : null;

const sameOrigin = (r: Request) => {
  const o = r.headers.get("origin"); if (!o) return true;
  try { return new URL(o).host === r.headers.get("host"); } catch { return false; }
};

export async function POST(request: Request, { params }: P) {
  let user; try { user = await requirePermission("catalog:write"); } catch (e) { const r = authErr(e); if (r) return r; throw e; }
  if (!sameOrigin(request)) return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  const { id } = await params;
  const p = (await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1))[0];
  if (!p) return NextResponse.json({ error: "Producto no encontrado." }, { status: 404 });
  
  let fd: FormData; 
  try { fd = await request.formData(); } catch { return NextResponse.json({ error: "Se esperaba multipart." }, { status: 400 }); }
  const file = fd.get("file"); 
  if (!(file instanceof File)) return NextResponse.json({ error: "Adjunta 'file'." }, { status: 400 });
  
  try {
    const stored = await storeProductImage(p.id, file);
    const c = await requestContext();
    const existingImages = await db.select().from(schema.productImages).where(eq(schema.productImages.productId, p.id));
    const isPrimary = existingImages.length === 0;
    // Si por alguna razón no hay ninguna principal, forzamos esta a serlo.
    if (!isPrimary && !existingImages.some(img => img.isPrimary)) {
      await db.update(schema.productImages).set({ isPrimary: true }).where(eq(schema.productImages.id, existingImages[0].id));
    }
    const img = (await db.insert(schema.productImages).values({ productId: p.id, url: stored.url, alt: p.name, isPrimary, sortOrder: existingImages.length }).returning())[0];
    
    await audit({ userId: user.id, actorEmail: user.email, action: "catalog.image.upload", entity: "ProductImage", entityId: img.id, metadata: { productId: p.id }, ip: c.ip, userAgent: c.userAgent });
    return NextResponse.json({ image: img }, { status: 201 });
  } catch (e) {
    if (e instanceof StorageError) return NextResponse.json({ error: e.message, code: e.code }, { status: 400 });
    console.error(e); return NextResponse.json({ error: "No se pudo guardar." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: P) {
  let user; try { user = await requirePermission("catalog:write"); } catch (e) { const r = authErr(e); if (r) return r; throw e; }
  if (!sameOrigin(request)) return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  const { id } = await params;
  let body: { imageId?: string }; try { body = await request.json(); } catch { return NextResponse.json({ error: "JSON inválido." }, { status: 400 }); }
  if (!body.imageId) return NextResponse.json({ error: "Falta imageId." }, { status: 400 });
  const img = (await db.select().from(schema.productImages).where(and(eq(schema.productImages.id, body.imageId), eq(schema.productImages.productId, id))).limit(1))[0];
  if (!img) return NextResponse.json({ error: "Imagen no encontrada." }, { status: 404 });
  await db.update(schema.productImages).set({ isPrimary: false }).where(eq(schema.productImages.productId, img.productId));
  await db.update(schema.productImages).set({ isPrimary: true }).where(eq(schema.productImages.id, img.id));
  const c = await requestContext();
  await audit({ userId: user.id, actorEmail: user.email, action: "catalog.image.primary", entity: "ProductImage", entityId: img.id, metadata: { productId: img.productId }, ip: c.ip, userAgent: c.userAgent });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request, { params }: P) {
  let user; try { user = await requirePermission("catalog:write"); } catch (e) { const r = authErr(e); if (r) return r; throw e; }
  if (!sameOrigin(request)) return NextResponse.json({ error: "Origen no permitido." }, { status: 403 });
  const { id } = await params;
  const imageId = new URL(request.url).searchParams.get("imageId");
  if (!imageId) return NextResponse.json({ error: "Falta imageId." }, { status: 400 });
  const img = (await db.select().from(schema.productImages).where(and(eq(schema.productImages.id, imageId), eq(schema.productImages.productId, id))).limit(1))[0];
  if (!img) return NextResponse.json({ error: "Imagen no encontrada." }, { status: 404 });
  await db.delete(schema.productImages).where(eq(schema.productImages.id, img.id));
  await removeStoredImage(img.url);
  if (img.isPrimary) {
    const [next] = await db.select().from(schema.productImages).where(eq(schema.productImages.productId, img.productId)).limit(1);
    if (next) await db.update(schema.productImages).set({ isPrimary: true }).where(eq(schema.productImages.id, next.id));
  }
  const c = await requestContext();
  await audit({ userId: user.id, actorEmail: user.email, action: "catalog.image.delete", entity: "ProductImage", entityId: img.id, metadata: { productId: img.productId }, ip: c.ip, userAgent: c.userAgent });
  return NextResponse.json({ ok: true });
}
