import { z } from "zod";

const phoneRegex = /^[+()\d\s.-]{7,25}$/;

export const emailSchema = z.string().trim().toLowerCase().email("Correo electrónico inválido");
export const phoneSchema = z
  .string()
  .trim()
  .regex(phoneRegex, "Teléfono inválido")
  .optional()
  .or(z.literal("").transform(() => undefined));

export const quotationItemSchema = z.object({
  productId: z.string().min(1).optional(),
  sku: z.string().trim().max(64).optional(),
  description: z.string().trim().min(2).max(240).optional(),
  quantity: z.coerce.number().int().min(1, "Cantidad mínima 1").max(100000),
});

export const quotationRequestSchema = z.object({
  customerName: z.string().trim().min(2, "Indica tu nombre").max(120),
  email: emailSchema,
  phone: phoneSchema,
  customerType: z.enum(["COMPANY", "INDIVIDUAL", "DISTRIBUTOR", "RETAIL"]).default("COMPANY"),
  companyName: z.string().trim().max(160).optional(),
  destination: z.string().trim().min(2, "Indica el destino en Cuba").max(120),
  comments: z.string().trim().max(2000).optional(),
  consent: z.literal(true, { errorMap: () => ({ message: "Debes aceptar la política de privacidad" }) }),
  items: z.array(quotationItemSchema).min(1, "Añade al menos un producto"),
  captchaToken: z.string().optional(),
});

export type QuotationRequestInput = z.infer<typeof quotationRequestSchema>;

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Indica tu nombre").max(120),
  email: emailSchema,
  phone: phoneSchema,
  company: z.string().trim().max(160).optional(),
  subject: z.string().trim().min(3, "Indica un asunto").max(160),
  message: z.string().trim().min(10, "Mensaje demasiado corto").max(3000),
  consent: z.literal(true, { errorMap: () => ({ message: "Debes aceptar la política de privacidad" }) }),
});

export const supplierInquirySchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  country: z.string().trim().min(2).max(80),
  contactName: z.string().trim().min(2).max(120),
  email: emailSchema,
  phone: phoneSchema,
  categories: z.string().trim().max(240).optional(),
  message: z.string().trim().min(20, "Describe brevemente tu oferta").max(3000),
  consent: z.literal(true, { errorMap: () => ({ message: "Debes aceptar la política de privacidad" }) }),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(8, "Contraseña inválida").max(200),
});

export const productSchema = z.object({
  sku: z.string().trim().min(2).max(64),
  slug: z.string().trim().min(2).max(160),
  name: z.string().trim().min(2).max(200),
  division: z.enum(["APPLIANCE", "FOOD", "ROPA", "BEAUTY", "TECH", "ENERGY"]),
  categoryId: z.string().min(1, "Selecciona categoría"),
  brandId: z.string().optional(),
  model: z.string().trim().max(120).optional(),
  shortDescription: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(8000),
  priceCents: z.coerce.number().int().min(0).optional(),
  currency: z.string().default("USD"),
  isQuoteOnly: z.coerce.boolean().default(true),
  isFeatured: z.coerce.boolean().default(false),
  isActive: z.coerce.boolean().default(true),
  availability: z
    .enum(["IN_STOCK", "LOW_STOCK", "IN_TRANSIT", "ON_ORDER", "DISCONTINUED"])
    .default("ON_ORDER"),
  voltage: z.string().trim().max(80).optional(),
  frequency: z.string().trim().max(40).optional(),
  warrantyMonths: z.coerce.number().int().min(0).max(240).optional(),
  originCountry: z.string().trim().max(80).optional(),
  storageConditions: z.string().trim().max(200).optional(),
  shelfLifeDays: z.coerce.number().int().min(0).max(3650).optional(),
  netWeightGrams: z.coerce.number().int().min(0).optional(),
  unitsPerCase: z.coerce.number().int().min(0).optional(),
  imageUrl: z.string().trim().url().optional().or(z.literal("").transform(() => undefined)),
});

export const inventoryAdjustSchema = z.object({
  productId: z.string().min(1),
  warehouseId: z.string().min(1),
  type: z.enum(["RECEIPT", "ISSUE", "ADJUSTMENT", "LOSS", "RESERVATION", "RELEASE"]),
  quantity: z.coerce.number().int().min(1, "Cantidad mínima 1"),
  notes: z.string().trim().max(500).optional(),
  lotCode: z.string().trim().max(64).optional(),
  expiresAt: z.string().optional(),
});

export const quotationUpdateSchema = z.object({
  quotationId: z.string().min(1),
  status: z
    .enum([
      "RECEIVED",
      "UNDER_REVIEW",
      "QUOTED",
      "NEGOTIATION",
      "ACCEPTED",
      "REJECTED",
      "EXPIRED",
      "CONVERTED",
    ])
    .optional(),
  internalNotes: z.string().trim().max(2000).optional(),
  validUntil: z.string().optional(),
  taxPercent: z.coerce.number().min(0).max(100).optional(),
  shippingCents: z.coerce.number().int().min(0).optional(),
  currency: z.string().max(8).optional(),
  prices: z.record(z.string(), z.coerce.number().int().min(0)).optional(),
  note: z.string().trim().max(500).optional(),
});

export function formatZodError(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
