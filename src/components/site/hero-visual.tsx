/**
 * Visual del hero: recorrido de una operación de importación.
 *
 * Sustituye al antiguo canvas 3D (red abstracta de nodos) por algo que comunica
 * el negocio real: origen verificado -> tránsito internacional -> destino en Cuba,
 * con los controles documentales que acompañan cada operación.
 *
 * Reglas de contenido:
 * - No representa tracking en vivo ni tiempos de entrega.
 * - Sin puertos, rutas ni números de referencia concretos: la ruta se confirma
 *   por escrito en cada cotización.
 *
 * Server component: animación puramente CSS (ver `route-trace` en globals.css)
 * y respeta prefers-reduced-motion por la media query global.
 */

const ROUTE = {
  path: "M 26 70 C 86 70 96 20 160 20 C 224 20 234 70 294 70",
  nodes: [
    { x: 26, y: 70, color: "#6fb2ff" },
    { x: 160, y: 20, color: "#4ce7f5" },
    { x: 294, y: 70, color: "#24bf7c" },
  ],
};

const STAGES = [
  { label: "Origen", detail: "Proveedor evaluado" },
  { label: "Tránsito", detail: "Flete internacional" },
  { label: "Cuba", detail: "Destino por cotización" },
];

const CONTROLS = [
  "Proveedor y origen documentados",
  "Especificación técnica por modelo",
  "Lote y movimiento de stock trazables",
  "Factura, packing list y certificados",
];

export function HeroVisual({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <div className="relative flex h-full w-full items-center justify-center">
        {/* Halo de profundidad */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-electric-500/10 blur-3xl" />

        {/* Panel principal: recorrido de la operación */}
        <div className="relative w-full max-w-[500px] -rotate-2 rounded-2xl border border-white/10 bg-navy-900/70 p-6 shadow-2xl backdrop-blur-sm lg:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.22em] text-cyan-300">
                Operación de importación
              </p>
              <p className="mt-2 font-display text-lg font-semibold leading-tight text-white">
                Del proveedor al punto de entrega
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Trazable
            </span>
          </div>

          {/* Ruta */}
          <svg
            viewBox="0 0 320 96"
            className="mt-6 h-auto w-full"
            role="presentation"
            focusable="false"
          >
            <defs>
              <linearGradient id="hero-route-gradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3d8dff" stopOpacity="0.35" />
                <stop offset="50%" stopColor="#4ce7f5" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#24bf7c" stopOpacity="0.55" />
              </linearGradient>
            </defs>

            {/* Trazo base */}
            <path
              d={ROUTE.path}
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.13"
              strokeWidth="1.5"
              strokeLinecap="round"
            />

            {/* Trazo animado */}
            <path
              d={ROUTE.path}
              fill="none"
              stroke="url(#hero-route-gradient)"
              strokeWidth="2"
              strokeLinecap="round"
              className="route-trace"
            />

            {ROUTE.nodes.map((node, index) => (
              <g key={index}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="9"
                  fill={node.color}
                  fillOpacity="0.14"
                  className="route-pulse"
                  style={{ animationDelay: `${index * 0.5}s` }}
                />
                <circle cx={node.x} cy={node.y} r="4" fill={node.color} />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="7.5"
                  fill="none"
                  stroke={node.color}
                  strokeOpacity="0.4"
                  strokeWidth="1"
                />
              </g>
            ))}
          </svg>

          <div className="mt-3 grid grid-cols-3 gap-2">
            {STAGES.map((stage, index) => (
              <div
                key={stage.label}
                className={
                  index === 1
                    ? "text-center"
                    : index === 0
                      ? "text-left"
                      : "text-right"
                }
              >
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-white">
                  {stage.label}
                </p>
                <p className="mt-1 text-[0.6875rem] leading-snug text-silver-400">
                  {stage.detail}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-white/10 pt-5">
            {CONTROLS.map((control) => (
              <div key={control} className="flex items-start gap-2.5">
                <span className="mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-400/15">
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                    <path
                      d="M2 6.2 4.6 8.8 10 3.4"
                      stroke="#24bf7c"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span className="text-[0.75rem] leading-snug text-silver-300">
                  {control}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chip flotante: microcopy honesto sobre plazos */}
        <div className="absolute -bottom-3 left-2 rounded-lg border border-white/10 bg-navy-950/90 px-3 py-2 shadow-xl backdrop-blur-sm">
          <p className="text-[0.625rem] font-medium uppercase tracking-[0.14em] text-gold-300">
            Ruta y plazos
          </p>
          <p className="mt-0.5 text-[0.6875rem] text-silver-400">
            Confirmados por escrito en cotización
          </p>
        </div>
      </div>
    </div>
  );
}
