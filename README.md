<div align="center">

<a href="https://analogouscolor.com/figma">
  <img src="./assets/cover-1920x1080.png" alt="Analogous Colors: Figma Variables &amp; Harmony Studio" width="100%" />
</a>

<br />
<br />

<a href="./LICENSE"><img src="./assets/badges/license-mit.svg" alt="License: MIT" /></a>
<a href="https://analogouscolor.com/figma"><img src="./assets/badges/free-modes.svg" alt="Figma Free Dual Light/Dark Collections" /></a>
<a href="https://analogouscolor.com/tailwind-shades"><img src="./assets/badges/spec.svg" alt="Oklab 50-950 + APCA Specimen" /></a>

# `@analogouscolor/figma-variables-studio`

**Free open-source Figma plugin that eliminates the Variable Modes paywall — generating Light &amp; Dark Local Variable collections, 11-step Oklab tonal ramps (`50–950`), and 1-click APCA specimen cards straight on your Figma canvas.**

[Open Web Bridge](https://analogouscolor.com/figma) &bull; [Tailwind 50&ndash;950 Lab](https://analogouscolor.com/tailwind-shades) &bull; [Figma Community `@analogouscolors`](https://www.figma.com/@analogouscolors)

</div>

---

### Why Designers &amp; Design Engineers Use This Plugin

| Pain Point in Figma | What `figma-variables-studio` Solves |
| :--- | :--- |
| **Paid Variable Modes Gate** | Automatically falls back to clean **Dual `(Light)` and `(Dark)` Collections** + native Paint Styles for designers on **Figma Free Starter** plans. |
| **Manual Shade Ramp Math** | Synthesizes full **11-step Oklab tonal scales (`50–950`)** (`brand/canvas`, `primary-cta`, `secondary-surface`, `accent`, `text-ink`) without muddy yellows. |
| **Disconnected Contrast Audits** | Click **"Draw on Canvas"** to stamp an Auto Layout studio specimen card with exact HEX values and measured **APCA contrast scores**. |
| **Broken Design-to-Code Sync** | Pairs seamlessly with [dtcg-tailwind-exporter](https://github.com/AnalogousColors/dtcg-tailwind-exporter) and [apca-oklch-metrology](https://github.com/AnalogousColors/apca-oklch-metrology) for Tailwind CSS v4 `@theme` parity. |

---

### Local Installation in Figma Desktop (30 Seconds)

1. Clone this repository:
   ```bash
   git clone https://github.com/AnalogousColors/figma-variables-studio.git
   ```
2. In Figma Desktop, open **Plugins &rarr; Development &rarr; Import plugin from manifest...** and select `manifest.json`.
3. Press `Spacebar` inside the plugin to roll harmonic palettes, generate Figma Local Variables, or stamp an APCA Specimen Card onto your canvas.

### Verification

```bash
npm test
```
