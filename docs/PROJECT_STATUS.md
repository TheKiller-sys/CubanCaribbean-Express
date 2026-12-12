# Estado del proyecto

Actualizado tras la fase de implementación inicial.

---

## Fase 0 — Inspección y base

- [x] Verificación del entorno (Node 26, npm 10.9, Docker con Postgres 16 y Redis)
- [x] Proyecto vacío detectado (solo `project.json` y `.aether/manifest.json`)
- [x] Instancia PostgreSQL aislada (`ccx-postgres`, puerto 55432)
- [x] Esquema Prisma (24 modelos, 8 enums) aplicado con `db push`
- [x] Seed con 12 productos, 3 usuarios, 3 clientes, 2 cotizaciones, 1 embarque

## Fase 1 — Design system y shell

- [x] Tokens de color (navy, electric, cyan, emerald, silver, gold), tipografía, sombras, radios
- [x] Primitivas: Button, Input, Select, Textarea, Checkbox, Badge, Card, Table, Pagination,
      EmptyState, Stat, SectionHeading
- [x] Motion: `Reveal`, `Stagger`, `StaggerItem` con `useReducedMotion`
- [x] Header con mega menú, footer corporativo, skip link, focus visible

## Fase 2 — Sitio público

- [x] `/` home con 14 bloques (hero 3D, divisiones, categorías, destacados, proceso, cobertura, noticias, CTA)
- [x] `/empresa`, `/logistica`, `/cobertura`, `/proveedores`, `/contacto`
- [x] `/catalogo`, `/electrodomesticos`, `/alimentos` con filtros, orden, paginación
- [x] `/productos/[slug]` con ficha técnica, JSON-LD, relacionados
- [x] `/marcas/[slug]`
- [x] `/cotizacion` con carrito multi-producto
- [x] `/noticias`, `/noticias/[slug]`
- [x] `/preguntas-frecuentes` (con FAQPage JSON-LD), `/privacidad`, `/terminos`
- [x] `sitemap.xml`, `robots.txt`, 404 personalizada

## Fase 3 — Núcleo comercial

- [x] `POST /api/quotations` con Zod + rate limit + auditoría + notificación interna
- [x] `createQuotationRequest` transaccional (cliente upsert + cotización + evento)
- [x] Máquina de estados de cotización con transiciones validadas en servidor
- [x] `updateQuotation` con recálculo de subtotal/impuestos/flete y versionado
- [x] `convertQuotationToOrder` transaccional (pedido + estado + evento + cliente activo)
- [x] PDF de cotización con `pdf-lib` (A4, cabecera corporativa, totales, condiciones)

## Fase 4 — Inventario y logística

- [x] Movimientos con bloqueo `FOR UPDATE`, saldo anterior/nuevo, lote y responsable
- [x] Sincronización automática de `availability` del producto con el stock agregado
- [x] Alertas de stock bajo y lotes próximos a vencer (FEFO)
- [x] Modelo de envíos + documentos (confidenciales por defecto)
- [x] Formulario público de proveedores con persistencia y notificación

## Fase 5 — Panel administrativo

- [x] Login con Argon2id, bloqueo por intentos, rate limit por IP
- [x] Sidebar con RBAC (oculta lo no permitido; autorización real en servidor)
- [x] Dashboard: productos, stock, cotizaciones pendientes, conversión, embudo,
      solicitudes por semana, top productos, alertas, actividad reciente
- [x] Cotizaciones: lista con filtros + detalle con editor (precios, impuesto, flete, estado)
- [x] Catálogo: lista + formulario crear/editar + activar/desactivar
- [x] Inventario: stock por producto, movimientos, formulario de ajuste
- [x] Pedidos, clientes, proveedores, envíos, contenido, auditoría, usuarios

## Fase 6 — Calidad

