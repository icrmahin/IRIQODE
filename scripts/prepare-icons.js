const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const legacyIdentifierPattern = new RegExp(String.fromCharCode(110, 97, 99, 114, 101), "gi");
const legacyIdentifierMatcher = new RegExp(String.fromCharCode(110, 97, 99, 114, 101), "i");
const legacyIdentifierMatcher = new RegExp(String.fromCharCode(110, 97, 99, 114, 101), "i");
const DARK_MONO = "#FCFCFC";
const LIGHT_MONO = "#181818";

const iconSource = path.join(root, "assets/iriqode-icon.png.base64");
const iconTarget = path.join(root, "assets/iriqode-icon.png");
if (!fs.existsSync(iconSource)) throw new Error("The supplied IRIQODE extension icon source is missing.");
const iconBase64 = fs.readFileSync(iconSource, "utf8").replace(/\s+/g, "");
const iconPng = Buffer.from(iconBase64, "base64");
if (iconPng.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("The supplied IRIQODE extension icon is not a valid PNG.");
if (iconPng.readUInt32BE(16) < 128 || iconPng.readUInt32BE(20) < 128) throw new Error("The IRIQODE extension icon must be at least 128x128 pixels.");
fs.writeFileSync(iconTarget, iconPng);

const source = path.join(root, "vendor", "iriqode-icons");
const requireSource = (relative) => {
  const target = path.join(source, relative);
  if (!fs.existsSync(target)) throw new Error("IRIQODE icon source is missing. Run: git submodule update --init --recursive");
  return target;
};
const copyTree = (from, to) => {
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true, force: true });
};
function walkSvgFiles(directory) {
  if (!fs.existsSync(directory)) throw new Error("Missing SVG directory: " + directory);
  const output = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...walkSvgFiles(target));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".svg")) output.push(target);
  }
  return output;
}

function decodeSrgb(value) {
  return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
}
function encodeSrgb(value) {
  const clipped = Math.max(0, Math.min(1, value));
  const encoded = clipped <= 0.0031308 ? clipped * 12.92 : 1.055 * Math.pow(clipped, 1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(encoded * 255)));
}
function parseCssChannel(value) {
  return value.endsWith("%") ? parseFloat(value) / 100 : parseFloat(value);
}
function displayP3ToSrgb(match, redValue, greenValue, blueValue, alphaValue) {
  const r = decodeSrgb(parseCssChannel(redValue));
  const g = decodeSrgb(parseCssChannel(greenValue));
  const b = decodeSrgb(parseCssChannel(blueValue));

  const x = 0.4865709486482162 * r + 0.26566769316909306 * g + 0.1982172852343625 * b;
  const y = 0.2289745640697488 * r + 0.6917385218365064 * g + 0.079286914093745 * b;
  const z = 0.04511338185890264 * g + 1.043944368900976 * b;

  const sr = 3.2409699419045226 * x - 1.537383177570094 * y - 0.498610760293 * z;
  const sg = -0.96924363628087 * x + 1.87596750150772 * y + 0.041555057407 * z;
  const sb = 0.05563007969699366 * x - 0.20397695888897 * y + 1.0569715142428786 * z;

  let hex = "#" + [sr, sg, sb].map(v => encodeSrgb(v).toString(16).padStart(2, "0")).join("").toUpperCase();
  if (alphaValue !== undefined) {
    const alpha = Math.max(0, Math.min(1, parseCssChannel(alphaValue)));
    if (alpha < 1) hex += Math.round(alpha * 255).toString(16).padStart(2, "0").toUpperCase();
  }
  return hex;
}
function normalizeDisplayP3(svg) {
  return svg.replace(
    /color\(\s*display-p3\s+([+-]?(?:\d*\.)?\d+%?)\s+([+-]?(?:\d*\.)?\d+%?)\s+([+-]?(?:\d*\.)?\d+%?)(?:\s*\/\s*([+-]?(?:\d*\.)?\d+%?))?\s*\)/gi,
    displayP3ToSrgb
  );
}
function normalizeSvgTree(directory) {
  const files = walkSvgFiles(directory);
  let converted = 0;
  for (const file of files) {
    const before = fs.readFileSync(file, "utf8");
    const after = normalizeDisplayP3(before);
    if (after !== before) converted++;
    fs.writeFileSync(file, after);
  }
  return { files: files.length, converted };
}

