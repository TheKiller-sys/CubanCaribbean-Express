/**
 * Seed de la plataforma CubanCaribbean Express.
 * Datos de demostración realistas. Las credenciales y datos corporativos
 * son placeholders y deben cambiarse antes de cualquier despliegue.
 */
import { PrismaClient } from "@prisma/client";
import { hash } from "@node-rs/argon2";

const prisma = new PrismaClient();

const ARGON = { memoryCost: 19456, timeCost: 2, parallelism: 1, algorithm: 2 as const };

async function main() {
  console.log("· Limpiando datos previos…");
  await prisma.$transaction([
    prisma.shipmentDocument.deleteMany(),
    prisma.shipmentOrder.deleteMany(),
    prisma.shipment.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.quotationEvent.deleteMany(),
    prisma.quotationItem.deleteMany(),
    prisma.quotation.deleteMany(),
    prisma.activity.deleteMany(),
    prisma.customerContact.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.inventoryMovement.deleteMany(),
    prisma.lot.deleteMany(),
    prisma.inventoryItem.deleteMany(),
    prisma.productVariant.deleteMany(),
    prisma.productImage.deleteMany(),
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.supplierInquiry.deleteMany(),
    prisma.supplier.deleteMany(),
    prisma.warehouse.deleteMany(),
    prisma.article.deleteMany(),
    prisma.contactMessage.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.auditLog.deleteMany(),
    prisma.session.deleteMany(),
    prisma.user.deleteMany(),
    prisma.setting.deleteMany(),
  ]);

  console.log("· Usuarios…");
  const [superAdmin, sales, warehouse] = await Promise.all([
    prisma.user.create({
      data: {
        email: "admin@cubancaribbean.example",
        name: "Administrador General",
        role: "SUPER_ADMIN",
        passwordHash: await hash("Admin1234!Cambiar", ARGON),
      },
    }),
    prisma.user.create({
      data: {
        email: "comercial@cubancaribbean.example",
        name: "Equipo Comercial",
        role: "SALES",
        passwordHash: await hash("Comercial1234!", ARGON),
      },
    }),
    prisma.user.create({
      data: {
        email: "almacen@cubancaribbean.example",
        name: "Responsable de Almacén",
        role: "WAREHOUSE",
        passwordHash: await hash("Almacen1234!", ARGON),
      },
    }),
  ]);
  console.log(`  ${superAdmin.email} / ${sales.email} / ${warehouse.email} (cambiar contraseñas)`);

  console.log("· Almacenes…");
  const [mainWarehouse, coldWarehouse] = await Promise.all([
    prisma.warehouse.create({ data: { code: "ALM-HAV", name: "Almacén Central La Habana", city: "La Habana" } }),
    prisma.warehouse.create({ data: { code: "ALM-FRIO", name: "Cámara de frío", city: "La Habana" } }),
  ]);

  console.log("· Categorías…");
  const applianceCategories = await Promise.all(
    [
      ["refrigeradores", "Refrigeradores"],
      ["congeladores", "Congeladores"],
      ["lavadoras", "Lavadoras"],
      ["secadoras", "Secadoras"],
      ["aires-acondicionados", "Aires acondicionados"],
      ["cocinas", "Cocinas"],
      ["hornos", "Hornos"],
      ["microondas", "Microondas"],
      ["televisores", "Televisores"],
      ["pequenos-electrodomesticos", "Pequeños electrodomésticos"],
      ["equipamiento-hogar", "Equipamiento de hogar"],
    ].map(([slug, name], index) =>
      prisma.category.create({
        data: { slug, name, division: "APPLIANCE", sortOrder: index },
      }),
    ),
  );

  const foodCategories = await Promise.all(
    [
      ["arroz-cereales", "Arroz y cereales"],
      ["granos-legumbres", "Granos y legumbres"],
      ["aceites", "Aceites de cocina"],
      ["conservas", "Conservas"],
      ["pastas-harinas", "Pastas y harinas"],
      ["lacteos", "Lácteos"],
      ["carnes", "Carnes"],
      ["pescados-mariscos", "Pescados y mariscos"],
      ["congelados", "Productos congelados"],
      ["bebidas", "Bebidas"],
      ["canasta-basica", "Canasta básica"],
    ].map(([slug, name], index) =>
      prisma.category.create({
        data: { slug, name, division: "FOOD", sortOrder: index },
      }),
    ),
  );

  console.log("· Marcas…");
  const brandData: [string, string, string][] = [
    ["Mabe", "México", "Línea blanca y cocción para el mercado latinoamericano."],
    ["Samsung", "Corea del Sur", "Electrónica de consumo y electrodomésticos."],
    ["LG", "Corea del Sur", "Línea blanca y climatización."],
    ["Hisense", "China", "Televisores y climatización."],
    ["Oster", "Estados Unidos", "Pequeños electrodomésticos."],
    ["Nestlé", "Suiza", "Alimentos y bebidas."],
    ["La Favorita", "España", "Conservas y aceites."],
    ["Diana", "Colombia", "Arroz y cereales."],
  ];
  const brands = await Promise.all(
    brandData.map(([name, country, description]) =>
      prisma.brand.create({
        data: { name, slug: name.toLowerCase().replace(/\s+/g, "-"), country, description },
      }),
    ),
  );
  const brandBySlug = new Map(brands.map((b) => [b.slug, b]));

  console.log("· Proveedores…");
  const suppliers = await Promise.all([
    prisma.supplier.create({
      data: {
        code: "PRV-MX-001",
        name: "Distribuidora Andina S.A.",
        legalName: "Distribuidora Andina S.A. de C.V.",
        country: "México",
        contactName: "Compras Internacionales",
        email: "ventas@andina.example",
        productSummary: "Línea blanca y cocción",
        incoterm: "FOB",
        paymentTerms: "30 días",
        leadTimeDays: 45,
        status: "ACTIVE",
        rating: 4,
      },
    }),
    prisma.supplier.create({
      data: {
        code: "PRV-ES-002",
        name: "Ibérica Foods",
        legalName: "Ibérica Foods S.L.",
        country: "España",
        contactName: "Export Department",
        email: "export@ibericafoods.example",
        productSummary: "Conservas, aceites y lácteos",
        incoterm: "CIF",
        paymentTerms: "50% anticipo",
        leadTimeDays: 35,
        status: "ACTIVE",
        rating: 5,
      },
    }),
    prisma.supplier.create({
      data: {
        code: "PRV-CN-003",
        name: "Ningbo Home Appliances",
        country: "China",
        productSummary: "Climatización y pequeños electrodomésticos",
        incoterm: "FOB",
        paymentTerms: "Carta de crédito",
        leadTimeDays: 60,
        status: "PROSPECT",
      },
    }),
  ]);

  console.log("· Productos…");
  type SeedProduct = {
    sku: string;
    slug: string;
    name: string;
    division: "APPLIANCE" | "FOOD";
    categorySlug: string;
    brandSlug: string;
    model?: string;
    short: string;
    description: string;
    price?: number;
    featured?: boolean;
    availability: "IN_STOCK" | "LOW_STOCK" | "IN_TRANSIT" | "ON_ORDER";
    voltage?: string;
    frequency?: string;
    warranty?: number;
    origin?: string;
    storage?: string;
    shelfLife?: number;
    unitsPerCase?: number;
    netWeight?: number;
    stock: number;
    cold?: boolean;
  };

  const productsData: SeedProduct[] = [
    {
      sku: "REF-MABE-450",
      slug: "refrigerador-mabe-450l",
      name: "Refrigerador Mabe 450 L No Frost",
      division: "APPLIANCE",
      categorySlug: "refrigeradores",
      brandSlug: "mabe",
      model: "RMA450",
      short: "Refrigerador de dos puertas con tecnología No Frost y dispensador.",
      description:
        "Refrigerador doméstico de 450 litros con sistema No Frost, dos puertas y cajón de verduras de humedad controlada.\nIncluye estantes de vidrio templado ajustables y luz LED interior. Verificar voltaje y frecuencia antes de la instalación.",
      featured: true,
      availability: "IN_STOCK",
      voltage: "220V",
      frequency: "60 Hz",
      warranty: 12,
      origin: "México",
      stock: 24,
    },
    {
      sku: "LAV-LG-18",
      slug: "lavadora-lg-18kg",
      name: "Lavadora LG 18 kg Carga Superior",
      division: "APPLIANCE",
      categorySlug: "lavadoras",
      brandSlug: "lg",
      model: "WT18",
      short: "Lavadora de carga superior con 8 programas y tambor de acero inoxidable.",
      description:
        "Lavadora automática de 18 kg con tecnología de movimiento inteligente, 8 programas de lavado y filtro antipelusa.\nConsumo energético clase A. Requiere instalación con toma de agua y desagüe.",
      featured: true,
      availability: "LOW_STOCK",
      voltage: "220V",
      frequency: "60 Hz",
      warranty: 12,
      origin: "Corea del Sur",
      stock: 6,
    },
    {
      sku: "AA-SAM-12000",
      slug: "aire-acondicionado-samsung-12000btu",
      name: "Aire Acondicionado Samsung 12 000 BTU Inverter",
      division: "APPLIANCE",
      categorySlug: "aires-acondicionados",
      brandSlug: "samsung",
      model: "AR12",
      short: "Split inverter de 12 000 BTU con bajo consumo y control remoto.",
      description:
        "Equipo split inverter de 12 000 BTU para habitaciones de hasta 25 m². Incluye unidad exterior, control remoto y kit de instalación básico.\nLa instalación debe realizarla un técnico certificado.",
      availability: "IN_TRANSIT",
      voltage: "220V",
      frequency: "60 Hz",
      warranty: 24,
      origin: "Corea del Sur",
      stock: 0,
    },
    {
      sku: "TV-HIS-55",
      slug: "televisor-hisense-55-4k",
      name: "Televisor Hisense 55\" 4K UHD",
      division: "APPLIANCE",
      categorySlug: "televisores",
      brandSlug: "hisense",
      model: "55A6",
      short: "Smart TV 4K de 55 pulgadas con HDR y sistema operativo integrado.",
      description:
        "Televisor LED 4K UHD de 55 pulgadas con HDR, tres entradas HDMI y conectividad Wi-Fi.\nIncluye soporte de mesa y control remoto. Compatible con montaje VESA.",
      price: 44900,
      availability: "IN_STOCK",
      voltage: "110-240V",
      frequency: "50/60 Hz",
      warranty: 12,
      origin: "China",
      stock: 15,
    },
    {
      sku: "MIC-OST-23",
      slug: "microondas-oster-23l",
      name: "Microondas Oster 23 L Digital",
      division: "APPLIANCE",
      categorySlug: "microondas",
      brandSlug: "oster",
      model: "OG23",
      short: "Microondas digital de 23 litros con 10 niveles de potencia.",
      description:
        "Horno microondas de 23 litros con panel digital, 10 niveles de potencia y función descongelar por peso.\nInterior de acero inoxidable y plato giratorio de vidrio.",
      featured: true,
      price: 12900,
      availability: "IN_STOCK",
      voltage: "110V",
      frequency: "60 Hz",
      warranty: 12,
      origin: "China",
      stock: 32,
    },
    {
      sku: "ARR-DIA-50",
      slug: "arroz-diana-50kg",
      name: "Arroz blanco Diana saco 50 kg",
      division: "FOOD",
      categorySlug: "arroz-cereales",
      brandSlug: "diana",
      short: "Arroz blanco de grano largo, saco de 50 kg para distribución mayorista.",
      description:
        "Arroz blanco de grano largo seleccionado, empacado en saco de polipropileno de 50 kg.\nAlmacenar en lugar seco y ventilado, alejado de la humedad y la luz directa.",
      availability: "IN_STOCK",
      origin: "Colombia",
      storage: "Lugar seco, 15-25 °C",
      shelfLife: 540,
      unitsPerCase: 1,
      netWeight: 50000,
      stock: 120,
    },
    {
      sku: "ACE-FAV-5",
      slug: "aceite-la-favorita-5l",
      name: "Aceite de girasol La Favorita 5 L",
      division: "FOOD",
      categorySlug: "aceites",
      brandSlug: "la-favorita",
      short: "Aceite de girasol refinado, garrafa de 5 litros.",
      description:
        "Aceite de girasol refinado de uso culinario, presentación de 5 litros con asa.\nConservar en lugar fresco y seco, protegido de la luz solar directa.",
      featured: true,
      price: 2450,
      availability: "IN_STOCK",
      origin: "España",
      storage: "Lugar fresco, 12-20 °C",
      shelfLife: 365,
      unitsPerCase: 4,
      netWeight: 4600,
      stock: 210,
    },
    {
      sku: "CON-FAV-ATUN",
      slug: "atun-la-favorita-170g",
      name: "Atún en aceite La Favorita 170 g",
      division: "FOOD",
      categorySlug: "conservas",
      brandSlug: "la-favorita",
      short: "Atún claro en aceite de girasol, lata de 170 g.",
      description:
        "Atún claro en aceite de girasol, presentación de 170 g escurrido.\nProducto listo para consumo. Una vez abierto, conservar refrigerado y consumir en 24 horas.",
      availability: "IN_STOCK",
      origin: "España",
      storage: "Temperatura ambiente",
      shelfLife: 730,
      unitsPerCase: 48,
      netWeight: 170,
      stock: 480,
    },
    {
      sku: "LAC-NES-LECHE",
      slug: "leche-nestle-polvo-800g",
      name: "Leche en polvo Nestlé 800 g",
      division: "FOOD",
      categorySlug: "lacteos",
      brandSlug: "nestle",
      short: "Leche entera en polvo instantánea, lata de 800 g.",
      description:
        "Leche entera en polvo instantánea, enriquecida con vitaminas A y D.\nReconstituir según instrucciones del envase. Consumir preferentemente antes de la fecha indicada.",
      availability: "LOW_STOCK",
      price: 1890,
      origin: "Suiza",
      storage: "Lugar seco, 15-25 °C",
      shelfLife: 365,
      unitsPerCase: 12,
      netWeight: 800,
      stock: 9,
    },
    {
      sku: "CONG-CAM-PESCA",
      slug: "filete-merluza-congelado-1kg",
      name: "Filete de merluza congelado 1 kg",
      division: "FOOD",
      categorySlug: "congelados",
      brandSlug: "la-favorita",
      short: "Filete de merluza sin espinas, bolsa de 1 kg ultracongelado.",
      description:
        "Filete de merluza sin piel ni espinas, ultracongelado a -18 °C.\nMantener la cadena de frío en todo momento. No recongelar después de descongelado.",
      availability: "IN_TRANSIT",
      origin: "España",
      storage: "-18 °C o inferior",
      shelfLife: 365,
      unitsPerCase: 10,
      netWeight: 1000,
      stock: 0,
      cold: true,
    },
    {
      sku: "COC-MABE-6H",
      slug: "cocina-mabe-6-hornillas",
      name: "Cocina Mabe 6 hornillas con horno",
      division: "APPLIANCE",
      categorySlug: "cocinas",
      brandSlug: "mabe",
      model: "C6H",
      short: "Estufa de gas de 6 hornillas con horno y encendido electrónico.",
      description:
        "Estufa doméstica de gas con 6 hornillas, horno con parrilla y encendido electrónico.\nRequiere instalación de gas por personal autorizado y ventilación adecuada.",
      availability: "ON_ORDER",
      voltage: "110V",
      frequency: "60 Hz",
      warranty: 12,
      origin: "México",
      stock: 0,
    },
    {
      sku: "PEQ-OST-BAT",
      slug: "batidora-oster-5-velocidades",
      name: "Batidora de pedestal Oster 5 velocidades",
      division: "APPLIANCE",
      categorySlug: "pequenos-electrodomesticos",
      brandSlug: "oster",
      model: "OB5",
      short: "Batidora de pedestal con 5 velocidades y bol de acero inoxidable.",
      description:
        "Batidora de pedestal con motor de 300 W, 5 velocidades y función turbo. Incluye bol de acero inoxidable de 4 litros y batidores de repuesto.",
      price: 8900,
      availability: "IN_STOCK",
      voltage: "110V",
      frequency: "60 Hz",
      warranty: 12,
      origin: "China",
      stock: 18,
    },
  ];

  const products = [];
  for (const data of productsData) {
    const category = [...applianceCategories, ...foodCategories].find((c) => c.slug === data.categorySlug);
    const brand = brandBySlug.get(data.brandSlug);
    if (!category) continue;

    const product = await prisma.product.create({
      data: {
        sku: data.sku,
        slug: data.slug,
        name: data.name,
        division: data.division,
        categoryId: category.id,
        brandId: brand?.id ?? null,
        supplierId: suppliers[data.division === "APPLIANCE" ? 0 : 1].id,
        model: data.model,
        shortDescription: data.short,
        description: data.description,
        priceCents: data.price ? data.price * 100 : null,
        isQuoteOnly: !data.price,
        isFeatured: data.featured ?? false,
        availability: data.availability,
        voltage: data.voltage,
        frequency: data.frequency,
        warrantyMonths: data.warranty,
        originCountry: data.origin,
        storageConditions: data.storage,
        shelfLifeDays: data.shelfLife,
        unitsPerCase: data.unitsPerCase,
        netWeightGrams: data.netWeight,
      },
    });
    products.push({ ...product, seed: data });

    const warehouse = data.cold ? coldWarehouse : mainWarehouse;
    await prisma.inventoryItem.create({
      data: {
        productId: product.id,
        warehouseId: warehouse.id,
        onHand: data.stock,
        reorderPoint: 10,
      },
    });

    if (data.stock > 0) {
      await prisma.inventoryMovement.create({
        data: {
          productId: product.id,
          warehouseId: warehouse.id,
          type: "RECEIPT",
          quantity: data.stock,
          previousBalance: 0,
          newBalance: data.stock,
          notes: "Carga inicial de inventario (seed).",
          userId: superAdmin.id,
          referenceType: "SEED",
        },
      });
    }

    if (data.cold && data.stock > 0) {
      await prisma.lot.create({
        data: {
          productId: product.id,
          warehouseId: coldWarehouse.id,
          code: "L-2026-001",
          quantity: data.stock,
          expiresAt: new Date(Date.now() + 45 * 86400_000),
        },
      });
    }
  }
  console.log(`  ${products.length} productos creados`);

  console.log("· Clientes y cotizaciones…");
  const customers = await Promise.all([
    prisma.customer.create({
      data: {
        code: "CL-0001",
        type: "DISTRIBUTOR",
        status: "ACTIVE",
        name: "María Fernández",
        companyName: "Distribuidora Habana Norte",
        email: "compras@habananorte.example",
        phone: "+53 555 000 111",
        country: "Cuba",
        city: "La Habana",
        destinationCity: "La Habana",
        segment: "Mayorista",
        source: "WEBSITE",
        ownerUserId: sales.id,
      },
    }),
    prisma.customer.create({
      data: {
        code: "CL-0002",
        type: "COMPANY",
        status: "ACTIVE",
        name: "Carlos Suárez",
        companyName: "Mercado Central Villa Clara",
        email: "gerencia@mercadovc.example",
        phone: "+53 555 000 222",
        country: "Cuba",
        city: "Santa Clara",
        destinationCity: "Villa Clara",
        segment: "Retail",
        source: "REFERRAL",
        ownerUserId: sales.id,
      },
    }),
    prisma.customer.create({
      data: {
        code: "CL-0003",
        type: "COMPANY",
        status: "PROSPECT",
        name: "Ana Ruiz",
        companyName: "Hotel Caribe Sol",
        email: "compras@caribesol.example",
        country: "Cuba",
        city: "Varadero",
        destinationCity: "Matanzas",
        segment: "Hostelería",
        source: "SEARCH_ENGINE",
      },
    }),
  ]);

  const quotation1 = await prisma.quotation.create({
    data: {
      reference: "COT-2026-0001",
      customerId: customers[0].id,
      customerName: customers[0].name,
      email: customers[0].email,
      phone: customers[0].phone,
      customerType: "DISTRIBUTOR",
      companyName: customers[0].companyName,
      destination: "La Habana",
      status: "QUOTED",
      currency: "USD",
      subtotalCents: 2450 * 100 * 20,
      taxCents: 0,
      shippingCents: 45000,
      totalCents: 2450 * 100 * 20 + 45000,
      validUntil: new Date(Date.now() + 15 * 86400_000),
      assignedToId: sales.id,
      internalNotes: "Cliente recurrente. Mantener condiciones de flete del trimestre anterior.",
      items: {
        create: [
          {
            productId: products.find((p) => p.sku === "ACE-FAV-5")?.id,
            sku: "ACE-FAV-5",
            description: "Aceite de girasol La Favorita 5 L",
            quantity: 20,
            unitPriceCents: 2450 * 100,
            lineTotalCents: 2450 * 100 * 20,
          },
        ],
      },
      events: {
        create: [
          { toStatus: "RECEIVED", note: "Solicitud recibida desde el sitio web." },
          { fromStatus: "RECEIVED", toStatus: "UNDER_REVIEW", note: "Revisión de disponibilidad." },
          { fromStatus: "UNDER_REVIEW", toStatus: "QUOTED", note: "Cotización emitida.", userId: sales.id },
        ],
      },
    },
  });

  await prisma.quotation.create({
    data: {
      reference: "COT-2026-0002",
      customerId: customers[2].id,
      customerName: customers[2].name,
      email: customers[2].email,
      customerType: "COMPANY",
      companyName: customers[2].companyName,
      destination: "Matanzas",
      status: "RECEIVED",
      currency: "USD",
      items: {
        create: [
          {
            productId: products.find((p) => p.sku === "TV-HIS-55")?.id,
            sku: "TV-HIS-55",
            description: 'Televisor Hisense 55" 4K UHD',
            quantity: 12,
            unitPriceCents: 0,
            lineTotalCents: 0,
          },
          {
            productId: products.find((p) => p.sku === "AA-SAM-12000")?.id,
            sku: "AA-SAM-12000",
            description: "Aire Acondicionado Samsung 12 000 BTU Inverter",
            quantity: 8,
            unitPriceCents: 0,
            lineTotalCents: 0,
          },
        ],
      },
      events: { create: [{ toStatus: "RECEIVED", note: "Solicitud recibida desde el sitio web." }] },
    },
  });

  const supplierForShipment = suppliers[1];
  const shipment = await prisma.shipment.create({
    data: {
      reference: "EMB-2026-001",
      supplierId: supplierForShipment.id,
      originCountry: "España",
      originPort: "Valencia",
      destinationPort: "Mariel",
      destinationCity: "La Habana",
      carrier: "Naviera Atlántica",
      transportMode: "Marítimo FCL",
      containerRef: "MSCU-4471203",
      status: "IN_TRANSIT",
      etd: new Date(Date.now() - 12 * 86400_000),
      eta: new Date(Date.now() + 18 * 86400_000),
      notes: "Carga paletizada. Documentación completa verificada antes del embarque.",
    },
  });

  await prisma.shipmentDocument.create({
    data: {
      shipmentId: shipment.id,
      kind: "COMMERCIAL_INVOICE",
      name: "Factura comercial EMB-2026-001.pdf",
      storageKey: "shipments/emb-2026-001/invoice.pdf",
      mimeType: "application/pdf",
      sizeBytes: 184320,
      uploadedById: superAdmin.id,
    },
  });
  await prisma.shipmentDocument.create({
    data: {
      shipmentId: shipment.id,
      kind: "PACKING_LIST",
      name: "Packing list EMB-2026-001.pdf",
      storageKey: "shipments/emb-2026-001/packing.pdf",
      mimeType: "application/pdf",
      sizeBytes: 98304,
      uploadedById: superAdmin.id,
    },
  });

  console.log("· Artículos…");
  await prisma.article.create({
    data: {
      slug: "nueva-categoria-climatizacion",
      title: "Ampliamos la categoría de climatización",
      excerpt:
        "Incorporamos nuevas referencias de aire acondicionado inverter con ficha técnica de voltaje y frecuencia documentada.",
      body: "## Nuevas referencias\nAmpliamos el catálogo de climatización con equipos inverter de 9 000, 12 000 y 18 000 BTU.\nCada ficha incluye voltaje, frecuencia y potencia cuando el fabricante lo certifica.\n## Compatibilidad eléctrica\nRecordamos que la compatibilidad no se asume por marca ni por categoría: se verifica por modelo antes de confirmar la orden.",
      category: "Catálogo",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 6 * 86400_000),
      authorId: superAdmin.id,
    },
  });
  await prisma.article.create({
    data: {
      slug: "control-fefo-perecederos",
      title: "Control FEFO en productos perecederos",
      excerpt:
        "Implementamos despacho con criterio FEFO (primero en vencer, primero en salir) para todos los productos con lote y fecha de expiración.",
      body: "## Qué cambia\nLos productos congelados y refrigerados se despachan siguiendo el criterio FEFO.\n## Por qué\nReduce mermas, garantiza rotación correcta y permite reconstruir el lote entregado a cada cliente.",
      category: "Operaciones",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 20 * 86400_000),
      authorId: superAdmin.id,
    },
  });

  await prisma.notification.create({
    data: {
      audience: "ADMIN",
      title: `Nueva solicitud ${quotation1.reference}`,
      body: "Cotización emitida pendiente de seguimiento comercial.",
      href: `/admin/cotizaciones/${quotation1.id}`,
      level: "INFO",
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: superAdmin.id,
      actorEmail: superAdmin.email,
      action: "system.seed",
      entity: "System",
      metadata: { products: products.length, customers: customers.length },
    },
  });

  console.log("\n✔ Seed completado.");
  console.log("   Panel: /admin/login");
  console.log("   admin@cubancaribbean.example / Admin1234!Cambiar");
  console.log("   comercial@cubancaribbean.example / Comercial1234!");
  console.log("   almacen@cubancaribbean.example / Almacen1234!");
}

main()
  .catch((error) => {
    console.error("Seed falló:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
