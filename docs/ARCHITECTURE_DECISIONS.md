# Decisiones de arquitectura

Registro de decisiones técnicas con su justificación. Formato ADR simplificado.

---

## ADR-001 — Monolito modular en Next.js en lugar de monorepo con NestJS

**Contexto.** La especificación propone `apps/web`, `apps/admin`, `apps/api` con NestJS + Prisma
y paquetes compartidos.

**Decisión.** Un único despliegue Next.js con fronteras internas claras:
`app/(site)` público, `app/admin` panel, `app/api` REST, `lib/services` dominio.

**Justificación.**
- Un solo runtime y un solo pipeline de build reduce superficie operativa y de despliegue.
- Los tipos de Prisma son la única fuente de verdad de los DTO: no hay duplicación entre
  capa API y capa UI.
- Las Server Actions eliminan la capa de fetch interna y sus problemas de autenticación
  (el token nunca viaja al cliente).
- El volumen esperado (catálogo de miles de SKU, decenas de usuarios internos) no justifica
  dos servicios ni un message broker.

**Consecuencia.** Si en el futuro se requiere escalar la API por separado (apps móviles,
integraciones B2B de alto volumen), `lib/services` ya está aislado de la capa HTTP y puede
extraerse a un servicio NestJS sin reescribir lógica de dominio.

**Revisión.** No antes de que exista un consumidor externo con SLA propio.

---

## ADR-002 — Server Actions para mutaciones administrativas, REST para lo público

**Decisión.**
- **REST** (`/api/quotations`, `/api/contact`, `/api/suppliers/inquiry`, `/api/products`)
  para lo que consume el sitio público y futuros integradores.
- **Server Actions** para mutaciones del panel (cambiar estado de cotización, ajustar stock,
  crear producto, crear usuario).

**Justificación.** Las Server Actions ejecutan autorización en servidor sin endpoint público
adicional, y el resultado se revalida con `revalidatePath`. Reducir endpoints mutables
públicos reduce superficie de ataque.

---

## ADR-003 — Autenticación propia con sesión opaca en base de datos

**Decisión.** Token aleatorio de 32 bytes → cookie `httpOnly`/`sameSite=lax`; en DB solo el
`sha256` del token. Revocación real por fila (`revokedAt`).

**Justificación.** Sin dependencia de NextAuth, control total del ciclo de vida de sesión y
del log de auditoría. Coste: hay que mantener el código (~120 líneas), que es pequeño y auditable.

**Contraseñas.** Argon2id con parámetros OWASP 2024 (`memoryCost 19456`, `timeCost 2`,
`parallelism 1`). Bloqueo de cuenta tras 5 intentos fallidos durante 15 minutos, más
rate limit por IP.

---

## ADR-004 — Autorización en servidor, no en la UI

**Decisión.** Matriz de permisos en `lib/auth/rbac.ts`. Toda acción de servidor empieza con
`requirePermission(...)`. El sidebar solo **oculta** lo que el rol no puede usar; no es la
defensa.

**Justificación.** Un check de UI es cosmético. La matriz es la única fuente de verdad y se
aplica en cada mutación y lectura sensible.

---

## ADR-005 — Inventario con bloqueo pesimista

**Decisión.** `adjustStock` ejecuta `SELECT id, "onHand", reserved ... FOR UPDATE` dentro de
`prisma.$transaction`, y registra un `InventoryMovement` con saldo anterior y nuevo.

**Justificación.** Dos recepciones concurrentes del mismo SKU con lectura sin bloqueo producen
saldos corruptos. El bloqueo de fila serializa la actualización. El coste (contención por SKU)
es aceptable frente al riesgo de inconsistencia en inventario.

**FEFO.** Los lotes se despachan por `expiresAt` ascendente; los perecederos tienen su propio
almacén (`ALM-FRIO`).

---

## ADR-006 — Pago en línea desactivado por diseño

**Decisión.** No se integra pasarela de pago.

**Justificación.** Requiere validación comercial, bancaria y regulatoria que la plataforma no
puede suponer. Se comunica explícitamente al usuario en `/cotizacion` y en los términos.
Activar una pasarela sin esas validaciones sería representar una capacidad inexistente.

---

## ADR-007 — Sin integraciones declaradas como exitosas sin credenciales

**Decisión.** `lib/mailer.ts` expone `delivered: boolean` y `driver`. Con `MAIL_DRIVER=console`
se registra en stdout y devuelve `delivered: false`. La UI no afirma "correo enviado" cuando
no lo está.

**Justificación.** Fingir una integración rompe la confianza operativa y oculta fallos reales.

---

## ADR-008 — Three.js con uso contenido y respeto a `prefers-reduced-motion`

**Decisión.** Un único elemento 3D (red de nodos logísticos) en el hero, cargado con
`dynamic(..., { ssr: false })`. Con movimiento reducido, `frameloop="demand"` (render estático).

**Justificación.** El 3D aporta identidad visual sin coste en LCP (carga diferida) ni en
accesibilidad (decorativo, `aria-hidden`).

---

## ADR-009 — Placeholders explícitos para datos no verificados

**Decisión.** `lib/env.ts` centraliza datos corporativos. `isPlaceholder()` detecta valores sin
verificar y la UI los marca como "pendiente". La sección de certificaciones muestra
"Pendiente de verificación" en lugar de inventar credenciales.

**Justificación.** Publicar certificaciones o datos fiscales no acreditados es un riesgo legal
y reputacional. El sistema lo hace visible en lugar de ocultarlo.