- [x] `tsc --noEmit` sin errores
- [x] `next build` sin errores (19 páginas generadas)
- [x] Suite de tests con Vitest — **185 tests, 5 archivos, todos en verde**
- [x] Base de datos de test aislada (`ccx_test`, puerto 55432) vía `npm run test:setup`
- [ ] Tests e2e con Playwright — **pendiente**
- [ ] Medición de Core Web Vitals — **pendiente**
- [ ] Prueba de backup/restore — **pendiente**

### Cobertura de la suite

| Archivo | Tipo | Tests |
|---|---|---|
| `tests/unit/utils.test.ts` | unitario | 26 |
| `tests/unit/validation.test.ts` | unitario | 16 |
| `tests/unit/quotation-transitions.test.ts` | unitario | 79 |
| `tests/integration/inventory.test.ts` | integración (Postgres real) | 32 |
| `tests/integration/quotations.test.ts` | integración (Postgres real) | 32 |

Comandos: `npm test`, `npm run test:unit`, `npm run test:integration`, `npm run test:watch`.

### Defectos encontrados por la suite y corregidos

1. **`createQuotationRequest` aceptaba `items: []`** y persistía cotizaciones sin líneas.
   El schema Zod lo impedía, pero el servicio de dominio no. Añadida guarda con código
   `EMPTY_ITEMS` (defensa en profundidad).
2. **`updateQuotation` borraba el impuesto** al cambiar únicamente el estado, porque usaba
   `taxPercent ?? 0` y recalculaba siempre. Ahora conserva `taxCents` cuando no se envía
   una tasa nueva.

### Limitaciones conocidas de los tests

- Los tests de integración exigen que `ccx-postgres` esté arriba en el puerto 55432.
- `adjustStock` rechaza `quantity <= 0`, así que **no se puede vaciar stock con un
  `ADJUSTMENT`**; hay que usar `ISSUE`. Documentado con test explícito.
- Sin cobertura de UI ni de RBAC de las server actions (requiere Playwright).
- Sin pruebas de PDF (`pdf/quotation.ts`) ni del mailer.

---

## Fase 7 — Panel con navegación real y CRUD de catálogo

Objetivo del usuario: el panel debía dejar de concentrar todo en una sola vista y permitir
agregar/eliminar productos, categorías y marcas.

### Rutas nuevas (cada una con su propia página y redirección tras guardar)

| Ruta | Función |
|---|---|
| `/admin/catalogo` | Lista con búsqueda, paginación, activar/desactivar y eliminar |
| `/admin/catalogo/nuevo` | Alta de producto |
| `/admin/catalogo/[id]` | Edición + zona de riesgo (eliminar) |
| `/admin/categorias` | Lista con conteo de productos por categoría |
| `/admin/categorias/nuevo` | Alta de categoría |
| `/admin/categorias/[id]` | Edición + eliminación |
| `/admin/marcas` | Lista con conteo de productos por marca |
| `/admin/marcas/nuevo` | Alta de marca |
| `/admin/marcas/[id]` | Edición + eliminación |

El formulario de producto ya no vive incrustado junto a la tabla: se movió a sus propias
páginas. El `<ProductForm>` sigue siendo el mismo componente, así que no hay dos
implementaciones que se puedan desincronizar.

### Reglas de borrado implementadas

- **Producto**: si tiene líneas en cotizaciones o pedidos, **no se borra**: se archiva
  (`isActive = false`) y se avisa del número de referencias. Borrarlo en duro rompería el
  historial comercial. Si no tiene referencias, se borra.
- **Categoría**: solo se elimina si no tiene productos. Si tiene, el mensaje indica cuántos
  y sugiere reasignar o desactivar.
- **Marca**: misma regla que categoría.

Todas las operaciones exigen `catalog:write` en servidor y escriben en `AuditLog`
(`category.create`, `category.delete`, `brand.update`, `catalog.archive`, etc.).

### Cambios de soporte

- `src/lib/catalog-form.ts`: mapeo `Product → valores del formulario` extraído para no
  duplicarlo entre páginas.
