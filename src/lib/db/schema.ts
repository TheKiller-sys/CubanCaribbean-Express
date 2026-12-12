import { integer, sqliteTable, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const now = () => integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date());
const updated = () => integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()).$onUpdateFn(() => new Date());

export const DIVISIONS = ["APPLIANCE","FOOD"] as const;
export const AVAILABILITIES = ["IN_STOCK","LOW_STOCK","IN_TRANSIT","ON_ORDER","DISCONTINUED"] as const;
export const QUOTATION_STATUSES = ["RECEIVED","UNDER_REVIEW","QUOTED","NEGOTIATION","ACCEPTED","REJECTED","EXPIRED","CONVERTED"] as const;
export const SHIPMENT_STATUSES = ["PLANNED","BOOKED","IN_TRANSIT","AT_CUSTOMS","RECEIVED","DISTRIBUTING","DELIVERED","INCIDENT","CANCELLED"] as const;
export const USER_ROLES = ["SUPER_ADMIN","ADMIN","SALES","WAREHOUSE","LOGISTICS","EDITOR","VIEWER"] as const;
export const MOVEMENT_TYPES = ["RECEIPT","ISSUE","ADJUSTMENT","LOSS","RESERVATION","RELEASE"] as const;
export const CUSTOMER_STATUSES = ["LEAD","PROSPECT","ACTIVE","INACTIVE","BLOCKED"] as const;
export const CUSTOMER_TYPES = ["COMPANY","INDIVIDUAL","DISTRIBUTOR","RETAIL"] as const;
export const ARTICLE_STATUSES = ["DRAFT","PUBLISHED","ARCHIVED"] as const;
export const SUPPLIER_STATUSES = ["PROSPECT","ACTIVE","SUSPENDED","ARCHIVED"] as const;
export const CONTACT_STATUSES = ["NEW","READ","REPLIED","ARCHIVED"] as const;

export type Division = (typeof DIVISIONS)[number];
export type Availability = (typeof AVAILABILITIES)[number];
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
export type UserRole = (typeof USER_ROLES)[number];
export type MovementType = (typeof MOVEMENT_TYPES)[number];
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const users = sqliteTable("users", {
  id: id(), email: text("email").notNull().unique(), name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(), role: text("role",{enum:USER_ROLES}).notNull().default("VIEWER"),
  isActive: integer("is_active",{mode:"boolean"}).notNull().default(true),
  failedLogins: integer("failed_logins").notNull().default(0),
  lockedUntil: integer("locked_until",{mode:"timestamp_ms"}),
  lastLoginAt: integer("last_login_at",{mode:"timestamp_ms"}),
  mfaEnabled: integer("mfa_enabled",{mode:"boolean"}).notNull().default(false),
  mfaSecret: text("mfa_secret"), createdAt: now(), updatedAt: updated(),
});

export const sessions = sqliteTable("sessions", {
  id: id(), tokenHash: text("token_hash").notNull().unique(),
  userId: text("user_id").notNull().references(()=>users.id,{onDelete:"cascade"}),
  expiresAt: integer("expires_at",{mode:"timestamp_ms"}).notNull(),
  revokedAt: integer("revoked_at",{mode:"timestamp_ms"}),
  ip: text("ip"), userAgent: text("user_agent"), createdAt: now(),
});

export const warehouses = sqliteTable("warehouses", {
  id: id(), code: text("code").notNull().unique(), name: text("name").notNull(),
  city: text("city"), address: text("address"),
  isActive: integer("is_active",{mode:"boolean"}).notNull().default(true),
  createdAt: now(), updatedAt: updated(),
});

export const categories = sqliteTable("categories", {
  id: id(), slug: text("slug").notNull().unique(), name: text("name").notNull(),
  division: text("division",{enum:DIVISIONS}).notNull(), description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active",{mode:"boolean"}).notNull().default(true),
  createdAt: now(), updatedAt: updated(),
});

export const brands = sqliteTable("brands", {
  id: id(), slug: text("slug").notNull().unique(), name: text("name").notNull(),
  country: text("country"), description: text("description"), logoUrl: text("logo_url"),
  isActive: integer("is_active",{mode:"boolean"}).notNull().default(true),
  createdAt: now(), updatedAt: updated(),
});

