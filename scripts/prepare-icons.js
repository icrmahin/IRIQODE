const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const MONO = "#FCFCFC";

const iconSource = path.join(root, "assets/iriqode-icon.png.base64");
const iconTarget = path.join(root, "assets/iriqode-icon.png");
if (!fs.existsSync(iconSource)) throw new Error("The supplied IRIQODE extension icon source is missing.");
const iconBase64 = fs.readFileSync(iconSource, "utf8").replace(/\s+/g, "");
const iconPng = Buffer.from(iconBase64, "base64");
if (iconPng.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") throw new Error("The supplied IRIQODE extension icon is not a valid PNG.");
if (iconPng.readUInt32BE(16) < 128 || iconPng.readUInt32BE(20) < 128) throw new Error("The IRIQODE extension icon must be at least 128x128 pixels.");
fs.writeFileSync(iconTarget, iconPng);

const source = path.join(root, "vendor", "nacre-icons");
const requireSource = (relative) => {
  const target = path.join(source, relative);
  if (!fs.existsSync(target)) throw new Error("Nacre icon submodule is missing. Run: git submodule update --init --recursive");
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

// Recolor every actual SVG paint value while preserving geometry, transparency,
// masks, opacity and paths. Brand marks become white, not simplified or replaced.
function monochromeSvg(svg, color = MONO) {
  let result = svg
    .replace(/color\s*\(\s*display-p3[^)]*\)/gi, color)
    .replace(/\b(?:rgba?|hsla?)\([^)]*\)/gi, color)
    .replace(/#[0-9a-f]{3,8}\b/gi, color);

  result = result.replace(
    /\b(fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*(["'])(.*?)\2/gi,
    (match, property, quote, value) => {
      if (/^\s*(none|url\()/i.test(value)) return match;
      return property + "=" + quote + color + quote;
    }
  );
  result = result.replace(
    /(\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\s*:\s*)([^;}"']+)/gi,
    (match, prefix, value) => (/^\s*(none|url\()/i.test(value) ? match : prefix + color)
  );
  return result;
}
function makeTreeMonochrome(directory, color = MONO) {
  const files = walkSvgFiles(directory);
  for (const file of files) fs.writeFileSync(file, monochromeSvg(fs.readFileSync(file, "utf8"), color));
  return files.length;
}

// Build from the pinned Nacre source; the source repository and its files are untouched.
execFileSync(process.execPath, [requireSource("scripts/build-icon-themes.mjs")], {
  cwd: source,
  stdio: "inherit"
});

copyTree(requireSource("icons/files"), path.join(root, "icons/files"));
copyTree(requireSource("icons/folders"), path.join(root, "icons/build/main/folders"));

const folderPurposeColors = [
  { match: /(^|[_\-.])(components|widgets|fragments|ui)([_\-.]|$)/, color: "#C18BDF" },
  { match: /(^|[_\-.])(test|tests|jest|cypress|playwright|coverage|spec)([_\-.]|$)/, color: "#F2B879" },
  { match: /(^|[_\-.])(docs|documentation|storybook|wiki)([_\-.]|$)/, color: "#E995B9" },
  { match: /(^|[_\-.])(asset|assets|image|images|media|font|fonts|svg|static|public)([_\-.]|$)/, color: "#64D3DB" },
  { match: /(^|[_\-.])(config|configs|setting|settings|env|vscode|idea|webpack|babel|eslint|prettier|lint)([_\-.]|$)/, color: "#9294F5" },
  { match: /(^|[_\-.])(database|db|data|sql|prisma|migration)([_\-.]|$)/, color: "#73AFFF" },
  { match: /(^|[_\-.])(git|github|gitlab|ci|workflow|workflows|docker|kubernetes|deploy|infra|cloud)([_\-.]|$)/, color: "#64D3DB" },
  { match: /(^|[_\-.])(security|auth|permission|credential|key|secret)([_\-.]|$)/, color: "#A7D7A8" },
  { match: /(^|[_\-.])(locale|locales|i18n|translation|language)([_\-.]|$)/, color: "#E995B9" },
  { match: /(^|[_\-.])(package|packages|dependency|dependencies|node|vendor|third.party)([_\-.]|$)/, color: "#F39A86" },
  { match: /(^|[_\-.])(script|scripts|command|task|automation)([_\-.]|$)/, color: "#F2B879" },
  { match: /(^|[_\-.])(route|routes|router|navigation|api|server|backend|controller|middleware|service|provider|handler)([_\-.]|$)/, color: "#73AFFF" },
  { match: /(^|[_\-.])(src|source|app|page|pages|web|client|frontend|module|modules|plugin|extension|function|class|code)([_\-.]|$)/, color: "#FF806B" }
];
function semanticFolderColor(filename) {
  const name = path.basename(filename, ".svg").toLowerCase().replace(/^folder[_-]/, "");
  for (const entry of folderPurposeColors) if (entry.match.test(name)) return entry.color;
  return "#AEB6B5";
}
function recolorFolderBody(svg, color) {
  const firstPath = svg.match(/<path\b[^>]*>/i);
  if (!firstPath) return svg;
  const tag = firstPath[0];
  let updated;
  if (/\bfill\s*=/.test(tag)) updated = tag.replace(/\bfill\s*=\s*(["']).*?\1/i, 'fill="' + color + '"');
  else if (/\/>$/.test(tag)) updated = tag.replace(/\/>$/, ' fill="' + color + '"/>');
  else updated = tag.replace(/>$/, ' fill="' + color + '">');
  return svg.replace(tag, updated);
}
function applySemanticFolderColors(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) applySemanticFolderColors(target);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith(".svg")) {
      fs.writeFileSync(target, recolorFolderBody(fs.readFileSync(target, "utf8"), semanticFolderColor(entry.name)));
    }
  }
}

// Full-color collection: original file glyphs and IRIQODE's purpose-colored folder shells.
applySemanticFolderColors(path.join(root, "icons/build/main/folders"));

const fullColorTheme = JSON.parse(fs.readFileSync(requireSource("themes/nacre-main-file-icons.json"), "utf8"));
fullColorTheme.name = "IRIQODE File Icons — Full Color";
fs.writeFileSync(path.join(root, "themes/iriqode-file-icons.json"), JSON.stringify(fullColorTheme, null, 2) + "\n");

// Separate monochrome sets: light glyphs on dark workbenches, dark glyphs on light workbenches.
const monochromeVariants = [
  {
    color: "#FCFCFC",
    label: "IRIQODE File Icons — Dark Monochrome",
    fileRoot: "icons/monochrome-dark/files",
    folderRoot: "icons/build/monochrome-dark/folders",
    themePath: "themes/iriqode-file-icons-monochrome.json"
  },
  {
    color: "#181818",
    label: "IRIQODE File Icons — Light Monochrome",
    fileRoot: "icons/monochrome-light/files",
    folderRoot: "icons/build/monochrome-light/folders",
    themePath: "themes/iriqode-file-icons-light.json"
  }
];
for (const variant of monochromeVariants) {
  copyTree(requireSource("icons/files"), path.join(root, variant.fileRoot));
  copyTree(requireSource("icons/folders"), path.join(root, variant.folderRoot));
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
// Product icons, product mappings and font are deliberately unchanged.
const productTheme = JSON.parse(fs.readFileSync(requireSource("themes/nacre-product-icons.json"), "utf8"));
productTheme.fonts[0].id = "iriqode-ui-icons";
productTheme.fonts[0].src[0].path = "../assets/fonts/iriqode-ui-icons.woff2";
for (const definition of Object.values(productTheme.iconDefinitions || {})) {
  if (definition.fontId) definition.fontId = "iriqode-ui-icons";
}
fs.mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
fs.copyFileSync(requireSource("themes/nacre-ui-icons.woff2"), path.join(root, "assets/fonts/iriqode-ui-icons.woff2"));
fs.writeFileSync(path.join(root, "themes/iriqode-product-icons.json"), JSON.stringify(productTheme, null, 2) + "\n");

console.log("Prepared Full Color, Dark Monochrome and Light Monochrome file/folder themes. Product icons unchanged.");
