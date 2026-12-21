import { after, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  syncSingleRepository,
  verifyGitHubWebhookSignature,
} from "@/lib/github/sync";
import { pingIndexNow } from "@/lib/seo/indexnow";

export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "GITHUB_WEBHOOK_SECRET tanimli degil." },
      { status: 500 }
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");

  if (!verifyGitHubWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Gecersiz webhook imzasi." }, { status: 401 });
  }

  const event = request.headers.get("x-github-event") || "ping";
  if (event === "ping") {
    return NextResponse.json({ ok: true, pong: true });
  }

  const payload = JSON.parse(rawBody) as {
    repository?: {
      id: number;
      name: string;
      full_name: string;
      description: string | null;
      html_url: string;
      homepage: string | null;
      language: string | null;
      topics?: string[];
      stargazers_count: number;
      forks_count: number;
      open_issues_count: number;
      default_branch: string;
      fork: boolean;
      archived: boolean;
      private: boolean;
    };
  };

  if (payload.repository && !payload.repository.archived) {
    const saved = await syncSingleRepository(payload.repository, {
      autoPublishNew: !payload.repository.private,
    });

    revalidatePath("/");
    revalidatePath(`/projects/${saved.slug}`);
    revalidatePath(`/projects/${saved.slug}/download`);
    revalidatePath("/sitemap.xml");
    revalidatePath("/feed.xml");

    if (saved.is_published) {
      after(async () => {
        await pingIndexNow([
          `/projects/${saved.slug}`,
          `/projects/${saved.slug}/download`,
        ]);
      });
    }

    return NextResponse.json({ ok: true, synced: saved.slug, event });
  }

  return NextResponse.json({ ok: true, ignored: true, event });
}
