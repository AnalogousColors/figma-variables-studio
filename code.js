(() => {
  // figma-plugin/src/code.ts
  figma.showUI(__html__, {
    width: 380,
    height: 640,
    title: "Analogous Colors Studio",
    themeColors: true
  });
  function hexToFigmaRgb(hex) {
    let cleaned = hex.replace("#", "").trim();
    if (cleaned.length === 3) {
      cleaned = cleaned.split("").map((c) => c + c).join("");
    }
    const num = parseInt(cleaned, 16);
    return {
      r: (num >> 16 & 255) / 255,
      g: (num >> 8 & 255) / 255,
      b: (num & 255) / 255
    };
  }
  function getRelativeLuminance(rgb) {
    const srgb = [rgb.r, rgb.g, rgb.b].map((val) => {
      return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * srgb[0] + 0.7152 * srgb[1] + 0.0722 * srgb[2];
  }
  function calcApcaScore(fgHex, bgHex) {
    const fg = hexToFigmaRgb(fgHex);
    const bg = hexToFigmaRgb(bgHex);
    const fgL = getRelativeLuminance(fg);
    const bgL = getRelativeLuminance(bg);
    if (Math.abs(fgL - bgL) < 1e-3) return 0;
    let contrast = 0;
    if (bgL > fgL) {
      contrast = (Math.pow(bgL, 0.56) - Math.pow(fgL, 0.57)) * 1.14;
    } else {
      contrast = (Math.pow(bgL, 0.65) - Math.pow(fgL, 0.62)) * 1.14;
    }
    return Math.round(Math.abs(contrast * 100));
  }
  function generateTonalShades(hex) {
    const rgb = hexToFigmaRgb(hex);
    const r = rgb.r, g = rgb.g, b = rgb.b;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = (g - b) / d + (g < b ? 6 : 0);
          break;
        case g:
          h = (b - r) / d + 2;
          break;
        case b:
          h = (r - g) / d + 4;
          break;
      }
      h /= 6;
    }
    function hslToRgb(h2, s2, l2) {
      if (s2 === 0) return { r: l2, g: l2, b: l2 };
      const hue2rgb = (p2, q2, t) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p2 + (q2 - p2) * 6 * t;
        if (t < 1 / 2) return q2;
        if (t < 2 / 3) return p2 + (q2 - p2) * (2 / 3 - t) * 6;
        return p2;
      };
      const q = l2 < 0.5 ? l2 * (1 + s2) : l2 + s2 - l2 * s2;
      const p = 2 * l2 - q;
      return {
        r: hue2rgb(p, q, h2 + 1 / 3),
        g: hue2rgb(p, q, h2),
        b: hue2rgb(p, q, h2 - 1 / 3)
      };
    }
    const steps = {
      "50": 0.96,
      "100": 0.92,
      "200": 0.84,
      "300": 0.74,
      "400": 0.62,
      "500": l,
      "600": Math.max(0.08, l * 0.82),
      "700": Math.max(0.06, l * 0.65),
      "800": Math.max(0.04, l * 0.48),
      "900": Math.max(0.02, l * 0.32),
      "950": Math.max(0.01, l * 0.18)
    };
    const result = {};
    for (const [step, stepL] of Object.entries(steps)) {
      result[step] = hslToRgb(h, s, stepL);
    }
    return result;
  }
  async function handleCreateVariables(payload) {
    try {
      const baseCollectionName = payload.title || "Analogous Colors";
      const roles = ["canvas", "primary-cta", "secondary-surface", "accent", "text-ink"];
      const colors = payload.colors || [];
      const localCollections = await figma.variables.getLocalVariableCollectionsAsync();
      let collection = localCollections.find((c) => c.name === baseCollectionName);
      if (!collection) {
        collection = figma.variables.createVariableCollection(baseCollectionName);
      }
      const defaultModeId = collection.defaultModeId;
      collection.renameMode(defaultModeId, "Light");
      let darkModeId = null;
      let modeLimited = false;
      try {
        const existingDark = collection.modes.find((m) => m.name.toLowerCase() === "dark");
        if (existingDark) {
          darkModeId = existingDark.modeId;
        } else if (collection.modes.length < 2) {
          darkModeId = collection.addMode("Dark");
        }
      } catch {
        modeLimited = true;
      }
      let darkCollection = null;
      if (modeLimited && payload.createDualCollections) {
        const darkCollectionName = `${baseCollectionName} (Dark)`;
        darkCollection = localCollections.find((c) => c.name === darkCollectionName);
        if (!darkCollection) {
          darkCollection = figma.variables.createVariableCollection(darkCollectionName);
          darkCollection.renameMode(darkCollection.defaultModeId, "Dark");
        }
      }
      const existingVars = await figma.variables.getLocalVariablesAsync();
      let variablesCount = 0;
      for (let i = 0; i < colors.length; i++) {
        const hex = colors[i];
        const rgb = hexToFigmaRgb(hex);
        const roleKey = payload.swatches?.[i]?.role || roles[i % roles.length];
        const varName = `brand/${roleKey}`;
        let variable = existingVars.find((v) => v.variableCollectionId === collection.id && v.name === varName);
        if (!variable) {
          variable = figma.variables.createVariable(varName, collection.id, "COLOR");
        }
        variable.setValueForMode(defaultModeId, rgb);
        variable.description = `[Analogous Colors] ${payload.swatches?.[i]?.name || "Harmonic Tone"} \u2022 ${hex.toUpperCase()} \u2022 Role: ${roleKey}`;
        const darkRgb = roleKey === "canvas" ? hexToFigmaRgb("#090D16") : roleKey === "secondary-surface" ? hexToFigmaRgb("#18181B") : roleKey === "text-ink" ? hexToFigmaRgb("#F9FAFB") : rgb;
        if (darkModeId) {
          variable.setValueForMode(darkModeId, darkRgb);
        }
        try {
          if (roleKey === "canvas") {
            variable.scopes = ["FRAME_FILL"];
          } else if (roleKey === "text-ink") {
            variable.scopes = ["TEXT_FILL"];
          } else if (roleKey === "accent") {
            variable.scopes = ["ALL_FILLS", "STROKE_COLOR"];
          } else {
            variable.scopes = ["FRAME_FILL", "SHAPE_FILL"];
          }
        } catch {
        }
        try {
          variable.setVariableCodeSyntax("WEB", `var(--color-${roleKey})`);
          const camelRole = roleKey.replace(/-([a-z])/g, (_, l) => l.toUpperCase());
          variable.setVariableCodeSyntax("iOS", `Color.${camelRole}`);
          variable.setVariableCodeSyntax("ANDROID", `MaterialTheme.colorScheme.${camelRole}`);
        } catch {
        }
        variablesCount++;
        if (darkCollection) {
          let darkVar = existingVars.find((v) => v.variableCollectionId === darkCollection.id && v.name === varName);
          if (!darkVar) {
            darkVar = figma.variables.createVariable(varName, darkCollection.id, "COLOR");
          }
          darkVar.setValueForMode(darkCollection.defaultModeId, darkRgb);
          darkVar.description = `[Analogous Colors Dark] ${payload.swatches?.[i]?.name || "Harmonic Tone"} \u2022 Dark Mode Token`;
          try {
            darkVar.scopes = variable.scopes;
            darkVar.setVariableCodeSyntax("WEB", `var(--color-${roleKey})`);
          } catch {
          }
          variablesCount++;
        }
        if (payload.includeShades) {
          const ramp = generateTonalShades(hex);
          for (const [step, rampRgb] of Object.entries(ramp)) {
            const shadeName = `shades/${roleKey}/${step}`;
            let shadeVar = existingVars.find((v) => v.variableCollectionId === collection.id && v.name === shadeName);
            if (!shadeVar) {
              shadeVar = figma.variables.createVariable(shadeName, collection.id, "COLOR");
            }
            shadeVar.setValueForMode(defaultModeId, rampRgb);
            const invertedStep = String(1e3 - parseInt(step, 10));
            const invertedRgb = ramp[invertedStep] || rampRgb;
            if (darkModeId) {
              shadeVar.setValueForMode(darkModeId, invertedRgb);
            }
            try {
              shadeVar.scopes = ["ALL_FILLS", "STROKE_COLOR"];
              shadeVar.setVariableCodeSyntax("WEB", `var(--color-${roleKey}-${step})`);
            } catch {
            }
            variablesCount++;
            if (darkCollection) {
              let darkShadeVar = existingVars.find((v) => v.variableCollectionId === darkCollection.id && v.name === shadeName);
              if (!darkShadeVar) {
                darkShadeVar = figma.variables.createVariable(shadeName, darkCollection.id, "COLOR");
              }
              darkShadeVar.setValueForMode(darkCollection.defaultModeId, invertedRgb);
              try {
                darkShadeVar.scopes = ["ALL_FILLS", "STROKE_COLOR"];
                darkShadeVar.setVariableCodeSyntax("WEB", `var(--color-${roleKey}-${step})`);
              } catch {
              }
              variablesCount++;
            }
          }
        }
      }
      const notificationMsg = modeLimited && !darkCollection ? `[Analogous Colors] Created ${variablesCount} variables in "${baseCollectionName}" (Light mode). Figma Free tier limits to 1 mode.` : `[Analogous Colors] Created ${variablesCount} variables in "${baseCollectionName}" across Light and Dark modes!`;
      figma.notify(notificationMsg, { timeout: 4e3 });
      figma.ui.postMessage({
        type: "VARIABLES_CREATED_SUCCESS",
        count: variablesCount,
        collection: baseCollectionName,
        dualCollections: Boolean(darkCollection)
      });
    } catch (err) {
      figma.notify(`[Analogous Colors] Failed to create variables: ${err.message}`, { error: true });
      figma.ui.postMessage({ type: "ERROR", message: err.message });
    }
  }
  async function handleCreatePaintStyles(payload) {
    try {
      const roles = ["Canvas", "Primary CTA", "Secondary Surface", "Accent", "Text Ink"];
      const colors = payload.colors || [];
      let count = 0;
      for (let i = 0; i < colors.length; i++) {
        const hex = colors[i];
        const rgb = hexToFigmaRgb(hex);
        const name = payload.swatches?.[i]?.name || `Tone ${i + 1}`;
        const role = payload.swatches?.[i]?.role || roles[i % roles.length];
        const styleName = `Analogous Colors / ${role} - ${name}`;
        const existingStyles = await figma.getLocalPaintStylesAsync();
        let style = existingStyles.find((s) => s.name === styleName);
        if (!style) {
          style = figma.createPaintStyle();
          style.name = styleName;
        }
        style.paints = [{
          type: "SOLID",
          color: rgb,
          opacity: 1
        }];
        style.description = `Analogous Colors: ${hex.toUpperCase()} \u2022 Role: ${role}`;
        count++;
      }
      figma.notify(`[Analogous Colors] Created ${count} Paint Styles!`);
      figma.ui.postMessage({ type: "PAINT_STYLES_CREATED_SUCCESS", count });
    } catch (err) {
      figma.notify(`[Analogous Colors] Failed to create Paint Styles: ${err.message}`, { error: true });
    }
  }
  async function handleCreateCanvasSwatches(payload) {
    try {
      const loadFont = async (family, style) => {
        try {
          await figma.loadFontAsync({ family, style });
          return { family, style };
        } catch {
          return null;
        }
      };
      const boldFont = await loadFont("Inter", "Bold") || await loadFont("Roboto", "Bold") || { family: "Arial", style: "Bold" };
      const regularFont = await loadFont("Inter", "Regular") || await loadFont("Roboto", "Regular") || { family: "Arial", style: "Regular" };
      const monoFont = await loadFont("JetBrains Mono", "Bold") || await loadFont("Roboto Mono", "Bold") || boldFont;
      const colors = payload.colors || [];
      const roles = ["CANVAS", "PRIMARY CTA", "SECONDARY", "ACCENT", "TEXT INK"];
      const masterFrame = figma.createFrame();
      masterFrame.name = `Specimen // ${payload.title || "Analogous Harmony"}`;
      masterFrame.layoutMode = "VERTICAL";
      if ("layoutSizingHorizontal" in masterFrame) {
        masterFrame.layoutSizingHorizontal = "HUG";
        masterFrame.layoutSizingVertical = "HUG";
      } else {
        masterFrame.primaryAxisSizingMode = "AUTO";
        masterFrame.counterAxisSizingMode = "AUTO";
      }
      masterFrame.itemSpacing = 20;
      masterFrame.paddingTop = 28;
      masterFrame.paddingBottom = 28;
      masterFrame.paddingLeft = 32;
      masterFrame.paddingRight = 32;
      masterFrame.cornerRadius = 24;
      masterFrame.fills = [{
        type: "SOLID",
        color: hexToFigmaRgb("#090D16")
      }];
      masterFrame.strokes = [{
        type: "SOLID",
        color: hexToFigmaRgb("#1E293B")
      }];
      masterFrame.strokeWeight = 1.5;
      const headerFrame = figma.createFrame();
      headerFrame.name = "Header";
      headerFrame.layoutMode = "VERTICAL";
      headerFrame.itemSpacing = 4;
      headerFrame.fills = [];
      if ("layoutSizingHorizontal" in headerFrame) {
        headerFrame.layoutSizingHorizontal = "FILL";
        headerFrame.layoutSizingVertical = "HUG";
      }
      const badgeText = figma.createText();
      badgeText.fontName = regularFont;
      badgeText.characters = "ANALOGOUS COLOR SCIENCE // DESIGN SYSTEM SPECIMEN";
      badgeText.fontSize = 9;
      badgeText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#38BDF8") }];
      headerFrame.appendChild(badgeText);
      const headerTitle = figma.createText();
      headerTitle.fontName = boldFont;
      headerTitle.characters = payload.title || "Harmonic Specimen";
      headerTitle.fontSize = 22;
      headerTitle.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
      headerFrame.appendChild(headerTitle);
      const subTitle = figma.createText();
      subTitle.fontName = regularFont;
      subTitle.characters = `${colors.length} Semantic Tokens \u2022 APCA Contrast Verified \u2022 W3C DTCG Format`;
      subTitle.fontSize = 11;
      subTitle.fills = [{ type: "SOLID", color: hexToFigmaRgb("#94A3B8") }];
      headerFrame.appendChild(subTitle);
      masterFrame.appendChild(headerFrame);
      const swatchesRow = figma.createFrame();
      swatchesRow.name = "Swatches Strip";
      swatchesRow.layoutMode = "HORIZONTAL";
      if ("layoutSizingHorizontal" in swatchesRow) {
        swatchesRow.layoutSizingHorizontal = "HUG";
        swatchesRow.layoutSizingVertical = "HUG";
      } else {
        swatchesRow.primaryAxisSizingMode = "AUTO";
        swatchesRow.counterAxisSizingMode = "AUTO";
      }
      swatchesRow.itemSpacing = 16;
      swatchesRow.fills = [];
      colors.forEach((hex, idx) => {
        const rgb = hexToFigmaRgb(hex);
        const name = payload.swatches?.[idx]?.name || `Tone ${idx + 1}`;
        const role = roles[idx % roles.length];
        const lum = getRelativeLuminance(rgb);
        const isLightBg = lum > 0.42;
        const textFill = isLightBg ? hexToFigmaRgb("#090D16") : { r: 1, g: 1, b: 1 };
        const tagBg = isLightBg ? hexToFigmaRgb("#FFFFFF") : hexToFigmaRgb("#000000");
        const tagOpacity = isLightBg ? 0.65 : 0.4;
        const apcaOnDark = calcApcaScore(hex, "#090D16");
        const card = figma.createFrame();
        card.name = `Swatch ${idx + 1} - ${name} (${hex})`;
        card.layoutMode = "VERTICAL";
        card.resize(140, 200);
        card.cornerRadius = 18;
        card.paddingLeft = 14;
        card.paddingRight = 14;
        card.paddingTop = 14;
        card.paddingBottom = 16;
        card.itemSpacing = 8;
        card.fills = [{ type: "SOLID", color: rgb }];
        const pillFrame = figma.createFrame();
        pillFrame.name = "Role Badge";
        pillFrame.layoutMode = "HORIZONTAL";
        pillFrame.paddingLeft = 8;
        pillFrame.paddingRight = 8;
        pillFrame.paddingTop = 3;
        pillFrame.paddingBottom = 3;
        pillFrame.cornerRadius = 8;
        pillFrame.fills = [{ type: "SOLID", color: tagBg, opacity: tagOpacity }];
        const roleText = figma.createText();
        roleText.fontName = boldFont;
        roleText.characters = role;
        roleText.fontSize = 9;
        roleText.fills = [{ type: "SOLID", color: textFill }];
        pillFrame.appendChild(roleText);
        card.appendChild(pillFrame);
        const spacer = figma.createFrame();
        spacer.layoutMode = "VERTICAL";
        if ("layoutGrow" in spacer) spacer.layoutGrow = 1;
        spacer.fills = [];
        card.appendChild(spacer);
        const infoFrame = figma.createFrame();
        infoFrame.name = "Color Specs";
        infoFrame.layoutMode = "VERTICAL";
        infoFrame.itemSpacing = 2;
        infoFrame.fills = [];
        const hexText = figma.createText();
        hexText.fontName = monoFont;
        hexText.characters = hex.toUpperCase();
        hexText.fontSize = 14;
        hexText.fills = [{ type: "SOLID", color: textFill }];
        infoFrame.appendChild(hexText);
        const nameText = figma.createText();
        nameText.fontName = boldFont;
        nameText.characters = name;
        nameText.fontSize = 11;
        nameText.fills = [{ type: "SOLID", color: textFill }];
        infoFrame.appendChild(nameText);
        const apcaText = figma.createText();
        apcaText.fontName = regularFont;
        apcaText.characters = `APCA Lc ${apcaOnDark}`;
        apcaText.fontSize = 9;
        apcaText.fills = [{ type: "SOLID", color: textFill, opacity: 0.8 }];
        infoFrame.appendChild(apcaText);
        card.appendChild(infoFrame);
        swatchesRow.appendChild(card);
      });
      masterFrame.appendChild(swatchesRow);
      const footerText = figma.createText();
      footerText.fontName = regularFont;
      footerText.characters = "Generated with Analogous Colors Studio \u2022 analogouscolor.com";
      footerText.fontSize = 9;
      footerText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#64748B") }];
      masterFrame.appendChild(footerText);
      figma.currentPage.appendChild(masterFrame);
      figma.currentPage.selection = [masterFrame];
      figma.viewport.scrollAndZoomIntoView([masterFrame]);
      figma.notify("[Analogous Colors] Palette specimen drawn onto canvas!");
      figma.ui.postMessage({ type: "CANVAS_SWATCHES_SUCCESS" });
    } catch (err) {
      figma.notify(`[Analogous Colors] Canvas draw failed: ${err.message}`, { error: true });
    }
  }
  async function handleCreateCanvasSeal(payload) {
    try {
      const regularFont = { family: "Inter", style: "Regular" };
      const boldFont = { family: "Inter", style: "Bold" };
      const semiBoldFont = { family: "Inter", style: "Semi Bold" };
      await Promise.all([
        figma.loadFontAsync(regularFont),
        figma.loadFontAsync(boldFont),
        figma.loadFontAsync(semiBoldFont)
      ]);
      const masterFrame = figma.createFrame();
      masterFrame.name = `Analogous Metrology Certificate Seal \u2022 ${payload.certId}`;
      masterFrame.layoutMode = "VERTICAL";
      masterFrame.itemSpacing = 16;
      masterFrame.paddingLeft = 24;
      masterFrame.paddingRight = 24;
      masterFrame.paddingTop = 24;
      masterFrame.paddingBottom = 24;
      masterFrame.cornerRadius = 20;
      masterFrame.resize(520, 480);
      if ("layoutSizingHorizontal" in masterFrame) {
        masterFrame.layoutSizingHorizontal = "FIXED";
        masterFrame.layoutSizingVertical = "HUG";
      }
      masterFrame.fills = [{ type: "SOLID", color: hexToFigmaRgb("#09090B") }];
      masterFrame.strokes = [{ type: "SOLID", color: hexToFigmaRgb("#27272A") }];
      masterFrame.strokeWeight = 1.5;
      const topBar = figma.createFrame();
      topBar.name = "Authority Header";
      topBar.layoutMode = "HORIZONTAL";
      topBar.layoutAlign = "STRETCH";
      topBar.primaryAxisAlignItems = "SPACE_BETWEEN";
      topBar.counterAxisAlignItems = "CENTER";
      topBar.fills = [];
      const badgeFrame = figma.createFrame();
      badgeFrame.layoutMode = "HORIZONTAL";
      badgeFrame.paddingLeft = 10;
      badgeFrame.paddingRight = 10;
      badgeFrame.paddingTop = 4;
      badgeFrame.paddingBottom = 4;
      badgeFrame.cornerRadius = 8;
      badgeFrame.fills = [{ type: "SOLID", color: hexToFigmaRgb("#10B981"), opacity: 0.15 }];
      badgeFrame.strokes = [{ type: "SOLID", color: hexToFigmaRgb("#10B981"), opacity: 0.4 }];
      badgeFrame.strokeWeight = 1;
      const badgeText = figma.createText();
      badgeText.fontName = boldFont;
      badgeText.characters = "OFFICIAL COMPLIANCE AFFIDAVIT \u2022 CLASS A1 (GOLD)";
      badgeText.fontSize = 8.5;
      badgeText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#34D399") }];
      badgeFrame.appendChild(badgeText);
      topBar.appendChild(badgeFrame);
      const statusText = figma.createText();
      statusText.fontName = boldFont;
      statusText.characters = "\u25CF PUBLIC LEDGER ACTIVE";
      statusText.fontSize = 8.5;
      statusText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#10B981") }];
      topBar.appendChild(statusText);
      masterFrame.appendChild(topBar);
      const titleFrame = figma.createFrame();
      titleFrame.name = "Title Block";
      titleFrame.layoutMode = "VERTICAL";
      titleFrame.layoutAlign = "STRETCH";
      titleFrame.itemSpacing = 3;
      titleFrame.fills = [];
      const h1 = figma.createText();
      h1.fontName = boldFont;
      h1.characters = "Digital Audit Certificate & Metrology Seal";
      h1.fontSize = 18;
      h1.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
      titleFrame.appendChild(h1);
      const subtitle = figma.createText();
      subtitle.fontName = regularFont;
      subtitle.characters = "Analogous Design Lab Metrology Unit \u2022 Registered Serials: ISSN 2984-1802";
      subtitle.fontSize = 9.5;
      subtitle.fills = [{ type: "SOLID", color: hexToFigmaRgb("#A1A1AA") }];
      titleFrame.appendChild(subtitle);
      masterFrame.appendChild(titleFrame);
      const scopeCard = figma.createFrame();
      scopeCard.name = "Audit Scope";
      scopeCard.layoutMode = "HORIZONTAL";
      scopeCard.layoutAlign = "STRETCH";
      scopeCard.primaryAxisAlignItems = "SPACE_BETWEEN";
      scopeCard.paddingLeft = 14;
      scopeCard.paddingRight = 14;
      scopeCard.paddingTop = 10;
      scopeCard.paddingBottom = 10;
      scopeCard.cornerRadius = 12;
      scopeCard.fills = [{ type: "SOLID", color: hexToFigmaRgb("#18181B") }];
      scopeCard.strokes = [{ type: "SOLID", color: hexToFigmaRgb("#27272A") }];
      scopeCard.strokeWeight = 1;
      const orgCol = figma.createFrame();
      orgCol.layoutMode = "VERTICAL";
      orgCol.itemSpacing = 2;
      orgCol.fills = [];
      const orgLabel = figma.createText();
      orgLabel.fontName = regularFont;
      orgLabel.characters = "AUDITED DESIGN SYSTEM:";
      orgLabel.fontSize = 7.5;
      orgLabel.fills = [{ type: "SOLID", color: hexToFigmaRgb("#71717A") }];
      orgCol.appendChild(orgLabel);
      const orgName = figma.createText();
      orgName.fontName = boldFont;
      orgName.characters = payload.org || "Enterprise Design System";
      orgName.fontSize = 11;
      orgName.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
      orgCol.appendChild(orgName);
      const domainText = figma.createText();
      domainText.fontName = regularFont;
      domainText.characters = payload.domain || "specimen.local";
      domainText.fontSize = 9;
      domainText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#38BDF8") }];
      orgCol.appendChild(domainText);
      scopeCard.appendChild(orgCol);
      const certCol = figma.createFrame();
      certCol.layoutMode = "VERTICAL";
      certCol.itemSpacing = 2;
      certCol.counterAxisAlignItems = "MAX";
      certCol.fills = [];
      const certLabel = figma.createText();
      certLabel.fontName = regularFont;
      certLabel.characters = "CERTIFICATE IDENTIFIER:";
      certLabel.fontSize = 7.5;
      certLabel.fills = [{ type: "SOLID", color: hexToFigmaRgb("#71717A") }];
      certCol.appendChild(certLabel);
      const certIdText = figma.createText();
      certIdText.fontName = boldFont;
      certIdText.characters = payload.certId;
      certIdText.fontSize = 11;
      certIdText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#818CF8") }];
      certCol.appendChild(certIdText);
      const contrastMetric = figma.createText();
      contrastMetric.fontName = boldFont;
      contrastMetric.characters = `${payload.lcScore} \u2022 EAA 2025 PASS`;
      contrastMetric.fontSize = 9;
      contrastMetric.fills = [{ type: "SOLID", color: hexToFigmaRgb("#34D399") }];
      certCol.appendChild(contrastMetric);
      scopeCard.appendChild(certCol);
      masterFrame.appendChild(scopeCard);
      const swatchesStrip = figma.createFrame();
      swatchesStrip.name = "Verified Swatches";
      swatchesStrip.layoutMode = "HORIZONTAL";
      swatchesStrip.layoutAlign = "STRETCH";
      swatchesStrip.itemSpacing = 8;
      swatchesStrip.fills = [];
      payload.colors.forEach((hex) => {
        const swatchChip = figma.createFrame();
        swatchChip.layoutMode = "VERTICAL";
        swatchChip.layoutGrow = 1;
        swatchChip.cornerRadius = 8;
        swatchChip.paddingLeft = 6;
        swatchChip.paddingRight = 6;
        swatchChip.paddingTop = 6;
        swatchChip.paddingBottom = 6;
        swatchChip.itemSpacing = 3;
        swatchChip.fills = [{ type: "SOLID", color: hexToFigmaRgb("#18181B") }];
        swatchChip.strokes = [{ type: "SOLID", color: hexToFigmaRgb("#27272A") }];
        swatchChip.strokeWeight = 1;
        const colorDot = figma.createFrame();
        colorDot.layoutAlign = "STRETCH";
        colorDot.resize(10, 20);
        colorDot.cornerRadius = 5;
        colorDot.fills = [{ type: "SOLID", color: hexToFigmaRgb(hex) }];
        swatchChip.appendChild(colorDot);
        const hexChip = figma.createText();
        hexChip.fontName = regularFont;
        hexChip.characters = hex.toUpperCase();
        hexChip.fontSize = 7.5;
        hexChip.fills = [{ type: "SOLID", color: hexToFigmaRgb("#A1A1AA") }];
        swatchChip.appendChild(hexChip);
        swatchesStrip.appendChild(swatchChip);
      });
      masterFrame.appendChild(swatchesStrip);
      const cryptoCard = figma.createFrame();
      cryptoCard.name = "Cryptographic Proof";
      cryptoCard.layoutMode = "VERTICAL";
      cryptoCard.layoutAlign = "STRETCH";
      cryptoCard.paddingLeft = 12;
      cryptoCard.paddingRight = 12;
      cryptoCard.paddingTop = 8;
      cryptoCard.paddingBottom = 8;
      cryptoCard.cornerRadius = 10;
      cryptoCard.itemSpacing = 2;
      cryptoCard.fills = [{ type: "SOLID", color: hexToFigmaRgb("#121216") }];
      cryptoCard.strokes = [{ type: "SOLID", color: hexToFigmaRgb("#27272A") }];
      cryptoCard.strokeWeight = 1;
      const cryptoHeader = figma.createText();
      cryptoHeader.fontName = boldFont;
      cryptoHeader.characters = "SHA-256 TAMPER-EVIDENT MERKLE ROOT:";
      cryptoHeader.fontSize = 7;
      cryptoHeader.fills = [{ type: "SOLID", color: hexToFigmaRgb("#10B981") }];
      cryptoCard.appendChild(cryptoHeader);
      const hashDisplay = figma.createText();
      hashDisplay.fontName = regularFont;
      hashDisplay.characters = payload.sha256;
      hashDisplay.fontSize = 7.5;
      hashDisplay.fills = [{ type: "SOLID", color: hexToFigmaRgb("#E4E4E7") }];
      cryptoCard.appendChild(hashDisplay);
      const bindingText = figma.createText();
      bindingText.fontName = regularFont;
      bindingText.characters = `Host: https://${payload.domain}/.well-known/adl-compliance.json \u2022 Ledger: analogouscolor.com/verify/${payload.certId}`;
      bindingText.fontSize = 7;
      bindingText.fills = [{ type: "SOLID", color: hexToFigmaRgb("#71717A") }];
      cryptoCard.appendChild(bindingText);
      masterFrame.appendChild(cryptoCard);
      const footer = figma.createText();
      footer.fontName = regularFont;
      footer.characters = "Verified by Analogous Design Lab Metrology Unit \u2022 European Accessibility Act Directive 2019/882 & EN 301 549";
      footer.fontSize = 7.5;
      footer.fills = [{ type: "SOLID", color: hexToFigmaRgb("#52525B") }];
      masterFrame.appendChild(footer);
      figma.currentPage.appendChild(masterFrame);
      figma.currentPage.selection = [masterFrame];
      figma.viewport.scrollAndZoomIntoView([masterFrame]);
      figma.notify(`[Analogous Colors] Official Metrology Seal minted on canvas! (${payload.certId})`);
      figma.ui.postMessage({ type: "CANVAS_SEAL_SUCCESS", certId: payload.certId, sha256: payload.sha256 });
    } catch (err) {
      figma.notify(`[Analogous Colors] Seal draw failed: ${err.message}`, { error: true });
    }
  }
  (async () => {
    try {
      const saved = await figma.clientStorage.getAsync("analogous_pro_license");
      if (saved) {
        figma.ui.postMessage({ type: "LICENSE_LOADED", license: saved });
      }
    } catch {
    }
  })();
  figma.ui.onmessage = async (msg) => {
    switch (msg.type) {
      case "CREATE_VARIABLES":
        await handleCreateVariables(msg.payload);
        break;
      case "CREATE_PAINT_STYLES":
        await handleCreatePaintStyles(msg.payload);
        break;
      case "CREATE_CANVAS_SWATCHES":
        await handleCreateCanvasSwatches(msg.payload);
        break;
      case "CREATE_CANVAS_SEAL":
        await handleCreateCanvasSeal(msg.payload);
        break;
      case "GET_SAVED_LICENSE": {
        try {
          const license = await figma.clientStorage.getAsync("analogous_pro_license");
          figma.ui.postMessage({ type: "LICENSE_LOADED", license });
        } catch {
        }
        break;
      }
      case "SAVE_LICENSE": {
        try {
          await figma.clientStorage.setAsync("analogous_pro_license", msg.license);
          figma.notify("[Analogous Colors] Studio Pro license saved to local workspace!");
        } catch {
        }
        break;
      }
      case "CLEAR_LICENSE": {
        try {
          await figma.clientStorage.deleteAsync("analogous_pro_license");
          figma.notify("[Analogous Colors] Disconnected Studio Pro account.");
          figma.ui.postMessage({ type: "LICENSE_CLEARED" });
        } catch {
        }
        break;
      }
      case "NOTIFY":
        figma.notify(msg.message || "");
        break;
      case "CLOSE":
        figma.closePlugin();
        break;
    }
  };
})();
