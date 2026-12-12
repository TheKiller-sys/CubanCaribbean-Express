import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { UserForm } from "@/components/admin/user-form";
import { prisma } from "@/lib/db";
import { ROLE_LABEL, permissionsFor } from "@/lib/auth/rbac";
import { formatDateTime } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  await requirePermission("users:manage");

  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Usuarios y roles</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Control de acceso basado en roles. La autorización se aplica en servidor en cada operación.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <Table>
            <THead>
              <TR>
                <TH>Usuario</TH>
                <TH>Rol</TH>
                <TH>Permisos</TH>
                <TH>Último acceso</TH>
                <TH>Estado</TH>
              </TR>
            </THead>
            <TBody>
              {users.map((user) => (
                <TR key={user.id}>
                  <TD>
                    <p className="font-medium text-navy-900">{user.name}</p>
                    <p className="text-[0.6875rem] text-silver-500">{user.email}</p>
                  </TD>
                  <TD>
                    <Badge tone={user.role === "SUPER_ADMIN" ? "gold" : "brand"}>
                      {ROLE_LABEL[user.role]}
                    </Badge>
                  </TD>
                  <TD className="text-silver-600">{permissionsFor(user.role).length}</TD>
                  <TD className="whitespace-nowrap text-silver-500">
                    {user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "nunca"}
                  </TD>
                  <TD>
                    <Badge tone={user.isActive ? "success" : "danger"}>
                      {user.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>

        <UserForm />
      </div>
    </div>
  );
}
