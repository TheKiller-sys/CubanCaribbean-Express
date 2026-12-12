// Smoke test del panel: crea y elimina una categoría invocando la server action
// por HTTP, igual que el navegador.
const base = "http://localhost:3000";

const ids = (html) => [...new Set([...html.matchAll(/\$ACTION_ID_([a-f0-9]{40,})/g)].map((m) => m[1]))];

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

const post = (path, cookie, action, fields) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return fetch(base + path, {
    method: "POST",
    headers: { cookie, "Next-Action": action },
    body,
    redirect: "manual",
  });
};

async function main() {
  const { status, cookie } = await login();
  console.log("login:", status);

  const newHtml = await get("/admin/categorias/nuevo", cookie);
  const candidates = ids(newHtml);
  console.log("ids de acción encontrados:", candidates.length);

  const slug = `smoke-${Date.now()}`;
  let used = null;

  for (const action of candidates) {
    const res = await post("/admin/categorias/nuevo", cookie, action, {
      name: `Categoría smoke ${slug}`,
      slug,
      division: "FOOD",
      description: "Creada por smoke test.",
      sortOrder: "99",
      isActive: "on",
    });
    const list = await get("/admin/categorias", cookie);
    if (list.includes(slug)) {
      console.log(`CREADA con action ${action.slice(0, 8)}… (HTTP ${res.status})`);
      used = action;
      break;
    }
  }

  if (!used) {
    console.log("NO SE PUDO CREAR vía server action");
    return;
  }

  // Eliminar: localizar id de la fila y la acción del botón Eliminar.
  const list = await get("/admin/categorias", cookie);
  const rowId = list.match(new RegExp(`${slug}[\\s\\S]{0,2000}?name="id" value="([a-z0-9]+)"`))?.[1];
  console.log("id de la fila:", rowId ?? "no encontrado");
  if (!rowId) return;

  for (const action of ids(list)) {
    await post("/admin/categorias", cookie, action, { id: rowId });
    const after = await get("/admin/categorias", cookie);
    if (!after.includes(slug)) {
      console.log(`ELIMINADA con action ${action.slice(0, 8)}…`);
      return;
    }
  }
  console.log("NO SE PUDO ELIMINAR vía server action");
}

main().catch((e) => console.error("FALLO:", e.message));