- `src/components/admin/taxonomy-form.tsx`: formulario único para categoría/marca.
- `src/components/admin/confirm-submit.tsx`: confirmación antes de operaciones destructivas.
- Sidebar: entradas nuevas **Categorías** y **Marcas** (permiso `catalog:read`).
- La lista de catálogo del panel ahora **muestra también los inactivos** (antes usaba
  `listProducts`, que filtra `isActive: true`, así que "desactivar" parecía "borrar").

### Verificación ejecutada

- `npx tsc --noEmit` → 0 errores.
- `npx next build` → 19 páginas + las 9 rutas nuevas compiladas.
- HTTP con sesión real (`admin@cubancaribbean.example`) → `200` en `/admin`,
  `/admin/catalogo`, `/admin/catalogo/nuevo`, `/admin/categorias`,
  `/admin/categorias/nuevo`, `/admin/marcas`, `/admin/marcas/nuevo`, `/catalogo`.
- `scripts/smoke-data.mjs` → una categoría y una marca creadas en base aparecen en sus
  listas del panel y desaparecen al borrarlas.

### Sin verificar (honesto)

- **Las server actions no se ejercitaron por HTTP.** Con `useActionState` los IDs de acción
  viajan en el payload RSC, no como input `$ACTION_ID_`, así que `scripts/smoke-admin.mjs`
  no logra invocarlas sin navegador. Quedan cubiertas por `tsc` y build, no por test.
- Sigue sin haber Playwright: la cobertura de UI continúa en cero.

### Nota de entorno

Durante la verificación, los procesos `next start` previos quedaron sirviendo un `.next`
reconstruido por debajo y devolvían 500 en todo. Se detuvieron los listeners, se borró
`.next`, se reconstruyó y se relanzó el servidor en el puerto 3000. No era un fallo del
código: era el artefacto de build compartido entre procesos vivos.

---

## Fase 8 — Imágenes de producto (completada)

### Qué se implementó

- **`src/lib/storage.ts`** — adaptador de almacenamiento: valida por *magic bytes* (no por el
  MIME que declara el cliente), límite 5 MB, JPG/PNG/WebP/AVIF, nombre con UUID, borrado
  restringido a rutas emitidas por el propio adaptador.
- **`POST/PATCH/DELETE /api/admin/products/[id]/images`** — subida multipart, marcado de imagen
  principal y borrado. Exige `catalog:write` y valida `Origin` contra `Host` como defensa CSRF
  adicional. Cada operación escribe en `AuditLog` (`catalog.image.upload|primary|delete`).
- **`/admin/catalogo/[id]`** — sección «Imágenes» con miniaturas, botón de subida, marcar
  principal y eliminar. Al crear un producto se redirige a su ficha (`saveProductAction` ahora
  conserva el id creado) para poder subir la foto de inmediato.
- La primera imagen de un producto se marca principal automáticamente; si se borra la
  principal, se asciende la siguiente.

### Dos defectos reales encontrados y corregidos durante la verificación

1. **Next no sirve archivos añadidos a `public/` después del build.** Las subidas daban `404`
   en producción. Se movió el almacén a `storage/uploads` (fuera de `public`, en `.gitignore`)
   y se sirven mediante `src/app/uploads/[...path]/route.ts` con `Cache-Control: immutable`
   y `X-Content-Type-Options: nosniff`.
2. **El handler duplicaba el prefijo.** Construía `/uploads/products/products/<archivo>` porque
   el catch-all ya recibe el segmento `products`. Corregido a `/uploads/<resto>`.

### Verificación ejecutada

`scripts/smoke-product-images.mjs` contra servidor real en producción: **17/17 PASS**.

| Comprobación | Resultado |
|---|---|
| Login admin real | `200` |
| Subida PNG válida | `201` + URL `/uploads/products/…png` |
| Archivo en disco | existe en `storage/uploads/products/` |
| Imagen servida por HTTP | `200 image/png`, `cache-control: immutable` |
| Fila en `ProductImage` | creada, primera = principal |
| MIME falsificado (texto con `Content-Type: image/png`) | `400 UNSUPPORTED` |
| Subida sin sesión | `401` |
| Marcar principal | `200` |
| Path traversal (`..%2f..%2fpackage.json`) | `404` |
| Borrado | fila eliminada, archivo eliminado, URL pasa a `404` |
| Auditoría | eventos `catalog.image.upload` y `catalog.image.delete` presentes |

