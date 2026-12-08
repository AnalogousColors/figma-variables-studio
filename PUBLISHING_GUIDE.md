# Step-by-Step Figma Community Publishing Guide

This guide walks you through submitting the **Analogous Colors** plugin to the official **Figma Community**.

---

## 🛠️ Prerequisites (All Prepared)
Your plugin folder is already compiled and packaged:
- ✅ `manifest.json`: Production manifest configured for Figma & FigJam.
- ✅ `code.js` & `ui.html`: Compiled IIFE code bundle with zero errors.
- ✅ `assets/cover-1920x1080.png`: Pre-rendered high-res 16:9 cover banner.
- ✅ `assets/icon-128.png`: Pre-rendered 128×128 app icon.
- ✅ `COMMUNITY_LISTING.md`: Copy-paste ready description, tags, and metadata.

---

## 🚀 3-Step Publishing Process

### Step 1: Import into Figma Desktop
1. Open the **Figma Desktop App** on your computer.
2. Open any design draft or create a new file.
3. Click the top-left **Figma Menu (F icon)** → **Plugins** → **Development** → **Import plugin from manifest...**.
4. Navigate to your project folder:
   `c:\Users\sudar\Analogous Colors\figma-plugin\`
5. Select `manifest.json` and click **Open**.
6. The plugin now appears under your **Development** plugins!

---

### Step 2: Verify in Figma Canvas
1. Press `Shift + I` → click the **Plugins** tab.
2. Click **Analogous Colors: Local Variables & Harmony Studio**.
3. In the plugin window:
   - Click **"Import to Local Variables"** → Open the Variables panel in Figma (`Shift + Space` or right sidebar) to verify that the `Analogous Colors` collection and Light/Dark modes are created.
   - Click **"Draw on Canvas"** → Verify that the auto-layout specimen card appears with high-contrast text and APCA badges.

---

### Step 3: Publish to the Figma Community
1. In the top Figma Menu, go to **Plugins** → **Development** → **Analogous Colors**.
2. Click the three dots menu (**`...`**) next to the plugin name, or right-click and select **Publish...**.
3. In the Figma Publishing modal, fill out the fields using [COMMUNITY_LISTING.md](file:///c:/Users/sudar/Analogous%20Colors/figma-plugin/COMMUNITY_LISTING.md):
   - **Name:** `Analogous Colors: Local Variables & Harmony Studio`
   - **Tagline:** `1-click harmonic palettes, 11-step tonal ramps, and Local Variables for design systems.`
   - **Icon:** Click upload and choose `figma-plugin/assets/icon-128.png`
   - **Cover art:** Click upload and choose `figma-plugin/assets/cover-1920x1080.png`
   - **Description:** Copy and paste the Markdown content from `COMMUNITY_LISTING.md`
   - **Tags:** Add `color palette`, `local variables`, `design tokens`, `contrast checker`, `tailwind`, `apca`, `color harmony`
   - **Support contact:** `support@analogouscolor.com`
4. Click **Publish to Community**.

---

## ⏱️ What Happens Next?
- Figma will review your submission (typically **24 to 72 hours**).
- Once approved, your plugin will be live at:
  `https://www.figma.com/community/plugin/<your_plugin_id>/analogous-colors`
- You can then add the official Figma Community link directly to [src/pages/figma.astro](file:///c:/Users/sudar/Analogous%20Colors/src/pages/figma.astro)!
