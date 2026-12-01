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

const manifest = readJson("package.json");
assert(manifest.icon === "assets/iriqode-icon.png", "Extension icon manifest path is missing.");
const extensionIcon = fs.readFileSync(path.join(root, manifest.icon));
assert(extensionIcon.subarray(0, 8).toString("hex") === "89504e470d0a1a0a", "Extension icon is not a valid PNG.");
assert(extensionIcon.readUInt32BE(16) >= 128 && extensionIcon.readUInt32BE(20) >= 128, "Extension icon must be at least 128x128 pixels.");

const colorTheme = readJson("themes/iriqode-color-theme.json");
const fullFileTheme = readJson("themes/iriqode-file-icons.json");
const monochromeFileTheme = readJson("themes/iriqode-file-icons-monochrome.json");
const productTheme = readJson("themes/iriqode-product-icons.json");

assert(manifest.name === "iriqode", "Unexpected extension package name.");
assert(manifest.contributes?.themes?.some(item => item.path === "./themes/iriqode-color-theme.json"), "Color theme contribution is missing.");
assert(manifest.contributes?.iconThemes?.some(item => item.id === "iriqode-file-icons" && item.path === "./themes/iriqode-file-icons.json"), "Full-color file icon contribution is missing.");
assert(manifest.contributes?.iconThemes?.some(item => item.id === "iriqode-file-icons-monochrome" && item.path === "./themes/iriqode-file-icons-monochrome.json"), "Monochrome file icon contribution is missing.");
assert(manifest.contributes?.productIconThemes?.some(item => item.id === "iriqode-product-icons"), "Product icon contribution is missing.");
assert(colorTheme.type === "dark", "Color theme type must be dark.");
assert(colorTheme.colors?.["editor.background"] === "#121111", "Editor background must be #121111.");
assert(colorTheme.colors?.["sideBar.background"] === "#131211", "Sidebar background must be #131211.");
assert(colorTheme.colors?.["editorWidget.background"] === "#181818", "Raised surfaces must be #181818.");
assert(colorTheme.colors?.["sideBar.border"] === "#FCFCFC", "Borders must use #FCFCFC.");
assert(Array.isArray(colorTheme.tokenColors), "TextMate token colors are missing.");

for (const definition of Object.values(fullFileTheme.iconDefinitions || {})) {
  if (definition.iconPath) checkAsset("themes/iriqode-file-icons.json", definition.iconPath);
}
for (const definition of Object.values(monochromeFileTheme.iconDefinitions || {})) {
  if (definition.iconPath) checkAsset("themes/iriqode-file-icons-monochrome.json", definition.iconPath);
}
assert(Object.keys(fullFileTheme.iconDefinitions || {}).length >= 300, "Full-color file/folder icon definitions look incomplete.");
assert(Object.keys(fullFileTheme.iconDefinitions || {}).length === Object.keys(monochromeFileTheme.iconDefinitions || {}).length, "Full-color and monochrome mappings do not match.");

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
const fullFolderSvgs = collectSvgFiles(path.join(root, "icons", "build", "main", "folders"));
assert(fullFolderSvgs.length > 0, "Full-color folder artwork is missing.");
const folderBodyColors = new Set();
for (const svgPath of fullFolderSvgs) {
  const svg = fs.readFileSync(svgPath, "utf8");
  const firstPath = svg.match(/<path\b[^>]*>/i);
  assert(firstPath, "Folder artwork has no body path: " + path.relative(root, svgPath));
  const fill = firstPath[0].match(/\bfill=["'](#[0-9a-f]{6})["']/i);
  assert(fill, "Folder body has no explicit color: " + path.relative(root, svgPath));
  folderBodyColors.add(fill[1].toUpperCase());
}
assert(folderBodyColors.size >= 6, "Expected purpose-based folder colors; found only " + folderBodyColors.size + ".");

const monoRoots = [
  path.join(root, "icons", "monochrome", "files"),
  path.join(root, "icons", "build", "monochrome", "folders")
];
let monochromeSvgCount = 0;
for (const directory of monoRoots) {
  const svgs = collectSvgFiles(directory);
  monochromeSvgCount += svgs.length;
  assert(svgs.length > 0, "Monochrome SVG collection is empty: " + directory);
  for (const svgPath of svgs) {
    const svg = fs.readFileSync(svgPath, "utf8");
    const hexColors = [...svg.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(match => match[0].toUpperCase());
    assert(hexColors.every(color => color === "#FCFCFC"), "Non-white SVG color in monochrome icon: " + path.relative(root, svgPath));
    assert(!/color\s*\(\s*display-p3|\b(?:rgba?|hsla?)\(/i.test(svg), "Non-hex color syntax in monochrome icon: " + path.relative(root, svgPath));
  }
}
assert(monochromeSvgCount >= 100, "Monochrome file/folder artwork is incomplete.");

console.log("IRIQODE validation passed: neutral-black workbench, both file/folder icon variants, " +
  monochromeSvgCount + " monochrome SVGs, " + Object.keys(fullFileTheme.iconDefinitions).length +
  " file/folder mappings and " + Object.keys(productTheme.iconDefinitions).length + " product icon mappings.");