`npx tsc --noEmit` → 0 errores. `npx next build` → 19 páginas + `/uploads/[...path]`.

### Límites que siguen en pie

- **Almacenamiento local no es producción real**: en serverless o con varias réplicas sin
  volumen compartido, las imágenes se pierden o no se comparten. Hay que sustituir
  `storeProductImage`/`removeStoredImage` por un adaptador S3. La interfaz no cambia.
- **Sin re-encoding ni miniaturas**: se guarda el archivo tal cual. Un JPEG de 4.9 MB se sirve
  completo; no hay recorte ni AVIF/WebP derivados.
- **Sin límite de imágenes por producto** más allá del disco.
- **La UI no tiene test automatizado**: el flujo se verificó por API, no con navegador.

### Nota de entorno (repetida, importante)

`next start` debe arrancar con `NODE_ENV=production`. El sandbox lo dejaba en un valor no
estándar; con eso, Next no cargaba `.env` y devolvía `500` en todo lo que dependía de `env`
mientras `/api/products` seguía respondiendo `200`. Síntoma engañoso: parece un bug de código
y es de arranque.

---

## Fase 9 — Visual del hero (2026-02-14)

Sustitución del canvas 3D por un visual con significado comercial.

- **Eliminado**: `src/components/site/hero-visual.tsx` basado en `three` + `@react-three/fiber`
  (esfera de nodos: 26 esferas + segmentos de línea generados por distancia). No comunicaba
  nada del negocio y arrastraba ~600 KB de dependencias al cliente.
- **Eliminado**: `src/components/site/hero-canvas.tsx` (wrapper `next/dynamic` con `ssr:false`),
  innecesario al no haber canvas.
- **Añadido**: nuevo `hero-visual.tsx` como **server component** sin dependencias externas:
  panel de "operación de importación" con ruta Origen → Tránsito → Cuba (SVG con degradado y
  trazo animado por CSS) y los cuatro controles documentales por operación.
- **Dependencias retiradas**: `three`, `@react-three/fiber`, `@types/three`.
  `npm install` → `removed 19 packages`. `node_modules/three` ya no existe.
- **Animación**: clases `.route-trace` y `.route-pulse` en `globals.css` con `@keyframes`
  propios; siguen bajo la media query global de `prefers-reduced-motion`, que las reduce a su
  estado final.

### Contenido deliberado del visual

No se representa tracking en vivo, ni puertos, ni plazos: la ruta y los tiempos se confirman
por escrito en cada cotización y así lo dice el propio panel. Sin números de referencia
inventados.

### Verificación ejecutada

| Comprobación | Resultado |
|---|---|
| `npx tsc --noEmit` | 0 errores |
| `npx next build` | 19 páginas + `/uploads/[...path]`, compilado en 12.5 s |
| HTML generado (`.next/server/app/index.html`) | contiene los 7 textos nuevos y `route-trace` |
| Residuos del visual anterior en el HTML | `sphereGeometry`, `network`, `react-three`: ausentes |
| `node_modules/three` | no existe |
| Chunks de cliente | 72 archivos, 1077 KB totales |
| First Load JS de `/` | 143 kB |

### Límite de esta verificación

El proceso que escucha en `localhost:3000` sirve el build **anterior**. La comprobación se hizo
contra el HTML producido por el build nuevo, no contra el servidor en marcha. Para verlo hay que
reiniciar el `next start` de ese puerto (con `NODE_ENV=production`, ver nota de entorno).

---

## Próximo objetivo

1. Tests e2e con Playwright de los flujos críticos (catálogo → cotización → panel → PDF).
2. Tests de RBAC sobre las server actions de `src/app/admin/actions.ts`.
3. Tests del generador de PDF.
