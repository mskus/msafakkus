export const ADMIN_COOKIE_NAME = "studio_admin_session";

function getSessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.ADMIN_ACCESS_TOKEN?.trim() ||
    "dev-studio-hub-local-dev-secret-key"
  );
}

export function getExpectedAdminToken(): string | null {
  const configured = process.env.ADMIN_ACCESS_TOKEN?.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== "production") {
    return "studio-local-admin";
  }
  return null;
}

export function getAllowedAdminIdentity(): {
  githubUsername: string;
  email: string;
} {
  return {
    githubUsername: (process.env.ADMIN_GITHUB_USERNAME || "mskus").toLowerCase(),
    email: (process.env.ADMIN_EMAIL || "msafakkus@gmail.com").toLowerCase(),
  };
}

function toBase64Url(bytes: Uint8Array): string {
  let str = "";
  for (let i = 0; i < bytes.length; i += 1) {
    str += String.fromCharCode(bytes[i]);
  }
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function importHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(getSessionSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export interface AdminSessionPayload {
  actor: string;
  method: "token" | "github_oauth";
  exp: number;
}

export async function signAdminSessionCookie(
  payload: Omit<AdminSessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): Promise<string> {
  const fullPayload: AdminSessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(fullPayload)));
  const key = await importHmacKey();
  const sig = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encoded)
  );
  return `${encoded}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifyAdminSessionCookie(
  token: string | undefined | null
): Promise<AdminSessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  const [encoded, sigPart] = token.split(".");
  if (!encoded || !sigPart) return null;

  try {
    const key = await importHmacKey();
    const sigBytes = fromBase64Url(sigPart);
    const valid = await globalThis.crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
      new TextEncoder().encode(encoded)
    );
    if (!valid) return null;

    const payload = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encoded))
    ) as AdminSessionPayload;

    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
