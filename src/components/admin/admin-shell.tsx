"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  Boxes,
  Users,
  FileText,
  ShoppingCart,
  Truck,
  Factory,
  Newspaper,
  Shield,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  Tags,
  Award,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";
import type { Permission } from "@/lib/auth/rbac";

const NAV: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: Permission;
}[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:view" },
  { href: "/admin/cotizaciones", label: "Cotizaciones", icon: FileText, permission: "quotations:read" },
  { href: "/admin/pedidos", label: "Pedidos", icon: ShoppingCart, permission: "orders:read" },
  { href: "/admin/catalogo", label: "Catálogo", icon: Package, permission: "catalog:read" },
  { href: "/admin/categorias", label: "Categorías", icon: Tags, permission: "catalog:read" },
  { href: "/admin/marcas", label: "Marcas", icon: Award, permission: "catalog:read" },
  { href: "/admin/inventario", label: "Inventario", icon: Boxes, permission: "inventory:read" },
  { href: "/admin/clientes", label: "Clientes", icon: Users, permission: "customers:read" },
  { href: "/admin/proveedores", label: "Proveedores", icon: Factory, permission: "suppliers:read" },
  { href: "/admin/envios", label: "Envíos", icon: Truck, permission: "logistics:read" },
  { href: "/admin/contenido", label: "Contenido", icon: Newspaper, permission: "content:write" },
  { href: "/admin/auditoria", label: "Auditoría", icon: Shield, permission: "audit:read" },
  { href: "/admin/usuarios", label: "Usuarios", icon: Settings, permission: "users:manage" },
];

export function AdminShell({
  user,
  permissions,
  children,
  pendingQuotations,
}: {
  user: { name: string; email: string; role: string };
  permissions: Permission[];
  children: React.ReactNode;
  pendingQuotations: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const items = NAV.filter((item) => permissions.includes(item.permission));

  return (
    <div className="min-h-screen bg-silver-50">
      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 transform border-r border-navy-800 bg-navy-950 transition-transform duration-300 ease-premium lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-electric-500 to-cyan-500">
              <span className="font-display text-sm font-bold text-white">C</span>
            </span>
            <span className="leading-none">
              <span className="block text-[0.8125rem] font-semibold text-white">Panel</span>
              <span className="block text-[0.5625rem] uppercase tracking-[0.2em] text-cyan-300/70">
                CubanCaribbean
              </span>
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-silver-400 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {items.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "group flex items-center gap-2.5 rounded-md px-3 py-2 text-[0.8125rem] transition-colors",
                  active
                    ? "bg-white/10 font-medium text-white"
                    : "text-silver-400 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.href === "/admin/cotizaciones" && pendingQuotations > 0 && (
                  <span className="rounded-full bg-electric-500 px-1.5 py-0.5 text-[0.625rem] font-semibold text-white">
                    {pendingQuotations}
                  </span>
                )}
                {active && <ChevronRight className="h-3 w-3 text-silver-500" />}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-[0.6875rem] font-semibold text-white">
              {initials(user.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.75rem] font-medium text-white">{user.name}</p>
              <p className="truncate text-[0.625rem] text-silver-500">{user.role}</p>
            </div>
          </div>
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-[0.75rem] text-silver-400 transition-colors hover:bg-white/5 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-silver-200 bg-white/85 px-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="text-navy-700 lg:hidden"
              aria-label="Abrir menú"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link
              href="/"
              target="_blank"
              className="text-[0.75rem] font-medium text-silver-600 hover:text-navy-900"
            >
              Ver sitio público ↗
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-emerald-50 px-2.5 py-1 text-[0.6875rem] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200 sm:inline">
              Sesión activa
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-[0.6875rem] font-semibold text-white">
              {initials(user.name)}
            </span>
          </div>
        </header>

        <main className="p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
