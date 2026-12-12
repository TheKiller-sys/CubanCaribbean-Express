import { Badge } from "@/components/ui/badge";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { requirePermission } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ContentPage() {
  await requirePermission("content:write");

  const [articles, messages] = await Promise.all([
    prisma.article.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-navy-900">Contenido y mensajes</h1>
        <p className="mt-1 text-[0.8125rem] text-silver-600">
          Publicaciones del sitio y consultas recibidas por el formulario de contacto.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <div className="border-b border-silver-200 px-5 py-4">
            <h2 className="text-[0.9375rem] font-semibold text-navy-900">Artículos</h2>
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Título</TH>
                <TH>Categoría</TH>
                <TH>Estado</TH>
                <TH>Publicado</TH>
              </TR>
            </THead>
            <TBody>
              {articles.length === 0 ? (
                <TR>
                  <TD className="text-silver-500">Sin artículos.</TD>
                  <TD /><TD /><TD />
                </TR>
              ) : (
                articles.map((article) => (
                  <TR key={article.id}>
                    <TD className="max-w-[220px] truncate font-medium">{article.title}</TD>
                    <TD className="text-silver-600">{article.category}</TD>
                    <TD>
                      <Badge
                        tone={
                          article.status === "PUBLISHED"
                            ? "success"
                            : article.status === "DRAFT"
                              ? "warning"
                              : "neutral"
                        }
                      >
                        {article.status}
                      </Badge>
                    </TD>
                    <TD className="whitespace-nowrap text-silver-500">
                      {formatDate(article.publishedAt)}
                    </TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </div>

        <div className="overflow-hidden rounded-xl border border-silver-200 bg-white">
          <div className="border-b border-silver-200 px-5 py-4">
            <h2 className="text-[0.9375rem] font-semibold text-navy-900">Mensajes de contacto</h2>
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Remitente</TH>
                <TH>Asunto</TH>
                <TH>Estado</TH>
                <TH>Fecha</TH>
              </TR>
            </THead>
            <TBody>
              {messages.length === 0 ? (
                <TR>
                  <TD className="text-silver-500">Sin mensajes.</TD>
                  <TD /><TD /><TD />
                </TR>
              ) : (
                messages.map((message) => (
                  <TR key={message.id}>
                    <TD>
                      <p className="font-medium text-navy-900">{message.name}</p>
                      <p className="text-[0.625rem] text-silver-500">{message.email}</p>
                    </TD>
                    <TD className="max-w-[180px] truncate text-silver-600">{message.subject}</TD>
                    <TD>
                      <Badge tone="brand">{message.status}</Badge>
                    </TD>
                    <TD className="whitespace-nowrap text-silver-500">{formatDate(message.createdAt)}</TD>
                  </TR>
                ))
              )}
            </TBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
