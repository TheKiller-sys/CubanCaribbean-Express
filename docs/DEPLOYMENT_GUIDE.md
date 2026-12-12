# Guía de despliegue

## Requisitos

- Node.js 22+ (probado en 26)
- PostgreSQL 16
- Docker + Docker Compose (recomendado)
- Reverse proxy con TLS (Nginx, Caddy o el balanceador del proveedor)

---

## 1. Entornos

| Entorno | Rama | Base de datos | Notas |
|---|---|---|---|
| Desarrollo | `main` | local (`55432`) | `MAIL_DRIVER=console` |
| Staging | `staging` | Postgres dedicado | Validación previa obligatoria |
| Producción | tag `v*` | Postgres gestionado | Backup automático activo |

**Nunca desplegar cambios no verificados a producción.** El pipeline debe fallar si
`npm run typecheck` o `npm run build` fallan.

---

## 2. Variables de entorno obligatorias

```bash
NODE_ENV=production
APP_URL=https://tu-dominio.example
DATABASE_URL=postgresql://usuario:password@host:5432/ccx_platform
AUTH_SECRET=<48 bytes aleatorios base64url>
MAIL_DRIVER=smtp
SMTP_HOST=...
SMTP_USER=...
SMTP_PASSWORD=...
```

Generar `AUTH_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

---

## 3. Despliegue

```bash
npm ci
npx prisma migrate deploy      # o `db push` si aún no hay migraciones versionadas
npm run build
npm run start                  # o pm2 / systemd / contenedor
```

### Migraciones

Este proyecto se inició con `prisma db push` (sin historial de migraciones).
**Antes de producción**, generar la línea base:

```bash
mkdir -p prisma/migrations/0_init
npx prisma migrate diff \
  --from-empty --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql
npx prisma migrate resolve --applied 0_init
```

A partir de ahí, usar siempre `prisma migrate dev` en local y `migrate deploy` en entornos.

---

## 4. Health check

```bash
curl -f http://localhost:3000/api/products?perPage=1 || exit 1
```

Verifica proceso + conexión a base de datos en una sola llamada.

---

## 5. Backups

```bash
# Backup
docker exec ccx-postgres pg_dump -U ccx ccx_platform | gzip > backup-$(date +%F).sql.gz

# Restore (probar SIEMPRE en staging primero)
gunzip -c backup-2026-01-01.sql.gz | docker exec -i ccx-postgres psql -U ccx -d ccx_platform_restore
```

Frecuencia recomendada: diaria con retención de 30 días. **Probar el restore** antes de
considerar el sistema listo para producción.

---

## 6. Rollback

1. Revertir el tag de despliegue al anterior (`git checkout v1.2.3`).
2. Rebuild + restart.
3. Si el despliegue incluyó migración destructiva: restaurar el backup previo y revertir el tag.

Las migraciones **deben ser compatibles hacia atrás** (añadir columnas nullable primero,
eliminar en un despliegue posterior).

---

## 7. Checklist previo a producción

- [ ] `AUTH_SECRET` regenerado (no el de desarrollo)
- [ ] Contraseñas de seed cambiadas o usuarios de seed eliminados
- [ ] Datos corporativos reales en `.env` (email, teléfono, dirección)
- [ ] `MAIL_DRIVER=smtp` con credenciales verificadas (probar un envío real)
- [ ] `NODE_ENV=production` (activa cookies `secure`)
- [ ] HTTPS terminado en el proxy
- [ ] Backup automático configurado y **restore probado**
- [ ] Migraciones versionadas (`prisma migrate deploy`)
- [ ] Tests pasando (pendiente: suite aún no escrita — ver `KNOWN_ISSUES.md`)
- [ ] Revisión de logs y alertas configurada
