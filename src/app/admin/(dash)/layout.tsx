export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { count, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth/session";
import { permissionsFor } from "@/lib/auth/rbac";
import { db, schema } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  const [pending] = await db.select({ c: count() }).from(schema.quotations)
    .where(inArray(schema.quotations.status, ["RECEIVED", "UNDER_REVIEW"]));
  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      permissions={permissionsFor(user.role)}
      pendingQuotations={pending.c}
    >
      {children}
    </AdminShell>
  );
}
