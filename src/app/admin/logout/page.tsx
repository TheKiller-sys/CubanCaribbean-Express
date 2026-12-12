import { redirect } from "next/navigation";
import { destroySession, getCurrentUser } from "@/lib/auth/session";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export default async function LogoutPage() {
  const user = await getCurrentUser();
  await destroySession();
  if (user) {
    await audit({
      userId: user.id,
      actorEmail: user.email,
      action: "auth.logout",
      entity: "Session",
    });
  }
  redirect("/admin/login");
}
