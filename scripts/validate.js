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
assert(darkTheme.colors?.["editor.background"] === "#121111", "Dark editor background must be #121111.");
assert(darkTheme.colors?.["sideBar.background"] === "#181818", "Dark sidebar must be visually raised to #181818.");
assert(darkTheme.colors?.["activityBar.background"] === "#131211", "Dark activity rail must use #131211.");
assert(darkTheme.colors?.["panel.background"] === "#141414", "Dark panel must use #141414.");
assert(darkTheme.colors?.["editorWidget.background"] === "#181818", "Dark elevated widgets must use #181818.");
assert(darkTheme.colors?.["sideBar.border"] === "#FCFCFC1A", "Dark separators must use a restrained white alpha.");
assert(lightTheme.type === "light", "IRIQODE Light must be a light theme.");
assert(lightTheme.colors?.["editor.background"] === "#FCFCFC", "Light editor background must be #FCFCFC.");
assert(lightTheme.colors?.["sideBar.background"] === "#F4F4F2", "Light sidebar must use neutral off-white.");
assert(lightTheme.colors?.["editor.foreground"] === "#181818", "Light editor foreground must be #181818.");
assert(lightTheme.colors?.["sideBar.border"] === "#D9D9D5", "Light separators must use neutral gray.");
assert(JSON.stringify(darkTheme.tokenColors) === JSON.stringify(lightTheme.tokenColors), "TextMate syntax mappings changed between themes.");
assert(JSON.stringify(darkTheme.semanticTokenColors) === JSON.stringify(lightTheme.semanticTokenColors), "Semantic syntax mappings changed between themes.");

const iconThemes = [fullFileTheme, darkMonoTheme, lightMonoTheme];
for (const theme of iconThemes) {
  assert(Object.keys(theme.iconDefinitions || {}).length >= 300, "File/folder icon definitions look incomplete: " + theme.name);
  for (const definition of Object.values(theme.iconDefinitions || {})) {
    if (definition.iconPath) checkAsset("themes/" + (
      theme === fullFileTheme ? "iriqode-file-icons.json" :
      theme === darkMonoTheme ? "iriqode-file-icons-monochrome.json" :
      "iriqode-file-icons-light.json"
    ), definition.iconPath);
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
assert(folderBodyColors.size >= 6, "Expected purpose-based full-color folder bodies; found only " + folderBodyColors.size + ".");

const monoSets = [
  { directory: path.join(root, "icons", "monochrome-dark", "files"), color: "#FCFCFC", label: "dark file" },
  { directory: path.join(root, "icons", "build", "monochrome-dark", "folders"), color: "#FCFCFC", label: "dark folder" },
  { directory: path.join(root, "icons", "monochrome-light", "files"), color: "#181818", label: "light file" },
  { directory: path.join(root, "icons", "build", "monochrome-light", "folders"), color: "#181818", label: "light folder" }
];
let monochromeSvgCount = 0;
for (const set of monoSets) {
  const svgs = collectSvgFiles(set.directory);
  monochromeSvgCount += svgs.length;
  assert(svgs.length > 0, "Monochrome SVG collection is empty: " + set.label);
  for (const svgPath of svgs) {
    const svg = fs.readFileSync(svgPath, "utf8");
    const hexColors = [...svg.matchAll(/#[0-9a-f]{3,8}\b/gi)].map(match => match[0].toUpperCase());
    assert(hexColors.every(color => color === set.color), "Wrong SVG color in " + set.label + ": " + path.relative(root, svgPath));
    assert(!/color\s*\(\s*display-p3|\b(?:rgba?|hsla?)\(/i.test(svg), "Non-hex color syntax in monochrome SVG: " + path.relative(root, svgPath));
  }
}
assert(monochromeSvgCount >= 200, "Dark and light monochrome artwork is incomplete.");

console.log("IRIQODE validation passed: two color themes, unchanged syntax maps, three file/folder icon themes, " +
  monochromeSvgCount + " monochrome SVGs, " + mappingCount + " file/folder mappings and " +
  Object.keys(productTheme.iconDefinitions || {}).length + " product icon mappings.");
