import { describe, expect, it } from "vitest";
import {
  buildQueryString,
  clamp,
  formatDate,
  formatMoney,
  formatNumber,
  initials,
  makeReference,
  relativeTime,
  slugify,
  truncate,
} from "@/lib/utils";

describe("formatMoney", () => {
  it("convierte centavos a moneda con dos decimales", () => {
    // 129_99 -> 129,99 US$
    const out = formatMoney(12999);
    expect(out).toContain("129,99");
  });

  it("devuelve 'Cotización' cuando el precio es nulo", () => {
    expect(formatMoney(null)).toBe("Cotización");
    expect(formatMoney(undefined)).toBe("Cotización");
  });

  it("formatea cero como valor monetario válido, no como 'Cotización'", () => {
    const out = formatMoney(0);
    expect(out).not.toBe("Cotización");
    expect(out).toContain("0,00");
  });
});

describe("formatNumber", () => {
  it("usa separador de miles es-ES", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
  });

  it("devuelve guion largo para null/undefined", () => {
    expect(formatNumber(null)).toBe("—");
    expect(formatNumber(undefined)).toBe("—");
  });

  it("conserva el cero", () => {
    expect(formatNumber(0)).toBe("0");
  });
});

describe("formatDate", () => {
  it("devuelve guion para valores vacíos o inválidos", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(formatDate("no-es-una-fecha")).toBe("—");
  });

  it("formatea una fecha ISO", () => {
    const out = formatDate("2025-03-14T10:00:00.000Z");
    expect(out).not.toBe("—");
    expect(out).toContain("2025");
  });
});

describe("relativeTime", () => {
  it("describe el pasado inmediato", () => {
    expect(relativeTime(new Date(Date.now() - 5_000))).toBe("hace un momento");
  });

  it("describe minutos", () => {
    expect(relativeTime(new Date(Date.now() - 5 * 60_000))).toContain("min");
  });

  it("describe horas", () => {
    expect(relativeTime(new Date(Date.now() - 5 * 3_600_000))).toContain("h");
  });

  it("describe días", () => {
    expect(relativeTime(new Date(Date.now() - 5 * 86_400_000))).toContain("d");
  });
});

describe("slugify", () => {
  it("normaliza acentos y espacios", () => {
    expect(slugify("Refrigerador No Frost 17 pies")).toBe("refrigerador-no-frost-17-pies");
  });

  it("elimina acentos y caracteres especiales", () => {
    expect(slugify("Arroz Grano Largo ¡Extra!")).toBe("arroz-grano-largo-extra");
  });

  it("no deja guiones en los extremos", () => {
    expect(slugify("  --Hola Mundo--  ")).toBe("hola-mundo");
  });

  it("colapsa símbolos repetidos en un guion", () => {
    expect(slugify("a///b")).toBe("a-b");
  });
});

describe("initials", () => {
  it("toma las dos primeras iniciales en mayúscula", () => {
    expect(initials("maria del carmen lopez")).toBe("MD");
  });

  it("tolera cadena vacía", () => {
    expect(initials("")).toBe("");
  });
});

describe("clamp", () => {
  it("limita por abajo y por arriba", () => {
    expect(clamp(5, 1, 10)).toBe(5);
    expect(clamp(-3, 1, 10)).toBe(1);
    expect(clamp(99, 1, 10)).toBe(10);
  });
});

describe("truncate", () => {
  it("no toca textos cortos", () => {
    expect(truncate("corto", 20)).toBe("corto");
  });

  it("recorta y añade puntos suspensivos", () => {
    const out = truncate("x".repeat(30), 10);
    expect(out).toHaveLength(11);
    expect(out.endsWith("…")).toBe(true);
  });
});

describe("buildQueryString", () => {
  it("omite valores vacíos, nulos y undefined", () => {
    expect(
      buildQueryString({ a: "1", b: undefined, c: null, d: "", e: 2 }),
    ).toBe("?a=1&e=2");
  });

  it("devuelve cadena vacía si no queda ningún parámetro", () => {
    expect(buildQueryString({ a: undefined, b: "" })).toBe("");
  });
});

describe("makeReference", () => {
  it("incluye el prefijo y respeta el formato esperado", () => {
    const ref = makeReference("COT");
    expect(ref.startsWith("COT-")).toBe(true);
    expect(ref.length).toBeGreaterThan(6);
  });

  it("genera referencias distintas con la misma semilla", () => {
    // El componente aleatorio evita colisiones dentro del mismo milisegundo.
    const a = makeReference("COT", 1_700_000_000_000);
    const b = makeReference("COT", 1_700_000_000_000);
    expect(a).not.toBe(b);
  });

  it("es determinista en el tramo derivado de la semilla", () => {
    const seed = 1_700_000_000_000;
    const expectedBase = seed.toString(36).toUpperCase().slice(-6);
    expect(makeReference("COT", seed)).toContain(expectedBase);
  });
});