export const suppliers = sqliteTable("suppliers", {
  id: id(), code: text("code").notNull().unique(), name: text("name").notNull(),
  legalName: text("legal_name"), country: text("country").notNull(),
  contactName: text("contact_name"), email: text("email"), phone: text("phone"),
  productSummary: text("product_summary"), incoterm: text("incoterm"),
  paymentTerms: text("payment_terms"), leadTimeDays: integer("lead_time_days"),
  status: text("status",{enum:SUPPLIER_STATUSES}).notNull().default("PROSPECT"),
  rating: integer("rating"), createdAt: now(), updatedAt: updated(),
});

export const products = sqliteTable("products", {
  id: id(), sku: text("sku").notNull().unique(), slug: text("slug").notNull().unique(),
  name: text("name").notNull(), division: text("division",{enum:DIVISIONS}).notNull(),
  categoryId: text("category_id").notNull().references(()=>categories.id),
  brandId: text("brand_id").references(()=>brands.id),
  supplierId: text("supplier_id").references(()=>suppliers.id),
  model: text("model"), shortDescription: text("short_description").notNull(),
  description: text("description").notNull(), priceCents: integer("price_cents"),
  currency: text("currency").notNull().default("USD"),
  isQuoteOnly: integer("is_quote_only",{mode:"boolean"}).notNull().default(true),
  isFeatured: integer("is_featured",{mode:"boolean"}).notNull().default(false),
  isActive: integer("is_active",{mode:"boolean"}).notNull().default(true),
  availability: text("availability",{enum:AVAILABILITIES}).notNull().default("ON_ORDER"),
  voltage: text("voltage"), frequency: text("frequency"), powerWatts: integer("power_watts"),
  capacityLiters: integer("capacity_liters"), dimensionsCm: text("dimensions_cm"),
  energyClass: text("energy_class"), warrantyMonths: integer("warranty_months"),
  originCountry: text("origin_country"), storageConditions: text("storage_conditions"),
  shelfLifeDays: integer("shelf_life_days"), netWeightGrams: integer("net_weight_grams"),
  unitsPerCase: integer("units_per_case"), sanitaryRegistry: text("sanitary_registry"),
  ingredients: text("ingredients"), createdAt: now(), updatedAt: updated(),
}, (t) => ({
  catIdx: index("products_category_idx").on(t.categoryId),
  brandIdx: index("products_brand_idx").on(t.brandId),
  activeIdx: index("products_active_idx").on(t.isActive),
}));

export const productImages = sqliteTable("product_images", {
  id: id(), productId: text("product_id").notNull().references(()=>products.id,{onDelete:"cascade"}),
  url: text("url").notNull(), alt: text("alt"),
  isPrimary: integer("is_primary",{mode:"boolean"}).notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0), createdAt: now(),
});

export const productVariants = sqliteTable("product_variants", {
  id: id(), productId: text("product_id").notNull().references(()=>products.id,{onDelete:"cascade"}),
  sku: text("sku").notNull().unique(), name: text("name").notNull(),
  priceCents: integer("price_cents"),
  isDefault: integer("is_default",{mode:"boolean"}).notNull().default(false), createdAt: now(),
});

export const inventoryItems = sqliteTable("inventory_items", {
  id: id(), productId: text("product_id").notNull().references(()=>products.id,{onDelete:"cascade"}),
  warehouseId: text("warehouse_id").notNull().references(()=>warehouses.id,{onDelete:"cascade"}),
  onHand: integer("on_hand").notNull().default(0),
  reserved: integer("reserved").notNull().default(0),
  reorderPoint: integer("reorder_point").notNull().default(10),
  createdAt: now(), updatedAt: updated(),
}, (t) => ({ unique: uniqueIndex("inventory_product_warehouse").on(t.productId, t.warehouseId) }));

export const inventoryMovements = sqliteTable("inventory_movements", {
  id: id(), productId: text("product_id").notNull().references(()=>products.id),
  warehouseId: text("warehouse_id").notNull().references(()=>warehouses.id),
  type: text("type",{enum:MOVEMENT_TYPES}).notNull(), quantity: integer("quantity").notNull(),
  previousBalance: integer("previous_balance").notNull(), newBalance: integer("new_balance").notNull(),
  referenceType: text("reference_type"), referenceId: text("reference_id"),
  notes: text("notes"), lotCode: text("lot_code"),
  userId: text("user_id").references(()=>users.id), createdAt: now(),
});

