// Prueba E2E de subida de imágenes de producto contra un servidor real.
// Requiere: `npx next start -p 3100` y la base de datos sembrada.
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const EMAIL = process.env.SMOKE_EMAIL ?? "admin@cubancaribbean.example";
const PASSWORD = process.env.SMOKE_PASSWORD ?? "Admin1234!Cambiar";

const prisma = new PrismaClient();
const results = [];

function record(name, ok, detail = "") {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
}

/** /uploads/products/x.png → storage/uploads/products/x.png */
function diskPathFor(url) {
  return path.join(process.cwd(), "storage", url.replace(/^\//, ""));
}

async function main() {
  // 1. Login real
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const cookies = login.headers.getSetCookie?.() ?? [];
  const sessionCookie = cookies.map((c) => c.split(";")[0]).join("; ");
  record("login admin", login.status === 200 && sessionCookie.length > 0, `status ${login.status}`);
  if (!sessionCookie) throw new Error("sin cookie de sesión");

  const product = await prisma.product.findFirst({ select: { id: true, name: true } });
  if (!product) throw new Error("no hay productos en la base");
  console.log(`producto de prueba: ${product.name} (${product.id})`);

  const before = await prisma.productImage.count({ where: { productId: product.id } });

  // 2. Subida válida
  const png = readFileSync("tmp-test.png");
  let form = new FormData();
  form.append("file", new Blob([png], { type: "image/png" }), "prueba.png");

  const upload = await fetch(`${BASE}/api/admin/products/${product.id}/images`, {
    method: "POST",
    headers: { cookie: sessionCookie },
    body: form,
  });
  const uploadBody = await upload.json().catch(() => ({}));
  record(
    "subida PNG válida → 201",
    upload.status === 201 && Boolean(uploadBody.image?.url),
    `status ${upload.status} url ${uploadBody.image?.url ?? "-"}`,
  );
  const imageId = uploadBody.image?.id;
  const imageUrl = uploadBody.image?.url;

  if (imageUrl) {
    const diskPath = diskPathFor(imageUrl);
    const onDisk = existsSync(diskPath);
    const served = await fetch(`${BASE}${imageUrl}`);
    const contentType = served.headers.get("content-type") ?? "";
    record("archivo escrito en disco", onDisk, diskPath);
    record(
      "imagen servida por HTTP",
      served.ok && contentType.includes("image"),
      `status ${served.status} ${contentType}`,
    );
    record(
      "cache inmutable en la respuesta",
      (served.headers.get("cache-control") ?? "").includes("immutable"),
      served.headers.get("cache-control") ?? "-",
    );
  }

  const afterUpload = await prisma.productImage.count({ where: { productId: product.id } });
  record("fila creada en ProductImage", afterUpload === before + 1, `${before} → ${afterUpload}`);

  const firstIsPrimary = await prisma.productImage.findMany({
    where: { productId: product.id, isPrimary: true },
    select: { id: true },
  });
  record(
    "la primera imagen queda como principal",
    before > 0 || (firstIsPrimary.length === 1 && firstIsPrimary[0].id === imageId),
    `${firstIsPrimary.length} principal(es)`,
  );

  // 3. Rechazo de archivo que no es imagen (MIME declarado falsificado)
  const bad = readFileSync("tmp-bad.txt");
  form = new FormData();
  form.append("file", new Blob([bad], { type: "image/png" }), "falsa.png");
  const rejected = await fetch(`${BASE}/api/admin/products/${product.id}/images`, {
    method: "POST",
    headers: { cookie: sessionCookie },
    body: form,
  });
  const rejectedBody = await rejected.json().catch(() => ({}));
  record(
    "MIME falsificado rechazado → 400",
    rejected.status === 400 && rejectedBody.code === "UNSUPPORTED",
    `status ${rejected.status} code ${rejectedBody.code ?? "-"}`,
  );

  // 4. Sin sesión
  form = new FormData();
  form.append("file", new Blob([png], { type: "image/png" }), "prueba.png");
  const anon = await fetch(`${BASE}/api/admin/products/${product.id}/images`, {
    method: "POST",
    body: form,
  });
  record("subida sin sesión → 401", anon.status === 401, `status ${anon.status}`);

  // 5. Marcar principal
  if (imageId) {
    const patch = await fetch(`${BASE}/api/admin/products/${product.id}/images`, {
      method: "PATCH",
      headers: { cookie: sessionCookie, "Content-Type": "application/json" },
      body: JSON.stringify({ imageId }),
    });
    record("marcar principal → 200", patch.status === 200, `status ${patch.status}`);
  }

  // 6. Path traversal en el servidor de medios
  const traversal = await fetch(`${BASE}/uploads/products/..%2f..%2fpackage.json`);
  record("path traversal bloqueado → 404", traversal.status === 404, `status ${traversal.status}`);

  // 7. Borrado
  if (imageId) {
    const del = await fetch(
      `${BASE}/api/admin/products/${product.id}/images?imageId=${encodeURIComponent(imageId)}`,
      { method: "DELETE", headers: { cookie: sessionCookie } },
    );
    record("eliminar imagen → 200", del.status === 200, `status ${del.status}`);

    const dbGone = await prisma.productImage.findUnique({ where: { id: imageId } });
    record("fila eliminada de la base", dbGone === null);

    const after = await prisma.productImage.count({ where: { productId: product.id } });
    record("conteo vuelve al inicial", after === before, `${before} → ${after}`);

    if (imageUrl) {
      const diskPath = diskPathFor(imageUrl);
      record("archivo borrado del disco", !existsSync(diskPath), diskPath);
      const gone = await fetch(`${BASE}${imageUrl}`);
      record("la URL deja de servirse → 404", gone.status === 404, `status ${gone.status}`);
    }
  }

  // 8. Auditoría
  const logs = await prisma.auditLog.findMany({
    where: { action: { in: ["catalog.image.upload", "catalog.image.delete"] } },
    orderBy: { createdAt: "desc" },
    take: 4,
    select: { action: true },
  });
  record(
    "eventos de auditoría registrados",
    logs.some((l) => l.action === "catalog.image.upload") &&
      logs.some((l) => l.action === "catalog.image.delete"),
    logs.map((l) => l.action).join(", "),
  );

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} comprobaciones OK`);
  if (failed.length > 0) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error("ERROR:", error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
