# Problemas conocidos y deuda técnica

Lista honesta de lo que **no** está resuelto. No se marca como completo lo que no lo está.

---

## Bloqueantes antes de producción

| # | Problema | Impacto | Resolución propuesta |
|---|---|---|---|
| 1 | **Sin suite de tests automatizados** | Regresiones silenciosas en flujos comerciales | Vitest para `lib/services/*` (estados de cotización, stock insuficiente, conversión a pedido) + Playwright para 14 escenarios e2e |
| 2 | **`AUTH_SECRET` generado en `.env` de desarrollo** | Si se reutiliza en producción, sesiones comprometibles | Regenerar en el entorno real; `.env` está en `.gitignore` |
| 3 | **Credenciales de seed con contraseñas conocidas** | Acceso no autorizado si se despliega tal cual | Cambiar las tres contraseñas inmediatamente tras el despliegue |
| 4 | **Datos corporativos son placeholders** | Publicar datos fiscales falsos tiene riesgo legal | Cargar datos reales en `.env` tras verificación documental |
| 5 | **Backups no probados** | Pérdida de datos ante fallo | Ejecutar `pg_dump` + restore en staging antes de producción |

---

## Funcionalidad incompleta

| # | Módulo | Estado actual | Falta |
|---|---|---|---|
| 6 | Envíos | Modelo + lectura en panel | Formulario CRUD, subida de documentos con almacenamiento real |
| 7 | Contenido | Lectura de artículos y mensajes | Editor de artículos (crear/editar/publicar) |
| 8 | CRM | Clientes y contactos se crean vía cotización | CRUD manual, actividades, pipeline drag-and-drop |
| 9 | Proveedores | Lista + propuestas públicas | Alta/edición manual desde panel |
| 10 | MFA administrativo | Campo `mfaEnabled`/`mfaSecret` en modelo | Implementación TOTP completa |
| 11 | Almacenamiento de archivos | `STORAGE_DRIVER=local\|s3` declarado | Implementación del adaptador S3 y subida real |

---

## Limitaciones técnicas asumidas

| # | Limitación | Motivo | Mitigación |
|---|---|---|---|
| 12 | Rate limit en memoria | Una sola instancia | Sustituir por Redis (`REDIS_URL` ya previsto) antes de escalar horizontalmente |
| 13 | Email en modo `console` | Sin credenciales SMTP | Configurar `MAIL_DRIVER=smtp` + credenciales; el adaptador ya soporta ambos |
| 14 | WhatsApp sin integrar | Sin token de WhatsApp Business | `WHATSAPP_*` declarado; implementar adaptador cuando exista token |
| 15 | Búsqueda con `contains` de SQL | Volumen bajo actual | Migrar a `tsvector` + índice GIN o Meilisearch si el catálogo supera ~10k SKU |
| 16 | Sin i18n activo | Español como idioma primario | Estructura de rutas preparada; falta `next-intl` y diccionarios EN |

---

## Riesgos identificados

- **Cotizaciones sin precio**: si el comercial emite PDF sin fijar precios, el documento sale
  con `0.00`. Mitigación actual: el editor los expone; falta validación bloqueante antes de
  pasar a estado `QUOTED`.
- **Sin reserva automática de stock al confirmar pedido**: el stock no se descuenta al crear
  el pedido, solo con movimientos manuales. Debe decidirse la política (reserva al confirmar
  vs. al despachar) antes de operar en real.
- **Documentos de envío sin cifrado en reposo**: `storageKey` apunta a rutas locales. Los
  documentos marcados `isConfidential` requieren control de acceso por rol en la capa de
  descarga, aún no implementada.
