# CubanCaribbean Express — Plataforma de importación y distribución

Plataforma empresarial para importación y distribución de electrodomésticos y alimentos
hacia Cuba: sitio corporativo, catálogo, cotización comercial, CRM, inventario auditable,
proveedores, logística y panel administrativo.

---

## 1. Estado real del proyecto

| Área | Estado |
|---|---|
| Sitio público (16 rutas) | ✅ Implementado y compilando |
| Catálogo con búsqueda + filtros + paginación | ✅ Funcional sobre PostgreSQL |
| Ficha de producto con ficha técnica | ✅ Funcional |
| Solicitud de cotización multi-producto | ✅ Persistida en base de datos |
| Flujo de cotización con transiciones validadas | ✅ Implementado |
| Generación de PDF (pdf-lib) | ✅ Implementado |
| CRM (clientes, contactos, actividades) | ✅ Modelo + lectura; escritura vía cotizaciones |
| Inventario con trazabilidad de movimientos | ✅ `SELECT ... FOR UPDATE` + transacción |
| Proveedores + formulario público | ✅ Implementado |
| Logística / envíos | ✅ Lectura + modelo completo |
| Dashboard administrativo | ✅ Métricas reales desde DB |
| Auth con Argon2id + RBAC + auditoría | ✅ Implementado |
| Tests automatizados (Vitest/Playwright) | ❌ Pendiente — ver `docs/KNOWN_ISSUES.md` |
| Pasarela de pago | ❌ Desactivada por diseño (ver ADR-006) |
| Integraciones externas reales (SMTP, WhatsApp) | ⚠️ Adaptadores listos, sin credenciales |

**No se declara completo lo que no está implementado.** Ver `docs/KNOWN_ISSUES.md`.

---

## 2. Stack

- **Next.js 15** (App Router, RSC, Server Actions) + **React 19** + **TypeScript** estricto
- **Tailwind CSS 3.4** con design system propio (tokens en `tailwind.config.ts`)
- **Prisma 6** + **PostgreSQL 16**
- **Argon2id** (`@node-rs/argon2`), sesiones opacas en DB + cookie `httpOnly`
- **pdf-lib** para cotizaciones en PDF
- **framer-motion** para animaciones de interfaz; el visual del hero usa CSS y respeta `prefers-reduced-motion`
- **Zod** para validación en servidor

Ver `docs/ARCHITECTURE_DECISIONS.md` para las desviaciones respecto al stack propuesto.

---

## 3. Puesta en marcha

```bash
# 1. Dependencias
npm install

# 2. Base de datos (incluida en docker-compose.yml)
docker compose up -d db

# 3. Variables de entorno
cp .env.example .env          # ajusta DATABASE_URL y AUTH_SECRET

# 4. Esquema + datos de demostración
npx prisma db push
npm run db:seed

# 5. Desarrollo
npm run dev                   # http://localhost:3000
```

### Acceso al panel

`/admin/login`

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin@cubancaribbean.example` | `Admin1234!Cambiar` | SUPER_ADMIN |
| `comercial@cubancaribbean.example` | `Comercial1234!` | SALES |
| `almacen@cubancaribbean.example` | `Almacen1234!` | WAREHOUSE |

> ⚠️ **Cambiar estas contraseñas antes de cualquier despliegue.** Son credenciales de seed.

---

## 4. Estructura

```
src/
  app/
    (site)/            sitio público (layout con header/footer)
    admin/             panel administrativo (protegido)
      (dash)/          shell con sidebar + módulos
      actions.ts       server actions (mutaciones con RBAC)
    api/               endpoints REST
  components/
    ui/                design system (botones, inputs, tablas, badges…)
    site/              componentes del sitio público
    admin/             componentes del panel
  lib/
    auth/              password (argon2id), session, rbac
    services/          catalog, quotations, inventory, dashboard
    pdf/               generador de cotizaciones
    validation/        esquemas Zod
prisma/
  schema.prisma        24 modelos, 8 enums
  seed.ts              datos de demostración realistas
docs/                  documentación técnica
```

---

## 5. Scripts

```bash
npm run dev         # desarrollo
npm run build       # build de producción (genera Prisma Client)
npm run start       # servidor de producción
npm run typecheck   # tsc --noEmit
npm run db:push     # sincroniza esquema
npm run db:seed     # datos de demostración
npm run db:studio   # Prisma Studio
```

---

## 6. Documentación

- `docs/ARCHITECTURE_DECISIONS.md` — decisiones técnicas y desviaciones
- `docs/PROJECT_STATUS.md` — estado por fase
- `docs/KNOWN_ISSUES.md` — pendientes reales
- `docs/DEPLOYMENT_GUIDE.md` — despliegue, backups, rollback
- `docs/DATA_MODEL.md` — entidades y relaciones

---

## 7. Advertencia sobre datos corporativos

Los datos de contacto, identificación fiscal y dirección en `.env` son **placeholders**.
La plataforma no publica certificaciones ni autorizaciones que no estén respaldadas
documentalmente. Ver `/empresa` → sección "Credenciales verificables".
