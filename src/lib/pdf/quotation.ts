import "server-only";

import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { formatMoney, formatDate } from "@/lib/utils";
import { company } from "@/lib/env";

const NAVY = rgb(0.031, 0.059, 0.133);
const SILVER = rgb(0.49, 0.42, 0.56);
const GRAY = rgb(0.39, 0.42, 0.5);
const ELECTRIC = rgb(0.082, 0.396, 1);

export type QuotationPdfInput = {
  reference: string;
  createdAt: Date;
  validUntil: Date | null;
  customerName: string;
  companyName: string | null;
  email: string;
  phone: string | null;
  destination: string | null;
  currency: string;
  subtotalCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
  internalNotes?: string | null;
  comments?: string | null;
  items: {
    sku: string | null;
    description: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }[];
};

export async function buildQuotationPdf(data: QuotationPdfInput): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Cotizacion ${data.reference}`);
  doc.setAuthor(company.legalName);
  doc.setSubject("Cotizacion comercial");

  const page = doc.addPage([595.28, 841.89]); // A4
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const { width, height } = page.getSize();
  const margin = 48;
  let y = height - margin;

  // Cabecera
  page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: NAVY });
  page.drawText(company.legalName.toUpperCase(), {
    x: margin,
    y: height - 58,
    size: 15,
    font: bold,
    color: rgb(1, 1, 1),
  });
  page.drawText("Importacion y distribucion | Electrodomesticos y alimentos", {
    x: margin,
    y: height - 76,
    size: 8,
    font,
    color: rgb(0.72, 0.77, 0.86),
  });
  page.drawText("COTIZACION COMERCIAL", {
    x: width - margin - 150,
    y: height - 58,
    size: 12,
    font: bold,
    color: rgb(0.75, 0.85, 1),
  });
  page.drawText(data.reference, {
    x: width - margin - 150,
    y: height - 76,
    size: 10,
    font,
    color: rgb(1, 1, 1),
  });

  y = height - 140;

  page.drawText("Datos del cliente", { x: margin, y, size: 9, font: bold, color: ELECTRIC });
  y -= 16;
  const clientLines = [
    data.companyName ?? data.customerName,
    data.customerName !== (data.companyName ?? "") ? data.customerName : null,
    data.email,
    data.phone,
    data.destination ? `Destino: ${data.destination}` : null,
  ].filter(Boolean) as string[];
  for (const line of clientLines) {
    page.drawText(line, { x: margin, y, size: 9, font, color: GRAY });
    y -= 13;
  }

  // Metadatos a la derecha
  let ry = height - 156;
  const metaRight = width - margin - 130;
  for (const [label, value] of [
    ["Emision", formatDate(data.createdAt)],
    ["Validez", data.validUntil ? formatDate(data.validUntil) : "Segun condiciones"],
    ["Moneda", data.currency],
  ]) {
    page.drawText(label, { x: metaRight, y: ry, size: 8, font, color: SILVER });
    page.drawText(value, { x: metaRight + 52, y: ry, size: 8, font: bold, color: NAVY });
    ry -= 13;
  }

  y = Math.min(y, ry) - 18;

  // Tabla
  const colQty = width - margin - 60;
  const colUnit = width - margin - 130;
  const colTotal = width - margin - 40;

  page.drawRectangle({ x: margin, y: y - 4, width: width - margin * 2, height: 20, color: rgb(0.945, 0.957, 0.98) });
  page.drawText("DESCRIPCION", { x: margin + 8, y: y + 2, size: 7.5, font: bold, color: NAVY });
  page.drawText("CANT", { x: colQty, y: y + 2, size: 7.5, font: bold, color: NAVY });
  page.drawText("P.UNIT", { x: colUnit, y: y + 2, size: 7.5, font: bold, color: NAVY });
  page.drawText("TOTAL", { x: colTotal, y: y + 2, size: 7.5, font: bold, color: NAVY });
  y -= 18;

  for (const item of data.items) {
    if (y < 150) break;
    const label = `${item.description}${item.sku ? ` (${item.sku})` : ""}`;
    page.drawText(label.slice(0, 62), { x: margin + 8, y, size: 8.5, font, color: NAVY });
    page.drawText(String(item.quantity), { x: colQty, y, size: 8.5, font, color: GRAY });
    page.drawText(formatMoney(item.unitPriceCents, data.currency), {
      x: colUnit,
      y,
      size: 8.5,
      font,
      color: GRAY,
    });
    page.drawText(formatMoney(item.lineTotalCents, data.currency), {
      x: colTotal,
      y,
      size: 8.5,
      font: bold,
      color: NAVY,
    });
    y -= 15;
    page.drawLine({
      start: { x: margin, y: y + 6 },
      end: { x: width - margin, y: y + 6 },
      thickness: 0.4,
      color: rgb(0.88, 0.9, 0.93),
    });
  }

  // Totales
  y -= 10;
  const totalsX = width - margin - 190;
  const rows: [string, string][] = [
    ["Subtotal", formatMoney(data.subtotalCents, data.currency)],
    ["Impuestos", formatMoney(data.taxCents, data.currency)],
    ["Flete estimado", formatMoney(data.shippingCents, data.currency)],
  ];
  for (const [label, value] of rows) {
    page.drawText(label, { x: totalsX, y, size: 9, font, color: GRAY });
    page.drawText(value, { x: width - margin - 70, y, size: 9, font, color: NAVY });
    y -= 14;
  }

  // Espacio extra antes del bloque TOTAL para que no se solape con la última fila.
  y -= 10;

  page.drawRectangle({ x: totalsX - 8, y: y - 8, width: 200, height: 26, color: NAVY });
  page.drawText("TOTAL", { x: totalsX + 2, y: y + 1, size: 10, font: bold, color: rgb(1, 1, 1) });
  page.drawText(formatMoney(data.totalCents, data.currency), {
    x: width - margin - 78,
    y: y + 1,
    size: 10,
    font: bold,
    color: rgb(1, 1, 1),
  });

  y -= 56;

  if (data.comments) {
    page.drawText("Observaciones del cliente", { x: margin, y, size: 8, font: bold, color: ELECTRIC });
    y -= 12;
    for (const line of wrap(data.comments, 96).slice(0, 4)) {
      page.drawText(line, { x: margin, y, size: 8, font, color: GRAY });
      y -= 11;
    }
  }

  // Pie
  const footerY = 90;
  page.drawLine({
    start: { x: margin, y: footerY + 34 },
    end: { x: width - margin, y: footerY + 34 },
    thickness: 0.6,
    color: rgb(0.85, 0.87, 0.91),
  });
  page.drawText("Condiciones comerciales", { x: margin, y: footerY + 20, size: 7.5, font: bold, color: NAVY });
  const notes = [
    "Precios sujetos a disponibilidad y confirmacion al momento de la orden.",
    "Los tiempos de entrega se confirman por escrito antes de la aceptacion.",
    "La compatibilidad electrica debe verificarse por modelo antes de la compra.",
    "Documentacion aduanera gestionada a traves de operadores autorizados.",
  ];
  let ny = footerY + 10;
  for (const note of notes) {
    page.drawText(`- ${note}`, { x: margin, y: ny, size: 7, font, color: GRAY });
    ny -= 9;
  }
  page.drawText(`${company.email}  |  ${company.phone}`, {
    x: margin,
    y: footerY - 32,
    size: 7,
    font,
    color: SILVER,
  });

  return doc.save();
}

function wrap(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > maxChars) {
      if (line) lines.push(line.trim());
      line = word;
    } else {
      line = `${line} ${word}`;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}
