import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "atspulse_admin_session";

function getAdminSecret(): string {
  return (
    process.env.ADMIN_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    "atspulse-local-admin-secret-change-in-production"
  );
}

export function getAdminCredentialsConfig(): {
  configured: boolean;
  isLocalFallback: boolean;
  email: string;
  password: string;
} {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.ADMIN_PASSWORD;

  if (envEmail && envPassword) {
    return {
      configured: true,
      isLocalFallback: false,
      email: envEmail,
      password: envPassword,
    };
  }

  // Strictly block default credentials on Vercel production deployments
  if (process.env.VERCEL === "1") {
    return {
      configured: false,
      isLocalFallback: false,
      email: "",
      password: "",
    };
  }

  return {
    configured: true,
    isLocalFallback: true,
    email: "admin@atspulse.ai",
    password: "Admin@12345",
  };
}

export function verifyAdminCredentials(
  inputEmail: string,
  inputPassword: string
): { valid: boolean; configured: boolean; email: string } {
  const cfg = getAdminCredentialsConfig();
  if (!cfg.configured) {
    return { valid: false, configured: false, email: "" };
  }

  const normalizedInput = inputEmail.trim().toLowerCase();
  const emailHashA = crypto.createHash("sha256").update(normalizedInput).digest();
  const emailHashB = crypto.createHash("sha256").update(cfg.email).digest();
  const passHashA = crypto.createHash("sha256").update(inputPassword).digest();
  const passHashB = crypto.createHash("sha256").update(cfg.password).digest();

  const emailMatch = crypto.timingSafeEqual(emailHashA, emailHashB);
  const passMatch = crypto.timingSafeEqual(passHashA, passHashB);

  return {
    valid: emailMatch && passMatch,
    configured: true,
    email: cfg.email,
  };
}

export function signAdminToken(email: string): string {
  const exp = Date.now() + 12 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", email, exp })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(`admin:${payload}`)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminToken(token: string): { email: string } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", getAdminSecret())
    .update(`admin:${payload}`)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: string; email?: string; exp?: number };
    if (
      parsed.role !== "admin" ||
      !parsed.email ||
      !parsed.exp ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export async function getCurrentAdmin(): Promise<{ email: string } | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}
