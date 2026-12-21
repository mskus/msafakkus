import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin";

export async function PUT(request: Request) {
  const auth = await requireAdminApi();
  if (auth.error) return auth.error;

  if (process.env.VERCEL && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Production ortaminda Cloudflare R2 ortam degiskenlerini tanimlayin." },
      { status: 400 }
    );
  }

  const url = new URL(request.url);
  const rawKey = url.searchParams.get("key") || "";
  const sanitizedKey = rawKey.replace(/\.\./g, "").replace(/^\/+/, "");
  if (!sanitizedKey) {
    return NextResponse.json({ error: "Gecersiz dosya anahtari." }, { status: 400 });
  }

  const targetPath = path.join(process.cwd(), "public", "uploads", sanitizedKey);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  const buf = Buffer.from(await request.arrayBuffer());
  await fs.writeFile(targetPath, buf);

  return NextResponse.json({
    ok: true,
    publicUrl: `/uploads/${sanitizedKey}`,
    size: buf.byteLength,
  });
}
