import React from "react";
import Image from "next/image";

interface DeviceFrameProps {
  device: "android" | "macos" | "web";
  title: string;
  imageUrl?: string;
  caption?: string;
}

export function DeviceFrame({
  device,
  title,
  imageUrl,
  caption,
}: DeviceFrameProps) {
  if (device === "android") {
    return (
      <figure className="flex flex-col items-center gap-3">
        <div className="relative mx-auto w-[248px] rounded-[34px] border-[3px] border-[var(--border-strong)] bg-[var(--bg-canvas)] p-2.5 shadow-2xl">
          <div className="mx-auto mb-2 flex h-3 items-center justify-center">
            <span className="h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]" />
          </div>
          <div className="relative aspect-[9/17] w-full overflow-hidden rounded-[22px] border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={caption || title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col justify-between p-4 text-left">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] uppercase tracking-widest text-[var(--status-ok)]">
                      ANDROID BUILD
                    </span>
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-ok)]" />
                  </div>
                  <div className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                    {title}
                  </div>
                  <div className="h-px w-full bg-[var(--border-subtle)]" />
                </div>

                <div className="space-y-2.5">
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <div className="h-2 w-2/3 rounded bg-[var(--border-strong)]" />
                    <div className="mt-1.5 h-1.5 w-1/2 rounded bg-[var(--border-subtle)]" />
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5">
                    <div className="h-2 w-3/4 rounded bg-[var(--border-strong)]" />
                    <div className="mt-1.5 h-1.5 w-2/5 rounded bg-[var(--border-subtle)]" />
                  </div>
                  <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 font-mono text-[9px] text-[var(--text-muted)]">
                    SHA-256 &bull; APK Ready
                  </div>
                </div>

                <div className="mx-auto h-1 w-16 rounded-full bg-[var(--border-strong)]" />
              </div>
            )}
          </div>
        </div>
        {caption && (
          <figcaption className="text-center font-mono text-[11px] text-[var(--text-muted)]">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className="flex w-full flex-col gap-2.5">
      <div className="overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-600/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-600/60" />
            <span className="h-2.5 w-2.5 rounded-full bg-zinc-600/60" />
          </div>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {title}
          </span>
          <span className="w-10" />
        </div>
        <div className="relative aspect-[16/10] w-full bg-[var(--bg-canvas)]">
          {imageUrl ? (
            <Image
              src={imageUrl}
              alt={caption || title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex h-full flex-col justify-between p-6">
              <div className="flex items-center justify-between">
                <div className="font-mono text-[11px] uppercase tracking-widest text-[var(--text-muted)]">
                  {device === "macos" ? "macOS Native Build" : "Web Studio"}
                </div>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--status-ok)]">
                  ACTIVE
                </span>
              </div>
              <div>
                <div className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {title}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
                  <div className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
                  <div className="h-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
                </div>
              </div>
              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                Universal Binary &bull; Low Footprint
              </div>
            </div>
          )}
        </div>
      </div>
      {caption && (
        <figcaption className="font-mono text-[11px] text-[var(--text-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
