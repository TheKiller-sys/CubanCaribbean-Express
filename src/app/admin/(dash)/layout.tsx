import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { permissionsFor } from "@/lib/auth/rbac";
import { prisma } from "@/lib/db";
import { AdminShell } from "@/components/admin/admin-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");

  const pendingQuotations = await prisma.quotation.count({
    where: { status: { in: ["RECEIVED", "UNDER_REVIEW"] } },
  });

  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      permissions={permissionsFor(user.role)}
      pendingQuotations={pendingQuotations}
    >
      {children}
    </AdminShell>
  );
}
