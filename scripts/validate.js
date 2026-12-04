const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const readJson = (relativePath) => JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const checkAsset = (ownerFile, relativePath) => {
  const absolute = path.resolve(path.dirname(path.join(root, ownerFile)), relativePath);
  assert(absolute.startsWith(root + path.sep), "Asset path escapes repository: " + relativePath);
  assert(fs.existsSync(absolute), "Missing icon asset: " + relativePath + " (referenced by " + ownerFile + ")");
};

function luminance(hex) {
  const value = hex.replace("#", "");
  assert(/^[0-9a-f]{6}$/i.test(value), "Expected opaque six-digit color for contrast check: " + hex);
  const channels = [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255);
  const linear = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
function contrastRatio(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}
function assertReadable(theme, pairs, label) {
  for (const [foregroundKey, backgroundKey] of pairs) {
    const foreground = theme.colors[foregroundKey];
    const background = theme.colors[backgroundKey];
    assert(foreground && background, label + " contrast pair is missing: " + foregroundKey + " / " + backgroundKey);
    const ratio = contrastRatio(foreground, background);
    assert(ratio >= 4.5, label + " text contrast is below 4.5:1 for " + foregroundKey + " on " + backgroundKey + " (" + ratio.toFixed(2) + ":1)");
  }
}

const manifest = readJson("package.json");
assert(manifest.version === "0.3.0", "This maintenance build must remain version 0.3.0.");
assert(manifest.icon === "assets/iriqode-icon.png", "Extension icon manifest path is missing.");
const extensionIcon = fs.readFileSync(path.join(root, manifest.icon));
assert(extensionIcon.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", "Extension icon is not a valid PNG.");
assert(extensionIcon.readUInt32BE(16) >= 128 && extensionIcon.readUInt32BE(20) >= 128, "Extension icon must be at least 128x128 pixels.");

const darkTheme = readJson("themes/iriqode-color-theme.json");
const lightTheme = readJson("themes/iriqode-light-color-theme.json");
const fullFileTheme = readJson("themes/iriqode-file-icons.json");
const darkMonoTheme = readJson("themes/iriqode-file-icons-monochrome.json");
const lightMonoTheme = readJson("themes/iriqode-file-icons-light.json");
const productTheme = readJson("themes/iriqode-product-icons.json");

assert(manifest.name === "iriqode", "Unexpected extension package name.");
assert(manifest.contributes?.themes?.some(item => item.label === "IRIQODE Dark" && item.path === "./themes/iriqode-color-theme.json" && item.uiTheme === "vs-dark"), "Dark theme contribution is missing.");
assert(manifest.contributes?.themes?.some(item => item.label === "IRIQODE Light" && item.path === "./themes/iriqode-light-color-theme.json" && item.uiTheme === "vs"), "Light theme contribution is missing.");
assert(manifest.contributes.themes.length === 2, "Expected exactly two color themes.");
assert(manifest.contributes?.iconThemes?.some(item => item.id === "iriqode-file-icons" && item.path === "./themes/iriqode-file-icons.json"), "Full-color file icon contribution is missing.");
assert(manifest.contributes?.iconThemes?.some(item => item.id === "iriqode-file-icons-monochrome" && item.path === "./themes/iriqode-file-icons-monochrome.json"), "Dark monochrome file icon contribution is missing.");
assert(manifest.contributes?.iconThemes?.some(item => item.id === "iriqode-file-icons-light" && item.path === "./themes/iriqode-file-icons-light.json"), "Light monochrome file icon contribution is missing.");
assert(manifest.contributes.iconThemes.length === 3, "Expected exactly three file/folder icon themes.");
assert(manifest.contributes?.productIconThemes?.some(item => item.id === "iriqode-product-icons"), "Product icon contribution is missing.");

assert(darkTheme.type === "dark", "IRIQODE Dark must be a dark theme.");
assert(darkTheme.colors?.["editor.background"] === "#121111", "Dark editor background must remain #121111.");
assert(darkTheme.colors?.["sideBar.background"] === "#181818", "Dark sidebar must use #181818.");
assert(darkTheme.colors?.["activityBar.background"] === "#131211", "Dark activity rail must use #131211.");
assert(darkTheme.colors?.["panel.background"] === "#141414", "Dark panel must use #141414.");
assert(darkTheme.colors?.["sideBar.border"] === "#FCFCFC3D", "Dark separators must have visible white-alpha contrast.");
assert(darkTheme.colors?.["editor.selectionForeground"] === "#FCFCFC", "Dark editor selection text must be white.");
assert(darkTheme.colors?.["editorSuggestWidget.selectedForeground"] === "#FCFCFC", "Dark completion selection text must be white.");
assert(darkTheme.colors?.["list.activeSelectionBackground"] !== darkTheme.colors?.["sideBar.background"], "Dark active selection must be visible against the sidebar.");
assert(darkTheme.colors?.["list.focusBackground"] !== darkTheme.colors?.["sideBar.background"], "Dark focused rows must be visible against the sidebar.");
assert(darkTheme.colors?.["button.hoverBackground"] !== darkTheme.colors?.["button.background"], "Dark button hover state must be visible.");
assert(darkTheme.colors?.["statusBarItem.hoverBackground"] !== darkTheme.colors?.["statusBar.background"], "Dark status-bar hover state must be visible.");
assert(darkTheme.colors?.["tab.hoverBackground"] !== darkTheme.colors?.["tab.activeBackground"], "Dark tab hover state must be visible.");
assert(lightTheme.type === "light", "IRIQODE Light must be a light theme.");
assert(lightTheme.colors?.["editor.background"] === "#E9E8E2", "Light editor must use the softer off-white canvas.");
assert(lightTheme.colors?.["sideBar.background"] === "#E1E0DA", "Light sidebar must use a layered neutral surface.");
assert(lightTheme.colors?.["terminal.foreground"] === "#292925", "Light terminal foreground must be dark.");
assert(lightTheme.colors?.["list.activeSelectionForeground"] === "#292925", "Light list selection text must be dark.");
assert(lightTheme.colors?.["sideBarSectionHeader.foreground"] === "#3D3C37", "Light section-header text must be dark.");
assert(lightTheme.colors?.["sideBarTitle.foreground"] === "#292925", "Light sidebar title must be dark.");
assert(lightTheme.colors?.["editorSuggestWidget.selectedForeground"] === "#292925", "Light completion selection text must be dark.");
assert(lightTheme.colors?.["menu.selectionForeground"] === "#292925", "Light menu selection text must be dark.");
assert(lightTheme.colors?.["sideBar.border"] === "#B7B6AE", "Light separators must use readable neutral gray.");

assertReadable(darkTheme, [
  ["editor.foreground", "editor.background"],
  ["terminal.foreground", "terminal.background"],
  ["sideBar.foreground", "sideBar.background"],
  ["sideBarSectionHeader.foreground", "sideBarSectionHeader.background"],
  ["sideBarTitle.foreground", "sideBar.background"],
  ["list.activeSelectionForeground", "list.activeSelectionBackground"],
  ["list.inactiveSelectionForeground", "list.inactiveSelectionBackground"],
  ["list.focusForeground", "list.focusBackground"],
  ["editor.selectionForeground", "editor.selectionBackground"],
  ["quickInputList.focusForeground", "quickInputList.focusBackground"],
  ["menu.foreground", "menu.background"],
  ["menu.selectionForeground", "menu.selectionBackground"],
  ["editorSuggestWidget.foreground", "editorSuggestWidget.background"],
  ["editorSuggestWidget.selectedForeground", "editorSuggestWidget.selectedBackground"],
  ["editorHoverWidget.foreground", "editorHoverWidget.background"],
  ["notifications.foreground", "notifications.background"],
  ["notificationCenterHeader.foreground", "notificationCenterHeader.background"],
  ["quickInput.foreground", "quickInput.background"],
  ["input.foreground", "input.background"],
  ["dropdown.foreground", "dropdown.background"],
  ["statusBar.foreground", "statusBar.background"],
  ["titleBar.activeForeground", "titleBar.activeBackground"]
], "IRIQODE Dark");
assertReadable(lightTheme, [
  ["editor.foreground", "editor.background"],
  ["list.focusForeground", "list.focusBackground"],
  ["editor.selectionForeground", "editor.selectionBackground"],
  ["quickInputList.focusForeground", "quickInputList.focusBackground"],
  ["terminal.foreground", "terminal.background"],
  ["sideBar.foreground", "sideBar.background"],
  ["sideBarSectionHeader.foreground", "sideBarSectionHeader.background"],
  ["sideBarTitle.foreground", "sideBar.background"],
  ["list.activeSelectionForeground", "list.activeSelectionBackground"],
  ["list.inactiveSelectionForeground", "list.inactiveSelectionBackground"],
  ["list.highlightForeground", "sideBar.background"],
  ["menu.foreground", "menu.background"],
  ["menu.selectionForeground", "menu.selectionBackground"],
  ["editorSuggestWidget.foreground", "editorSuggestWidget.background"],
  ["editorSuggestWidget.selectedForeground", "editorSuggestWidget.selectedBackground"],
  ["editorHoverWidget.foreground", "editorHoverWidget.background"],
  ["notifications.foreground", "notifications.background"],
  ["notificationCenterHeader.foreground", "notificationCenterHeader.background"],
  ["quickInput.foreground", "quickInput.background"],
  ["input.foreground", "input.background"],
  ["dropdown.foreground", "dropdown.background"],
  ["statusBar.foreground", "statusBar.background"],
  ["titleBar.activeForeground", "titleBar.activeBackground"]
], "IRIQODE Light");

assert(JSON.stringify(darkTheme.tokenColors) === JSON.stringify(lightTheme.tokenColors), "TextMate syntax mappings changed between themes.");
assert(JSON.stringify(darkTheme.semanticTokenColors) === JSON.stringify(lightTheme.semanticTokenColors), "Semantic syntax mappings changed between themes.");

const folderShellColor = (theme, themePath, definitionKey) => {
  const definition = theme.iconDefinitions?.[definitionKey];
  assert(definition?.iconPath, "Missing folder icon path for " + definitionKey + " in " + theme.name);
  const absolute = path.resolve(path.dirname(path.join(root, themePath)), definition.iconPath);
  assert(absolute.startsWith(root + path.sep) && fs.existsSync(absolute), "Missing folder SVG for " + definitionKey + " in " + theme.name);
  const svg = fs.readFileSync(absolute, "utf8");
  const paths = [...svg.matchAll(/<path\b[^>]*>/gi)];
  const isIriqodeOpen = /folder_iriqode_open\.accent\.white\.svg$/i.test(path.basename(absolute));
  const shellPath = paths[isIriqodeOpen ? 1 : 0];
  const fill = shellPath?.[0].match(/\bfill=["'](#[0-9a-f]{6})["']/i);
  assert(fill, "Folder SVG has no explicit shell fill: " + definitionKey + " in " + theme.name);
  return fill[1].toUpperCase();
};

const iconThemes = [
  { theme: fullFileTheme, path: "themes/iriqode-file-icons.json" },
  { theme: darkMonoTheme, path: "themes/iriqode-file-icons-monochrome.json" },
  { theme: lightMonoTheme, path: "themes/iriqode-file-icons-light.json" }
];
for (const item of iconThemes) {
  const theme = item.theme;
  assert(Object.keys(theme.iconDefinitions || {}).length >= 300, "File/folder icon definitions look incomplete: " + theme.name);
  for (const definition of Object.values(theme.iconDefinitions || {})) {
    if (definition.iconPath) checkAsset(item.path, definition.iconPath);
  }
  for (const [folderName, definitionKey] of Object.entries(theme.folderNames || {})) {
    assert(theme.iconDefinitions[definitionKey], "Unknown folder icon definition for " + folderName + ": " + definitionKey);
    const mappedOpenKey = theme.folderNamesExpanded?.[folderName];
    const conventionalOpenKey = definitionKey + "_open";
    if (mappedOpenKey) {
      assert(theme.iconDefinitions[mappedOpenKey], "Unknown expanded-folder icon definition for " + folderName + ": " + mappedOpenKey);
    } else if (theme.iconDefinitions[conventionalOpenKey]) {
      throw new Error("Expanded-folder mapping missing for " + folderName + ": " + conventionalOpenKey);
    }
  }
  for (const [folderName, definitionKey] of Object.entries(theme.folderNamesExpanded || {})) {
    assert(theme.iconDefinitions[definitionKey], "Unknown expanded-folder icon definition for " + folderName + ": " + definitionKey);
  }
  for (const [folderName, closedDefinition] of Object.entries(theme.folderNames || {})) {
    const openDefinition = theme.folderNamesExpanded?.[folderName] || theme.folderExpanded;
    assert(openDefinition && theme.iconDefinitions[openDefinition], "Expanded-folder fallback is missing for " + folderName + " in " + theme.name);
    const closedShell = folderShellColor(theme, item.path, closedDefinition);
    const openShell = folderShellColor(theme, item.path, openDefinition);
    assert(closedShell === openShell, "Closed/open folder shell colors differ for " + folderName + " in " + theme.name + ": " + closedShell + " vs " + openShell);
  }
  for (const [closedKey, openKey, label] of [
    ["folder", "folderExpanded", "default"],
    ["rootFolder", "rootFolderExpanded", "root"]
  ]) {
    assert(folderShellColor(theme, item.path, theme[closedKey]) === folderShellColor(theme, item.path, theme[openKey]), label + " folder closed/open shell colors differ in " + theme.name);
  }
}
const mappingCount = Object.keys(fullFileTheme.iconDefinitions || {}).length;
assert(mappingCount === Object.keys(darkMonoTheme.iconDefinitions || {}).length, "Dark monochrome mappings differ from full-color mappings.");
assert(mappingCount === Object.keys(lightMonoTheme.iconDefinitions || {}).length, "Light monochrome mappings differ from full-color mappings.");

assert(productTheme.fonts?.length > 0, "Product icon font declaration is missing.");
for (const font of productTheme.fonts) {
  for (const source of font.src || []) checkAsset("themes/iriqode-product-icons.json", source.path);
}
assert(Object.keys(productTheme.iconDefinitions || {}).length >= 150, "Product icon definitions look incomplete.");

const collectSvgFiles = (directory) => {
  const output = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...collectSvgFiles(target));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".svg")) output.push(target);
  }
  return output;
};
const fullColorFiles = collectSvgFiles(path.join(root, "icons", "files"));
assert(fullColorFiles.length >= 200, "Full-color file icon set is incomplete.");
let p3Leftovers = 0;
for (const svgPath of fullColorFiles) {
  const svg = fs.readFileSync(svgPath, "utf8");
  if (/color\s*\(\s*display-p3/i.test(svg)) p3Leftovers++;
}
assert(p3Leftovers === 0, "Display-P3 paint values remain in " + p3Leftovers + " full-color file icons.");

const fullFolderSvgs = collectSvgFiles(path.join(root, "icons", "build", "main", "folders"));
assert(fullFolderSvgs.length > 0, "Full-color folder artwork is missing.");
const folderBodyColors = new Set();
let openFolderCount = 0;
for (const svgPath of fullFolderSvgs) {
  const svg = fs.readFileSync(svgPath, "utf8");
  const paths = [...svg.matchAll(/<path\b[^>]*>/gi)];
  assert(paths.length > 0, "Folder artwork has no body path: " + path.relative(root, svgPath));
  const isIriqodeOpen = /folder_iriqode_open\.accent\.white\.svg$/i.test(svgPath);
  const shellPath = paths[isIriqodeOpen ? 1 : 0];
  const fill = shellPath?.[0].match(/\bfill=["'](#[0-9a-f]{6})["']/i);
  assert(fill, "Folder body has no explicit color: " + path.relative(root, svgPath));
  folderBodyColors.add(fill[1].toUpperCase());
  if (/open\.accent\.white\.svg$/i.test(svgPath)) {
    openFolderCount++;
    const hasWhiteInset = /\b(?:fill|stroke)=["'](?:#fff(?:fff)?|white)["']/i.test(svg);
    assert(hasWhiteInset, "Open-folder inset glyph must remain white on its colored shell: " + path.relative(root, svgPath));
    assert(contrastRatio("#FFFFFF", fill[1]) >= 4.5, "Open-folder white glyph lacks contrast against its shell: " + path.relative(root, svgPath));
  }
}
assert(folderBodyColors.size >= 9, "Purpose-colored folder bodies are incomplete; found " + folderBodyColors.size + ".");
assert(openFolderCount >= 80, "Expected both filled and outlined open-folder assets.");

const monochromeSets = [
  { directory: path.join(root, "icons", "monochrome-dark", "files"), color: "#FCFCFC", label: "dark file" },
  { directory: path.join(root, "icons", "build", "monochrome-dark", "folders"), color: "#FCFCFC", label: "dark folder" },
  { directory: path.join(root, "icons", "monochrome-light", "files"), color: "#181818", label: "light file" },
  { directory: path.join(root, "icons", "build", "monochrome-light", "folders"), color: "#181818", label: "light folder" }
];
let monochromeSvgCount = 0;
for (const set of monochromeSets) {
  const svgs = collectSvgFiles(set.directory);
  monochromeSvgCount += svgs.length;
  assert(svgs.length > 0, "Monochrome SVG collection is empty: " + set.label);
  for (const svgPath of svgs) {
    const svg = fs.readFileSync(svgPath, "utf8");
    assert(!/color\s*\(\s*display-p3|\b(?:rgba?|hsla?)\(/i.test(svg), "Non-sRGB color syntax in monochrome SVG: " + path.relative(root, svgPath));
    const paints = [
      ...[...svg.matchAll(/\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*(["'])(.*?)\1/gi)].map(match => match[2]),
      ...[...svg.matchAll(/\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*:\s*([^;}"']+)/gi)].map(match => match[1].trim())
    ];
    for (const paint of paints) {
      if (/^(none|url\(|currentColor|context-fill|context-stroke)/i.test(paint)) continue;
      assert(paint.toUpperCase() === set.color, "Wrong paint color in " + set.label + ": " + paint + " (" + path.relative(root, svgPath) + ")");
    }
  }
}
assert(monochromeSvgCount >= 400, "Dark and light monochrome artwork is incomplete.");

console.log("IRIQODE 0.3.0 validation passed: readable UI pairs in both themes, unchanged syntax maps, " +
  folderBodyColors.size + " universal full-color folder shell colors, completed open-folder mappings, " +
  openFolderCount + " light-safe open-folder SVGs, " + p3Leftovers + " Display-P3 leftovers, " +
  monochromeSvgCount + " monochrome SVGs, " + mappingCount + " file/folder definitions and " +
  Object.keys(productTheme.iconDefinitions || {}).length + " product icon mappings.");
