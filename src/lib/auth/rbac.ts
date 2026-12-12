import type { UserRole } from "@/lib/db/schema";

/** Jerarquía de roles: cada rol hereda permisos del inferior. */
export const ROLE_WEIGHT: Record<UserRole, number> = {
  VIEWER: 1,
  EDITOR: 2,
  WAREHOUSE: 3,
  LOGISTICS: 3,
  SALES: 4,
  ADMIN: 8,
  SUPER_ADMIN: 10,
};

export const ROLE_LABEL: Record<UserRole, string> = {
  SUPER_ADMIN: "Superadministrador",
  ADMIN: "Administrador",
  SALES: "Comercial",
  WAREHOUSE: "Almacén",
  LOGISTICS: "Logística",
  EDITOR: "Editor de contenido",
  VIEWER: "Solo lectura",
};

export type Permission =
  | "dashboard:view"
  | "catalog:read"
  | "catalog:write"
  | "inventory:read"
  | "inventory:write"
  | "customers:read"
  | "customers:write"
  | "quotations:read"
  | "quotations:write"
  | "quotations:price"
  | "orders:read"
  | "orders:write"
  | "suppliers:read"
  | "suppliers:write"
  | "logistics:read"
  | "logistics:write"
  | "content:write"
  | "users:manage"
  | "audit:read"
  | "settings:manage";

const MATRIX: Record<UserRole, Permission[]> = {
  VIEWER: ["dashboard:view", "catalog:read"],
  EDITOR: ["dashboard:view", "catalog:read", "catalog:write", "content:write"],
  WAREHOUSE: [
    "dashboard:view",
    "catalog:read",
    "catalog:write",
    "inventory:read",
    "inventory:write",
    "suppliers:read",
  ],
  LOGISTICS: [
    "dashboard:view",
    "catalog:read",
    "inventory:read",
    "logistics:read",
    "logistics:write",
    "suppliers:read",
    "orders:read",
  ],
  SALES: [
    "dashboard:view",
    "catalog:read",
    "catalog:write",
    "inventory:read",
    "customers:read",
    "customers:write",
    "quotations:read",
    "quotations:write",
    "quotations:price",
    "orders:read",
    "orders:write",
    "suppliers:read",
  ],
  ADMIN: [
    "dashboard:view",
    "catalog:read",
    "catalog:write",
    "inventory:read",
    "inventory:write",
    "customers:read",
    "customers:write",
    "quotations:read",
    "quotations:write",
    "quotations:price",
    "orders:read",
    "orders:write",
    "suppliers:read",
    "suppliers:write",
    "logistics:read",
    "logistics:write",
    "content:write",
    "audit:read",
    "settings:manage",
  ],
  SUPER_ADMIN: [
    "dashboard:view",
    "catalog:read",
    "catalog:write",
    "inventory:read",
    "inventory:write",
    "customers:read",
    "customers:write",
    "quotations:read",
    "quotations:write",
    "quotations:price",
    "orders:read",
    "orders:write",
    "suppliers:read",
    "suppliers:write",
    "logistics:read",
    "logistics:write",
    "content:write",
    "users:manage",
    "audit:read",
    "settings:manage",
  ],
};

export function permissionsFor(role: UserRole): Permission[] {
  return MATRIX[role] ?? [];
}

export function can(role: UserRole | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return permissionsFor(role).includes(permission);
}

/** La autorización real siempre se evalúa en servidor; esto es solo ayuda de UI. */
export function assertCan(role: UserRole | undefined | null, permission: Permission) {
  if (!can(role, permission)) {
    throw new Error("FORBIDDEN");
  }
}