export const lots = sqliteTable("lots", {
  id: id(), productId: text("product_id").notNull().references(()=>products.id),
  warehouseId: text("warehouse_id").notNull().references(()=>warehouses.id),
  code: text("code").notNull(), quantity: integer("quantity").notNull().default(0),
  expiresAt: integer("expires_at",{mode:"timestamp_ms"}), createdAt: now(),
}, (t) => ({ unique: uniqueIndex("lot_product_warehouse_code").on(t.productId, t.warehouseId, t.code) }));

export const customers = sqliteTable("customers", {
  id: id(), code: text("code").notNull().unique(),
  type: text("type",{enum:CUSTOMER_TYPES}).notNull().default("COMPANY"),
  status: text("status",{enum:CUSTOMER_STATUSES}).notNull().default("PROSPECT"),
  name: text("name").notNull(), companyName: text("company_name"),
  email: text("email").notNull(), phone: text("phone"),
  country: text("country"), city: text("city"), destinationCity: text("destination_city"),
  segment: text("segment"), source: text("source"),
  ownerUserId: text("owner_user_id").references(()=>users.id),
  createdAt: now(), updatedAt: updated(),
}, (t) => ({ emailIdx: index("customers_email_idx").on(t.email) }));

export const customerContacts = sqliteTable("customer_contacts", {
  id: id(), customerId: text("customer_id").notNull().references(()=>customers.id,{onDelete:"cascade"}),
  name: text("name").notNull(), email: text("email"), phone: text("phone"),
  role: text("role"), createdAt: now(),
});

export const activities = sqliteTable("activities", {
  id: id(), customerId: text("customer_id").notNull().references(()=>customers.id,{onDelete:"cascade"}),
  type: text("type").notNull(), subject: text("subject"), notes: text("notes"),
  userId: text("user_id").references(()=>users.id), createdAt: now(),
});

