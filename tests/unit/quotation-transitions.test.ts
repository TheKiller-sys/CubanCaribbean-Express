import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {}, schema: {} }));

const { assertTransition, DomainError } = await import("@/lib/services/quotations");
const { QUOTATION_TRANSITIONS } = await import("@/lib/constants");
import type { QuotationStatus } from "@/lib/db/schema";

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
        expect(ALL_STATUSES, `${from} → ${to}`).toContain(to);
      }
    }
  });

  it("trata REJECTED, EXPIRED y CONVERTED como terminales", () => {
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
    QUOTATION_TRANSITIONS[from].map((to): [QuotationStatus, QuotationStatus] => [from, to]),
  );

  it.each(cases)("permite %s → %s", (from, to) => {
    expect(() => assertTransition(from, to)).not.toThrow();
  });

  it("cubre RECEIVED → CONVERTED", () => {
    const path: QuotationStatus[] = ["RECEIVED", "UNDER_REVIEW", "QUOTED", "ACCEPTED", "CONVERTED"];
    for (let i = 0; i < path.length - 1; i++) {
      expect(() => assertTransition(path[i], path[i + 1])).not.toThrow();
    }
  });
});

describe("assertTransition — bloquea las inválidas", () => {
  const invalid: [QuotationStatus, QuotationStatus][] = [];
  for (const from of ALL_STATUSES) {
    for (const to of ALL_STATUSES) {
      if (!QUOTATION_TRANSITIONS[from].includes(to)) invalid.push([from, to]);
    }
  }

  it.each(invalid)("rechaza %s → %s", (from, to) => {
    expect(() => assertTransition(from, to)).toThrow(DomainError);
  });

  it("no reabre REJECTED ni EXPIRED", () => {
    for (const to of ALL_STATUSES) {
      expect(() => assertTransition("REJECTED", to)).toThrow(DomainError);
      expect(() => assertTransition("EXPIRED", to)).toThrow(DomainError);
    }
  });
});

describe("DomainError", () => {
  let error: InstanceType<typeof DomainError>;
  beforeEach(() => {
    try {
      assertTransition("RECEIVED", "CONVERTED");
    } catch (e) { error = e as InstanceType<typeof DomainError>; }
  });
  it("expone código estable", () => {
    expect(error.code).toBe("INVALID_TRANSITION");
  });
  it("incluye from/to en details", () => {
    expect(error.details).toMatchObject({ from: "RECEIVED", to: "CONVERTED" });
  });
});
