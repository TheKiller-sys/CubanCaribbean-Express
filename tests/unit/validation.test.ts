import { describe, expect, it } from "vitest";
import {
  contactSchema,
  loginSchema,
  quotationRequestSchema,
  supplierInquirySchema,
} from "@/lib/validation/schemas";

const validItem = { productId: "clx0000000000000000000000", quantity: 2 };

const validRequest = {
  customerName: "Ana Pérez",
  email: "Ana.Perez@Example.COM",
  phone: "+53 5555 1234",
  destination: "La Habana",
  comments: "Necesito entrega en dos partidas.",
  consent: true as const,
  items: [validItem],
};

describe("quotationRequestSchema", () => {
  it("acepta una solicitud válida y normaliza el email", () => {
    const parsed = quotationRequestSchema.parse(validRequest);
    expect(parsed.email).toBe("ana.perez@example.com");
    expect(parsed.customerType).toBe("COMPANY"); // default
  });

  it("rechaza email inválido", () => {
    const result = quotationRequestSchema.safeParse({ ...validRequest, email: "no-es-email" });
    expect(result.success).toBe(false);
  });

  it("exige al menos un producto", () => {
    const result = quotationRequestSchema.safeParse({ ...validRequest, items: [] });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((i) => i.message.includes("al menos un producto"))).toBe(true);
    }
  });

  it("exige consentimiento de privacidad explícito", () => {
    const result = quotationRequestSchema.safeParse({ ...validRequest, consent: false });
    expect(result.success).toBe(false);
  });

  it("exige destino", () => {
    const result = quotationRequestSchema.safeParse({ ...validRequest, destination: "a" });
    expect(result.success).toBe(false);
  });

  it("convierte cantidad de string a número", () => {
    const parsed = quotationRequestSchema.parse({
      ...validRequest,
      items: [{ productId: "clx0000000000000000000000", quantity: "3" }],
    });
    expect(parsed.items[0].quantity).toBe(3);
  });

  it("rechaza cantidades no positivas o no enteras", () => {
    for (const quantity of [0, -1, 1.5]) {
      const result = quotationRequestSchema.safeParse({
        ...validRequest,
        items: [{ productId: "clx0000000000000000000000", quantity }],
      });
      expect(result.success, `quantity=${quantity}`).toBe(false);
    }
  });

  it("acepta teléfono vacío como ausente", () => {
    const parsed = quotationRequestSchema.parse({ ...validRequest, phone: "" });
    expect(parsed.phone).toBeUndefined();
  });

  it("rechaza un teléfono con letras", () => {
    const result = quotationRequestSchema.safeParse({ ...validRequest, phone: "llamame" });
    expect(result.success).toBe(false);
  });
});

describe("contactSchema", () => {
  const valid = {
    name: "Luis",
    email: "luis@example.com",
    subject: "Consulta",
    message: "Quisiera información sobre envíos.",
    consent: true as const,
  };

  it("acepta un mensaje válido", () => {
    expect(contactSchema.safeParse(valid).success).toBe(true);
  });

  it("rechaza mensajes demasiado cortos", () => {
    expect(contactSchema.safeParse({ ...valid, message: "hola" }).success).toBe(false);
  });

  it("exige consentimiento", () => {
    expect(contactSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });
});

describe("supplierInquirySchema", () => {
  const valid = {
    companyName: "Andes Trading",
    country: "Chile",
    contactName: "Marta Ruiz",
    email: "marta@andes.example",
    message: "Ofrecemos conservas y aceites con certificación de origen.",
    consent: true as const,
  };

  it("acepta una propuesta de proveedor válida", () => {
    expect(supplierInquirySchema.safeParse(valid).success).toBe(true);
  });

  it("exige una descripción de al menos 20 caracteres", () => {
    expect(supplierInquirySchema.safeParse({ ...valid, message: "vendo arroz" }).success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("normaliza el email a minúsculas", () => {
    const parsed = loginSchema.parse({ email: "ADMIN@Example.COM", password: "12345678" });
    expect(parsed.email).toBe("admin@example.com");
  });

  it("rechaza contraseñas de menos de 8 caracteres", () => {
    expect(loginSchema.safeParse({ email: "a@b.com", password: "1234567" }).success).toBe(false);
  });
});