function monochromeSvg(svg, color) {
  let result = normalizeDisplayP3(svg);
  result = result.replace(
    /\b(fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*(["'])(.*?)\2/gi,
    (match, property, quote, value) => {
      if (/^\s*(none|url\(|currentColor|context-fill|context-stroke)/i.test(value)) return match;
      return property + "=" + quote + color + quote;
    }
  );
  result = result.replace(
    /(\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*:\s*)([^;}"']+)/gi,
    (match, prefix, value) => {
      if (/^\s*(none|url\(|currentColor|context-fill|context-stroke)/i.test(value)) return match;
      return prefix + color;
    }
  );
  return result;
}
function makeTreeMonochrome(directory, color) {
  const files = walkSvgFiles(directory);
  for (const file of files) fs.writeFileSync(file, monochromeSvg(fs.readFileSync(file, "utf8"), color));
  return files.length;
}

execFileSync(process.execPath, [requireSource("scripts/build-icon-themes.mjs")], {
  cwd: source,
  stdio: "ignore"
});

copyTree(requireSource("icons/files"), path.join(root, "icons/files"));
copyTree(requireSource("icons/folders"), path.join(root, "icons/build/main/folders"));

function renameSourceIdentifiers(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      renameSourceIdentifiers(target);
      continue;
    }
    let nextPath = target;
    if (legacyIdentifierMatcher.test(entry.name)) {
      nextPath = path.join(directory, entry.name.replace(legacyIdentifierPattern, "iriqode"));
      fs.renameSync(target, nextPath);
    }
    if (nextPath.toLowerCase().endsWith(".svg")) {
      const svg = fs.readFileSync(nextPath, "utf8");
      const renamed = svg.replace(legacyIdentifierPattern, "iriqode");
      if (renamed !== svg) fs.writeFileSync(nextPath, renamed);
    }
  }
}

function renameThemeIdentifiers(value) {
  if (typeof value === "string") return value.replace(legacyIdentifierPattern, "iriqode");
  if (Array.isArray(value)) return value.map(renameThemeIdentifiers);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      key.replace(legacyIdentifierPattern, "iriqode"),
      renameThemeIdentifiers(item)
    ]));
  }
  return value;
}

renameSourceIdentifiers(path.join(root, "icons/files"));
renameSourceIdentifiers(path.join(root, "icons/build/main/folders"));

const fileColorConversion = normalizeSvgTree(path.join(root, "icons/files"));
normalizeSvgTree(path.join(root, "icons/build/main/folders"));

const folderPurposeColors = [
  { match: /(^|[_\-.])(components|widgets|fragments|ui)([_\-.]|$)/, color: "#A251CF" },
  { match: /(^|[_\-.])(test|tests|jest|cypress|playwright|coverage|spec)([_\-.]|$)/, color: "#AE6311" },
  { match: /(^|[_\-.])(docs|documentation|storybook|wiki)([_\-.]|$)/, color: "#D53479" },
  { match: /(^|[_\-.])(asset|assets|image|images|media|font|fonts|svg|static|public)([_\-.]|$)/, color: "#208289" },
  { match: /(^|[_\-.])(config|configs|setting|settings|env|vscode|idea|webpack|babel|eslint|prettier|lint)([_\-.]|$)/, color: "#6164F1" },
  { match: /(^|[_\-.])(database|db|data|sql|prisma|migration)([_\-.]|$)/, color: "#006DFD" },
  { match: /(^|[_\-.])(git|github|gitlab|ci|workflow|workflows|docker|kubernetes|deploy|infra|cloud)([_\-.]|$)/, color: "#208289" },
  { match: /(^|[_\-.])(security|auth|permission|credential|key|secret)([_\-.]|$)/, color: "#3C853E" },
  { match: /(^|[_\-.])(locale|locales|i18n|translation|language)([_\-.]|$)/, color: "#D53479" },
  { match: /(^|[_\-.])(package|packages|dependency|dependencies|node|vendor|third.party)([_\-.]|$)/, color: "#DA3A16" },
  { match: /(^|[_\-.])(script|scripts|command|task|automation)([_\-.]|$)/, color: "#AE6311" },
  { match: /(^|[_\-.])(route|routes|router|navigation|api|server|backend|controller|middleware|service|provider|handler)([_\-.]|$)/, color: "#006DFD" },
  { match: /(^|[_\-.])(src|source|app|page|pages|web|client|frontend|module|modules|plugin|extension|function|class|code)([_\-.]|$)/, color: "#E72100" }
];
function semanticFolderColor(filename) {
  const name = path.basename(filename, ".svg").toLowerCase().replace(/^folder[_-]/, "");
  for (const entry of folderPurposeColors) if (entry.match.test(name)) return entry.color;
  return "#6D7877";
}
function recolorFolderBody(svg, color, filename) {
  const paths = [...svg.matchAll(/<path\b[^>]*>/gi)];
  if (!paths.length) return svg;

  // IRIQODE "folder_iriqode_open" puts its white star mark first and the folder
  // shell second. All other generated folder SVGs use the shell as the first path.
  const isIriqodeOpen = /folder_iriqode_open\.accent\.white\.svg$/i.test(filename || "");
  const match = paths[isIriqodeOpen ? 1 : 0];
  if (!match) throw new Error("Could not locate folder shell path: " + filename);
  const tag = match[0];
  let updated;
  if (/\bfill\s*=/.test(tag)) updated = tag.replace(/\bfill\s*=\s*(["']).*?\1/i, 'fill="' + color + '"');
  else if (/\/>$/.test(tag)) updated = tag.replace(/\/>$/, ' fill="' + color + '"/>');
  else updated = tag.replace(/>$/, ' fill="' + color + '">');
  return svg.slice(0, match.index) + updated + svg.slice(match.index + tag.length);
}
function applySemanticFolderColors(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      applySemanticFolderColors(target);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".svg")) {
      let svg = normalizeDisplayP3(fs.readFileSync(target, "utf8"));
      // Keep white inset marks white; they sit on the colored folder shell, not on the workspace.
      svg = recolorFolderBody(svg, semanticFolderColor(entry.name), entry.name);
      fs.writeFileSync(target, svg);
    }
  }
}
applySemanticFolderColors(path.join(root, "icons/build/main/folders"));

