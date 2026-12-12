import { beforeEach, describe, expect, it, vi } from "vitest";

// El servicio importa Prisma al cargarse. Los tests de transiciones son puros:
// se sustituye el cliente para no abrir conexiones ni tocar la base de datos.
vi.mock("@/lib/db", () => ({ prisma: {} }));

const { assertTransition, DomainError } = await import("@/lib/services/quotations");
const { QUOTATION_TRANSITIONS } = await import("@/lib/constants");

import type { QuotationStatus } from "@prisma/client";

const ALL_STATUSES = Object.keys(QUOTATION_TRANSITIONS) as QuotationStatus[];

describe("QUOTATION_TRANSITIONS", () => {
  it("define una entrada para cada estado del flujo", () => {
    expect(ALL_STATUSES).toHaveLength(8);
    expect(new Set(ALL_STATUSES).size).toBe(8);
  });

  it("no declara transiciones hacia el mismo estado", () => {
    for (const from of ALL_STATUSES) {
      expect(QUOTATION_TRANSITIONS[from], `${from} → ${from}`).not.toContain(from);
    }
  });

  it("solo referencia estados existentes", () => {
    for (const from of ALL_STATUSES) {
      for (const to of QUOTATION_TRANSITIONS[from]) {
        expect(ALL_STATUSES, `${from} → ${to} apunta a un estado desconocido`).toContain(to);
      }
    }
  });

  it("trata REJECTED, EXPIRED y CONVERTED como estados terminales", () => {
    expect(QUOTATION_TRANSITIONS.REJECTED).toEqual([]);
    expect(QUOTATION_TRANSITIONS.EXPIRED).toEqual([]);
    expect(QUOTATION_TRANSITIONS.CONVERTED).toEqual([]);
  });

  it("solo permite llegar a CONVERTED desde ACCEPTED", () => {
    const origins = ALL_STATUSES.filter((s) => QUOTATION_TRANSITIONS[s].includes("CONVERTED"));
    expect(origins).toEqual(["ACCEPTED"]);
  });
});

describe("assertTransition — acepta las transiciones declaradas", () => {
  const cases: [QuotationStatus, QuotationStatus][] = ALL_STATUSES.flatMap((from) =>
    QUOTATION_TRANSITIONS[from].map((to) => [from, to] as [QuotationStatus, QuotationStatus]),
  );

  it.each(cases)("permite %s → %s", (from, to) => {
    expect(() => assertTransition(from, to)).not.toThrow();
  });

  it("cubre el camino feliz completo RECEIVED → CONVERTED", () => {
    const path: QuotationStatus[] = ["RECEIVED", "UNDER_REVIEW", "QUOTED", "ACCEPTED", "CONVERTED"];
    for (let i = 0; i < path.length - 1; i++) {
      expect(() => assertTransition(path[i], path[i + 1])).not.toThrow();
    }
  });

  it("permite re-cotizar tras una negociación (NEGOTIATION → QUOTED)", () => {
    expect(() => assertTransition("NEGOTIATION", "QUOTED")).not.toThrow();
  });
});

describe("assertTransition — bloquea las transiciones inválidas", () => {
  const invalid: [QuotationStatus, QuotationStatus][] = [];
  for (const from of ALL_STATUSES) {
    for (const to of ALL_STATUSES) {
      if (!QUOTATION_TRANSITIONS[from].includes(to)) invalid.push([from, to]);
    }
  }

  it.each(invalid)("rechaza %s → %s", (from, to) => {
    expect(() => assertTransition(from, to)).toThrow(DomainError);
  });

  it("impone el orden del flujo: no se puede aceptar sin cotizar", () => {
    expect(() => assertTransition("RECEIVED", "ACCEPTED")).toThrow(/Transición no permitida/);
    expect(() => assertTransition("UNDER_REVIEW", "ACCEPTED")).toThrow(/Transición no permitida/);
  });

  it("impone el orden del flujo: no se puede convertir sin aceptar", () => {
    expect(() => assertTransition("RECEIVED", "CONVERTED")).toThrow(/Transición no permitida/);
    expect(() => assertTransition("QUOTED", "CONVERTED")).toThrow(/Transición no permitida/);
    expect(() => assertTransition("NEGOTIATION", "CONVERTED")).toThrow(/Transición no permitida/);
  });

  it("no reabre cotizaciones rechazadas o expiradas", () => {
    for (const to of ALL_STATUSES) {
      expect(() => assertTransition("REJECTED", to)).toThrow(DomainError);
      expect(() => assertTransition("EXPIRED", to)).toThrow(DomainError);
    }
  });

  it("no permite convertir dos veces", () => {
    expect(() => assertTransition("CONVERTED", "CONVERTED")).toThrow(DomainError);
    expect(() => assertTransition("CONVERTED", "ACCEPTED")).toThrow(DomainError);
  });

  it("permite rechazar desde cualquier estado abierto", () => {
    for (const from of ["RECEIVED", "UNDER_REVIEW", "QUOTED", "NEGOTIATION"] as QuotationStatus[]) {
      expect(() => assertTransition(from, "REJECTED")).not.toThrow();
    }
  });
});

describe("DomainError", () => {
  let error: InstanceType<typeof DomainError>;

  beforeEach(() => {
    try {
      assertTransition("RECEIVED", "CONVERTED");
      throw new Error("assertTransition debería haber lanzado");
    } catch (err) {
      error = err as InstanceType<typeof DomainError>;
    }
  });

  it("expone un código de error estable para la capa HTTP", () => {
    expect(error).toBeInstanceOf(DomainError);
    expect(error.code).toBe("INVALID_TRANSITION");
  });

  it("incluye los estados implicados en details", () => {
    expect(error.details).toMatchObject({ from: "RECEIVED", to: "CONVERTED" });
  });

  it("el mensaje es legible en español", () => {
    expect(error.message).toBe("Transición no permitida: RECEIVED → CONVERTED.");
  });
});
