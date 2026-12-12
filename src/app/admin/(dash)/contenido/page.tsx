import { desc } from "drizzle-orm";
import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { db, schema } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requirePermission("content:write");
  const articles = await db.select().from(schema.articles).orderBy(desc(schema.articles.createdAt));
  const messages = await db.select().from(schema.contactMessages).orderBy(desc(schema.contactMessages.createdAt)).limit(20);
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Contenido y mensajes</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">Publicaciones y consultas recibidas.</p>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <div className="border-b border-silver-200 px-5 py-4"><h2 className="text-[0.9375rem] font-semibold text-navy-900">Artículos</h2></div>
          <Table>
            <THead><TR><TH>Título</TH><TH>Categoría</TH><TH>Estado</TH></TR></THead>
            <TBody>
              {articles.length === 0 ? <TR><TD className="text-silver-500">Sin artículos.</TD><TD /><TD /></TR> : articles.map((a) => (
                <TR key={a.id}>
                  <TD className="max-w-[220px] truncate font-medium">{a.title}</TD>
                  <TD className="text-silver-600">{a.category}</TD>
                  <TD><Badge tone={a.status === "PUBLISHED" ? "success" : a.status === "DRAFT" ? "warning" : "neutral"}>{a.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <div className="border-b border-silver-200 px-5 py-4"><h2 className="text-[0.9375rem] font-semibold text-navy-900">Mensajes</h2></div>
          <Table>
            <THead><TR><TH>Remitente</TH><TH>Asunto</TH><TH>Estado</TH><TH>Fecha</TH></TR></THead>
            <TBody>
              {messages.length === 0 ? <TR><TD className="text-silver-500">Sin mensajes.</TD><TD /><TD /><TD /></TR> : messages.map((m) => (
                <TR key={m.id}>
                  <TD><p className="font-medium text-navy-900">{m.name}</p><p className="text-[0.625rem] text-silver-500">{m.email}</p></TD>
                  <TD className="max-w-[180px] truncate text-silver-600">{m.subject}</TD>
                  <TD><Badge tone="brand">{m.status}</Badge></TD>
                  <TD className="whitespace-nowrap text-silver-500">{formatDate(m.createdAt)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