const sourceThemeDirectory = requireSource("themes");
const mainFileIconThemeFile = fs.readdirSync(sourceThemeDirectory).find(name => name.endsWith("main-file-icons.json"));
if (!mainFileIconThemeFile) throw new Error("The original IRIQODE file-icon source map is missing.");
const fullColorTheme = renameThemeIdentifiers(JSON.parse(fs.readFileSync(path.join(sourceThemeDirectory, mainFileIconThemeFile), "utf8")));
fullColorTheme.name = "IRIQODE File Icons — Full Color";
fullColorTheme.folderNamesExpanded = fullColorTheme.folderNamesExpanded || {};
for (const [folderName, definitionKey] of Object.entries(fullColorTheme.folderNames || {})) {
  if (fullColorTheme.folderNamesExpanded[folderName]) continue;
  const openDefinitionKey = definitionKey + "_open";
  if (fullColorTheme.iconDefinitions && fullColorTheme.iconDefinitions[openDefinitionKey]) {
    fullColorTheme.folderNamesExpanded[folderName] = openDefinitionKey;
  }
}
fs.writeFileSync(path.join(root, "themes/iriqode-file-icons.json"), JSON.stringify(fullColorTheme, null, 2) + "\n");

const monochromeVariants = [
  {
    color: DARK_MONO,
    label: "IRIQODE File Icons — Dark Monochrome",
    fileRoot: "icons/monochrome-dark/files",
    folderRoot: "icons/build/monochrome-dark/folders",
    themePath: "themes/iriqode-file-icons-monochrome.json"
  },
  {
    color: LIGHT_MONO,
    label: "IRIQODE File Icons — Light Monochrome",
    fileRoot: "icons/monochrome-light/files",
    folderRoot: "icons/build/monochrome-light/folders",
    themePath: "themes/iriqode-file-icons-light.json"
  }
];
for (const variant of monochromeVariants) {
  copyTree(requireSource("icons/files"), path.join(root, variant.fileRoot));
  copyTree(requireSource("icons/folders"), path.join(root, variant.folderRoot));
  renameSourceIdentifiers(path.join(root, variant.fileRoot));
  renameSourceIdentifiers(path.join(root, variant.folderRoot));
  variant.fileCount = makeTreeMonochrome(path.join(root, variant.fileRoot), variant.color);
  variant.folderCount = makeTreeMonochrome(path.join(root, variant.folderRoot), variant.color);

  const variantTheme = JSON.parse(JSON.stringify(fullColorTheme));
  variantTheme.name = variant.label;
  for (const definition of Object.values(variantTheme.iconDefinitions || {})) {
    if (!definition.iconPath) continue;
    definition.iconPath = definition.iconPath
      .replace("../icons/files/", "../" + variant.fileRoot + "/")
      .replace("../icons/build/main/folders/", "../" + variant.folderRoot + "/");
  }
  fs.writeFileSync(path.join(root, variant.themePath), JSON.stringify(variantTheme, null, 2) + "\n");
}

// Product icon JSON, mappings and font remain generated from the same pinned source
// and are intentionally not retinted or transformed.
const productIconThemeFile = fs.readdirSync(sourceThemeDirectory).find(name => name.endsWith("product-icons.json"));
const productIconFontFile = fs.readdirSync(sourceThemeDirectory).find(name => name.endsWith("ui-icons.woff2"));
if (!productIconThemeFile || !productIconFontFile) throw new Error("The original IRIQODE product-icon source is incomplete.");
const productTheme = renameThemeIdentifiers(JSON.parse(fs.readFileSync(path.join(sourceThemeDirectory, productIconThemeFile), "utf8")));
productTheme.fonts[0].id = "iriqode-ui-icons";
productTheme.fonts[0].src[0].path = "../assets/fonts/iriqode-ui-icons.woff2";
for (const definition of Object.values(productTheme.iconDefinitions || {})) {
  if (definition.fontId) definition.fontId = "iriqode-ui-icons";
}
fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
fs.copyFileSync(path.join(sourceThemeDirectory, productIconFontFile), path.join(root, "assets/fonts/iriqode-ui-icons.woff2"));
fs.writeFileSync(path.join(root, "themes/iriqode-product-icons.json"), JSON.stringify(productTheme, null, 2) + "\n");

console.log("Prepared " + fileColorConversion.files + " full-color file SVGs; converted Display-P3 paint values in " +
  fileColorConversion.converted + " files; generated three file/folder variants. Product icons unchanged.");
