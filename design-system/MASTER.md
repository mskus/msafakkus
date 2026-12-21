# Minimalist Craft Studio — Design System Constitution (MASTER.md)

**Aesthetic Direction:** Raycast / Linear Craft Studio — high-contrast monochrome precision, crisp `1px` architectural hairlines, top-edge specular highlight, generous negative space, tactile typography, zero "AI slop".

## 1. Non-Negotiable Anti-AI-Slop Rules
- **ZERO Emojis** anywhere in UI chrome, navigation, badges, seed content, or templates. Use `lucide-react` (`strokeWidth={1.5}`) or monochrome geometric SVGs.
- **ZERO Purple/Cyan Neon Gradients** or blurry glowing background orbs. Depth comes exclusively from stepped tonal surfaces (`#09090B` -> `#111113` -> `#18181B`) and `1px` borders with top-edge specular reflection (`inset 0 1px 0 0 rgba(255,255,255,0.06)`).
- **ZERO Generic Fonts**: Never use `Inter`, `Roboto`, `Arial`, or `Space Grotesk`.

## 2. Typography Scale & Pairing
- **Display / Headings (`--font-display`)**: `Plus Jakarta Sans` — weights `600, 700`, tight optical tracking (`-0.03em`).
- **UI & Body (`--font-sans`)**: `IBM Plex Sans` — weights `400, 500, 600`, `16px` base, `1.6` line-height.
- **Technical Metadata (`--font-mono`)**: `JetBrains Mono` — weights `400, 500`, `font-variant-numeric: tabular-nums` for versions (`v1.4.2`), SHA-256 digests, download counts, timestamps, and live telemetry logs.

## 3. Color Tokens

### Obsidian Craft (Dark — Default)
- `--bg-canvas`: `#09090B`
- `--bg-surface`: `#111113`
- `--bg-elevated`: `#18181B`
- `--bg-hover`: `#1F1F23`
- `--border-subtle`: `rgba(255, 255, 255, 0.07)`
- `--border-strong`: `rgba(255, 255, 255, 0.14)`
- `--text-primary`: `#FAFAFA`
- `--text-secondary`: `#A1A1AA`
- `--text-muted`: `#71717A`
- `--accent-bg`: `#FAFAFA`
- `--accent-fg`: `#09090B`

### Alabaster Craft (Light — Optional Switch)
- `--bg-canvas`: `#FAFAFA`
- `--bg-surface`: `#FFFFFF`
- `--bg-elevated`: `#F4F4F5`
- `--bg-hover`: `#E4E4E7`
- `--border-subtle`: `rgba(9, 9, 11, 0.08)`
- `--border-strong`: `rgba(9, 9, 11, 0.16)`
- `--text-primary`: `#09090B`
- `--text-secondary`: `#52525B`
- `--text-muted`: `#71717A`
- `--accent-bg`: `#09090B`
- `--accent-fg`: `#FAFAFA`

### Semantic Status Indicators (Dot + Label Only)
- `--status-ok`: `#10B981` (Published / Online / Synced)
- `--status-warn`: `#F59E0B` (Maintenance / Beta)
- `--status-danger`: `#EF4444` (Force Update / Crash / Error)

## 4. Interaction & Accessibility Standards
- Minimum interactive target: `44x44px` on mobile, `>=36px` height on desktop controls.
- Focus rings: `2px solid var(--text-primary)` with `2px` offset.
- Motion: `150ms-240ms cubic-bezier(0.16, 1, 0.3, 1)` on `transform` and `opacity` only; respect `prefers-reduced-motion`.
- Contrast: `>= 4.5:1` for all body and secondary text.
