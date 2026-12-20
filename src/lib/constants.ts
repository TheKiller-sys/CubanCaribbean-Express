import type { Availability, QuotationStatus, ShipmentStatus, UserRole } from "@/lib/db/schema";

export const DIVISION_LABEL: Record<string, string> = {
  APPLIANCE: "Electrodomésticos",
  FOOD: "Alimentos",
  MUEBLES: "Muebles",
  ROPA: "Ropa y accesorios",
  BEAUTY: "Belleza e higiene",
  TECH: "Tecnología",
  ENERGY: "Energía solar",
};

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  IN_STOCK: "Disponible",
  LOW_STOCK: "Stock bajo",
  IN_TRANSIT: "En tránsito",
  ON_ORDER: "Bajo pedido",
  DISCONTINUED: "Descontinuado",
};

export const AVAILABILITY_TONE: Record<Availability, "success" | "warning" | "info" | "neutral" | "danger"> = {
  IN_STOCK: "success",
  LOW_STOCK: "warning",
  IN_TRANSIT: "info",
  ON_ORDER: "neutral",
  DISCONTINUED: "danger",
};

export const QUOTATION_STATUS_LABEL: Record<QuotationStatus, string> = {
  RECEIVED: "Recibida",
  UNDER_REVIEW: "En revisión",
  QUOTED: "Cotización emitida",
  NEGOTIATION: "En negociación",
  ACCEPTED: "Aceptada",
  REJECTED: "Rechazada",
  EXPIRED: "Expirada",
  CONVERTED: "Convertida en pedido",
};

export const QUOTATION_STATUS_TONE: Record<
  QuotationStatus,
  "success" | "warning" | "info" | "neutral" | "danger" | "brand"
> = {
  RECEIVED: "info",
  UNDER_REVIEW: "warning",
  QUOTED: "brand",
  NEGOTIATION: "warning",
  ACCEPTED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
  CONVERTED: "success",
};

/** Transiciones válidas del flujo comercial. Se validan en servidor. */
export const QUOTATION_TRANSITIONS: Record<QuotationStatus, QuotationStatus[]> = {
  RECEIVED: ["UNDER_REVIEW", "REJECTED", "EXPIRED"],
  UNDER_REVIEW: ["QUOTED", "REJECTED", "EXPIRED"],
  QUOTED: ["NEGOTIATION", "ACCEPTED", "REJECTED", "EXPIRED"],
  NEGOTIATION: ["QUOTED", "ACCEPTED", "REJECTED", "EXPIRED"],
  ACCEPTED: ["CONVERTED"],
  REJECTED: [],
  EXPIRED: [],
  CONVERTED: [],
};

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  PLANNED: "Planificado",
  BOOKED: "Reservado",
  IN_TRANSIT: "En tránsito",
  AT_CUSTOMS: "En aduana",
  RECEIVED: "Recibido",
  DISTRIBUTING: "En distribución",
  DELIVERED: "Entregado",
  INCIDENT: "Incidencia",
  CANCELLED: "Cancelado",
};

export const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: "SUPER_ADMIN", label: "Superadministrador" },
  { value: "ADMIN", label: "Administrador" },
  { value: "SALES", label: "Comercial" },
  { value: "WAREHOUSE", label: "Almacén" },
  { value: "LOGISTICS", label: "Logística" },
  { value: "EDITOR", label: "Editor" },
  { value: "VIEWER", label: "Solo lectura" },
];

export const MAIN_NAV = [
  { href: "/empresa", label: "Empresa" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/electrodomesticos", label: "Electrodomésticos" },
  { href: "/alimentos", label: "Alimentos" },
  { href: "/logistica", label: "Logística" },
  { href: "/proveedores", label: "Proveedores" },
  { href: "/contacto", label: "Contacto" },
];

export const FOOTER_NAV = {
  empresa: [
    { href: "/empresa", label: "Quiénes somos" },
    { href: "/cobertura", label: "Cobertura" },
    { href: "/logistica", label: "Proceso de importación" },
    { href: "/noticias", label: "Noticias" },
  ],
  catalogo: [
    { href: "/catalogo", label: "Catálogo completo" },
    { href: "/electrodomesticos", label: "Electrodomésticos" },
    { href: "/alimentos", label: "Alimentos" },
    { href: "/cotizacion", label: "Solicitar cotización" },
  ],
  legal: [
    { href: "/privacidad", label: "Política de privacidad" },
    { href: "/terminos", label: "Términos y condiciones" },
    { href: "/preguntas-frecuentes", label: "Preguntas frecuentes" },
    { href: "/proveedores", label: "Portal de proveedores" },
  ],
};

export const IMPORT_STAGES = [
  {
    step: "01",
    title: "Abastecimiento internacional",
    description:
      "Identificación de categorías y especificaciones técnicas requeridas para el mercado cubano.",
  },
  {
    step: "02",
    title: "Selección y homologación de proveedores",
    description:
      "Evaluación documental del fabricante, capacidad de producción y condiciones comerciales.",
  },
  {
    step: "03",
    title: "Documentación y cumplimiento",
    description:
      "Preparación de factura comercial, packing list y documentación sanitaria aplicable cuando corresponde.",
  },
  {
    step: "04",
    title: "Preparación de mercancía",
    description:
      "Consolidación, embalaje de exportación y verificación de cantidades contra orden de compra.",
  },
  {
    step: "05",
    title: "Transporte internacional",
    description:
      "Coordinación marítima o aérea según volumen, criticidad y naturaleza de la carga.",
  },
  {
    step: "06",
    title: "Coordinación aduanera",
    description:
      "Gestión documental con operadores autorizados. Los trámites se realizan a través de terceros habilitados.",
  },
  {
    step: "07",
    title: "Recepción y control",
    description:
      "Verificación de cantidades, registro de lote y detección de incidencias en destino.",
  },
  {
    step: "08",
    title: "Distribución y entrega",
    description:
      "Programación de entrega según disponibilidad operativa confirmada en la cotización.",
  },
];

export const COVERAGE_REGIONS = [
  {
    name: "La Habana",
    detail: "Cobertura de entrega coordinada con almacén central y distribución programada.",
    status: "activa" as const,
  },
  {
    name: "Matanzas",
    detail: "Distribución programada según volumen de pedido y disponibilidad logística.",
    status: "activa" as const,
  },
  {
    name: "Villa Clara",
    detail: "Rutas consolidadas con entregas periódicas coordinadas con el cliente.",
    status: "activa" as const,
  },
  {
    name: "Camagüey",
    detail: "Cobertura con programación previa y confirmación de ventana de entrega.",
    status: "condicionada" as const,
  },
  {
    name: "Holguín",
    detail: "Cobertura con programación previa y confirmación de ventana de entrega.",
    status: "condicionada" as const,
  },
  {
    name: "Santiago de Cuba",
    detail: "Distribución consolidada sujeta a confirmación operativa por pedido.",
    status: "condicionada" as const,
  },
];

export const CURRENCIES = ["USD", "EUR", "CUP"] as const;
