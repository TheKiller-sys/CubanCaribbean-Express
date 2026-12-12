// Comprueba que las páginas clave responden tras un build de producción.
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

const login = await fetch(`${BASE}/api/auth/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: "admin@cubancaribbean.example",
    password: "Admin1234!Cambiar",
  }),
});
const cookie = (login.headers.getSetCookie?.() ?? []).map((c) => c.split(";")[0]).join("; ");

const product = await fetch(`${BASE}/api/products?limit=1`)
  .then((r) => r.json())
  .then((d) => (Array.isArray(d.items) ? d.items[0] : Array.isArray(d) ? d[0] : null))
  .catch(() => null);

const checks = [
  ["GET /", `${BASE}/`, null],
  ["GET /catalogo", `${BASE}/catalogo`, null],
  ["GET /admin/login", `${BASE}/admin/login`, null],
  ["GET /admin/catalogo", `${BASE}/admin/catalogo`, cookie],
  ["GET /admin/catalogo/[id]", `${BASE}/admin/catalogo/${product?.id ?? ""}`, cookie],
];

let failures = 0;
for (const [name, url, auth] of checks) {
  const response = await fetch(url, auth ? { headers: { cookie: auth } } : undefined);
  const ok = response.status === 200;
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} → ${response.status}`);
}

console.log(`\n${checks.length - failures}/${checks.length} rutas OK`);
if (failures > 0) process.exitCode = 1;