export const quotations = sqliteTable("quotations", {
  id: id(), reference: text("reference").notNull().unique(),
  customerId: text("customer_id").references(()=>customers.id),
  customerName: text("customer_name").notNull(), email: text("email").notNull(),
  phone: text("phone"), customerType: text("customer_type",{enum:CUSTOMER_TYPES}).notNull(),
  companyName: text("company_name"), destination: text("destination").notNull(),
  comments: text("comments"), status: text("status",{enum:QUOTATION_STATUSES}).notNull().default("RECEIVED"),
  currency: text("currency").notNull().default("USD"),
  subtotalCents: integer("subtotal_cents").notNull().default(0),
  taxCents: integer("tax_cents").notNull().default(0),
  shippingCents: integer("shipping_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull().default(0),
  internalNotes: text("internal_notes"),
  validUntil: integer("valid_until",{mode:"timestamp_ms"}),
  version: integer("version").notNull().default(1),
  assignedToId: text("assigned_to_id").references(()=>users.id),
  sourceIp: text("source_ip"), createdAt: now(), updatedAt: updated(),
});

export const quotationItems = sqliteTable("quotation_items", {
  id: id(), quotationId: text("quotation_id").notNull().references(()=>quotations.id,{onDelete:"cascade"}),
  productId: text("product_id").references(()=>products.id), sku: text("sku"),
  description: text("description").notNull(), quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull().default(0),
  lineTotalCents: integer("line_total_cents").notNull().default(0),
});

export const quotationEvents = sqliteTable("quotation_events", {
  id: id(), quotationId: text("quotation_id").notNull().references(()=>quotations.id,{onDelete:"cascade"}),
  fromStatus: text("from_status",{enum:QUOTATION_STATUSES}),
  toStatus: text("to_status",{enum:QUOTATION_STATUSES}).notNull(),
  note: text("note"), userId: text("user_id").references(()=>users.id), createdAt: now(),
});

export const orders = sqliteTable("orders", {
  id: id(), reference: text("reference").notNull().unique(),
  quotationId: text("quotation_id").references(()=>quotations.id),
  customerId: text("customer_id").notNull().references(()=>customers.id),
  status: text("status").notNull().default("CONFIRMED"),
  currency: text("currency").notNull().default("USD"),
  totalCents: integer("total_cents").notNull().default(0),
  confirmedAt: integer("confirmed_at",{mode:"timestamp_ms"}),
  createdAt: now(), updatedAt: updated(),
});

export const orderItems = sqliteTable("order_items", {
  id: id(), orderId: text("order_id").notNull().references(()=>orders.id,{onDelete:"cascade"}),
  productId: text("product_id").references(()=>products.id),
  description: text("description").notNull(), quantity: integer("quantity").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
});

export const shipments = sqliteTable("shipments", {
  id: id(), reference: text("reference").notNull().unique(),
  supplierId: text("supplier_id").references(()=>suppliers.id),
  originCountry: text("origin_country").notNull(), originPort: text("origin_port"),
  destinationPort: text("destination_port"), destinationCity: text("destination_city"),
  carrier: text("carrier"), transportMode: text("transport_mode"),
  containerRef: text("container_ref"),
  status: text("status",{enum:SHIPMENT_STATUSES}).notNull().default("PLANNED"),
  etd: integer("etd",{mode:"timestamp_ms"}), eta: integer("eta",{mode:"timestamp_ms"}),
  notes: text("notes"), createdAt: now(), updatedAt: updated(),
});

export const shipmentDocuments = sqliteTable("shipment_documents", {
  id: id(), shipmentId: text("shipment_id").notNull().references(()=>shipments.id,{onDelete:"cascade"}),
  kind: text("kind").notNull(), name: text("name").notNull(),
  storageKey: text("storage_key").notNull(), mimeType: text("mime_type"),
  sizeBytes: integer("size_bytes"),
  isConfidential: integer("is_confidential",{mode:"boolean"}).notNull().default(true),
  uploadedById: text("uploaded_by_id").references(()=>users.id), createdAt: now(),
});

export const shipmentOrders = sqliteTable("shipment_orders", {
  id: id(), shipmentId: text("shipment_id").notNull().references(()=>shipments.id,{onDelete:"cascade"}),
  orderId: text("order_id").notNull().references(()=>orders.id,{onDelete:"cascade"}),
}, (t) => ({ unique: uniqueIndex("shipment_order_unique").on(t.shipmentId, t.orderId) }));

export const supplierInquiries = sqliteTable("supplier_inquiries", {
  id: id(), companyName: text("company_name").notNull(), country: text("country").notNull(),
  contactName: text("contact_name").notNull(), email: text("email").notNull(),
  phone: text("phone"), categories: text("categories"), message: text("message").notNull(),
  status: text("status").notNull().default("NEW"), createdAt: now(),
});

export const articles = sqliteTable("articles", {
  id: id(), slug: text("slug").notNull().unique(), title: text("title").notNull(),
  excerpt: text("excerpt").notNull(), body: text("body").notNull(),
  category: text("category").notNull(),
  status: text("status",{enum:ARTICLE_STATUSES}).notNull().default("DRAFT"),
  publishedAt: integer("published_at",{mode:"timestamp_ms"}),
  authorId: text("author_id").references(()=>users.id), createdAt: now(), updatedAt: updated(),
});

export const contactMessages = sqliteTable("contact_messages", {
  id: id(), name: text("name").notNull(), email: text("email").notNull(),
  phone: text("phone"), company: text("company"), subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status",{enum:CONTACT_STATUSES}).notNull().default("NEW"),
  sourceIp: text("source_ip"), createdAt: now(),
});

export const notifications = sqliteTable("notifications", {
  id: id(), audience: text("audience").notNull().default("ADMIN"),
  title: text("title").notNull(), body: text("body"), href: text("href"),
  level: text("level").notNull().default("INFO"),
  readAt: integer("read_at",{mode:"timestamp_ms"}), createdAt: now(),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: id(), userId: text("user_id").references(()=>users.id),
  actorEmail: text("actor_email"), action: text("action").notNull(),
  entity: text("entity").notNull(), entityId: text("entity_id"),
  metadata: text("metadata"), ip: text("ip"), userAgent: text("user_agent"),
  createdAt: now(),
}, (t) => ({ createdIdx: index("audit_created_idx").on(t.createdAt) }));

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(), value: text("value").notNull(), updatedAt: updated(),
});
