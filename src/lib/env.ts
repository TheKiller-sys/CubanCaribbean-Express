/**
 * Acceso tipado y validado a variables de entorno.
 * No lanza en build: devuelve fallbacks explícitos para no romper el render estático,
 * pero deja rastro en consola cuando algo crítico falta.
 */

function read(key: string): string | undefined {
  const value = process.env[key];
  if (value === undefined || value === "") return undefined;
  return value;
}

function required(key: string, fallback: string): string {
  const value = read(key);
  if (!value) {
    if (typeof window === "undefined") {
      console.warn(`[env] Falta ${key}; usando fallback no productivo.`);
    }
    return fallback;
  }
  return value;
}

export const env = {
  appUrl: required("APP_URL", "http://localhost:3000"),
  appName: read("APP_NAME") ?? "CubanCaribbean Express",
  isProduction: process.env.NODE_ENV === "production",
  sessionTtlHours: Number(read("SESSION_TTL_HOURS") ?? 12),
  adminMfaRequired: (read("ADMIN_MFA_REQUIRED") ?? "false") === "true",
  rateLimit: {
    quotationPerHour: Number(read("RATE_LIMIT_QUOTATION_PER_HOUR") ?? 10),
    loginPer15Min: Number(read("RATE_LIMIT_LOGIN_PER_15MIN") ?? 8),
  },
  storage: {
    driver: (read("STORAGE_DRIVER") ?? "local") as "local" | "s3",
    localDir: read("STORAGE_LOCAL_DIR") ?? "./uploads",
    s3Bucket: read("S3_BUCKET"),
    s3Endpoint: read("S3_ENDPOINT"),
  },
  mail: {
    driver: (read("MAIL_DRIVER") ?? "console") as "console" | "smtp",
    host: read("SMTP_HOST"),
    port: Number(read("SMTP_PORT") ?? 587),
    secure: (read("SMTP_SECURE") ?? "false") === "true",
    user: read("SMTP_USER"),
    password: read("SMTP_PASSWORD"),
    from: read("MAIL_FROM") ?? "no-reply@cubancaribbean.example",
    salesInbox: read("MAIL_SALES_INBOX") ?? "ventas@cubancaribbean.example",
  },
  captcha: {
    provider: (read("CAPTCHA_PROVIDER") ?? "none") as "none" | "turnstile" | "hcaptcha",
    secret: read("CAPTCHA_SECRET_KEY"),
  },
} as const;

/**
 * Datos corporativos. Son PLACEHOLDERS configurables: no se debe publicar
 * información legal, fiscal o de contacto no verificada.
 */
export const company = {
  legalName: read("NEXT_PUBLIC_COMPANY_LEGAL_NAME") ?? "CubanCaribbean Express",
  email: read("NEXT_PUBLIC_COMPANY_EMAIL") ?? "contacto@cubancaribbean.example",
  phone: read("NEXT_PUBLIC_COMPANY_PHONE") ?? "+00 000 000 000",
  address: read("NEXT_PUBLIC_COMPANY_ADDRESS") ?? "Dirección pendiente de verificación",
  taxId: read("NEXT_PUBLIC_COMPANY_TAX_ID") ?? "",
  whatsappUrl: read("NEXT_PUBLIC_WHATSAPP_URL") ?? "",
} as const;

export function isPlaceholder(value: string) {
  return /example|pendiente|000 000/i.test(value);
}
