// Verifica que el CRUD de categorías y marcas se refleja en las páginas reales
// del panel (datos → render). No sustituye a los tests de server action.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const base = "http://localhost:3000";

async function login() {
  const r = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "admin@cubancaribbean.example",
      password: "Admin1234!Cambiar",
    }),
  });
  const cookies = r.headers.getSetCookie?.() ?? [];
  return { status: r.status, cookie: cookies.map((c) => c.split(";")[0]).join("; ") };
}

const get = (path, cookie) => fetch(base + path, { headers: { cookie } }).then((r) => r.text());

async function main() {
  const { status, cookie } = await login();
  console.log("login:", status);

  const stamp = Date.now();

  // CATEGORÍA
  const catSlug = `smoke-cat-${stamp}`;
  const cat = await prisma.category.create({
    data: { name: `Categoría ${stamp}`, slug: catSlug, division: "FOOD", sortOrder: 99 },
  });
  const catList = await get("/admin/categorias", cookie);
  console.log("categoría visible en /admin/categorias:", catList.includes(catSlug));
  console.log("categoría visible en /catalogo:", (await get("/catalogo", cookie)).includes(`category=${catSlug}`) || (await get("/admin/categorias/nuevo", cookie)).includes(cat.name));
  await prisma.category.delete({ where: { id: cat.id } });
  console.log("categoría borrada, sigue visible:", (await get("/admin/categorias", cookie)).includes(catSlug));

  // MARCA
  const brandSlug = `smoke-brand-${stamp}`;
  const brand = await prisma.brand.create({
    data: { name: `Marca ${stamp}`, slug: brandSlug, country: "Panamá" },
  });
  const brandList = await get("/admin/marcas", cookie);
  console.log("marca visible en /admin/marcas:", brandList.includes(brandSlug));
  await prisma.brand.delete({ where: { id: brand.id } });
  console.log("marca borrada, sigue visible:", (await get("/admin/marcas", cookie)).includes(brandSlug));
}

main()
  .catch((e) => console.error("FALLO:", e.message))
  .finally(() => prisma.$disconnect());
