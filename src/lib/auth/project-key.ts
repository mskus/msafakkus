import crypto from "crypto";
import { hashApiKey, type Project } from "@/lib/db";

export function verifyProjectApiKey(
  project: Pick<Project, "api_key_hash">,
  rawKey: string | null | undefined
): boolean {
  const key = (rawKey || "").trim();
  if (!key || !project.api_key_hash) return false;
  const computed = hashApiKey(key);
  const bufA = Buffer.from(computed, "utf8");
  const bufB = Buffer.from(project.api_key_hash, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
