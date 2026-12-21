import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-Project-Key",
};

const feedbackSchema = z.object({
  submission_type: z
    .enum(["feedback", "bug_report", "account_deletion"])
    .default("feedback"),
  contact_email: z.string().email("Gecerli e-posta girin").or(z.literal("")).default(""),
  account_identifier: z.string().max(180).optional().default(""),
  message: z.string().min(4, "Mesaj en az 4 karakter olmali.").max(4000),
  app_version: z.string().max(64).optional().default(""),
  device_info: z.string().max(180).optional().default(""),
});

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();
  const project = slug === "_studio" ? null : await db.getProjectBySlug(slug);

  if (slug !== "_studio" && !project) {
    return NextResponse.json(
      { error: "Proje bulunamadi." },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Form alanlari gecersiz.", details: parsed.error.flatten() },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const saved = await db.createSubmission({
    project_id: project?.id ?? null,
    submission_type: parsed.data.submission_type,
    contact_email: parsed.data.contact_email,
    account_identifier: parsed.data.account_identifier,
    message: parsed.data.message,
    app_version: parsed.data.app_version,
    device_info: parsed.data.device_info,
  });

  return NextResponse.json(
    { ok: true, id: saved.id, status: saved.status },
    { status: 201, headers: CORS_HEADERS }
  );
}
