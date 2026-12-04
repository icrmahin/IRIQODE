<div align="center">

# I R I Q O D E

**A layered dark and light theme system for Visual Studio Code.**

The supplied iridescent IRIQODE artwork is now the official extension icon.

Neutral black · White surfaces · Spectral syntax

[![Validate](https://github.com/icrmahin/IRIQODE/actions/workflows/validate.yml/badge.svg)](https://github.com/icrmahin/IRIQODE/actions/workflows/validate.yml)
![Version](https://img.shields.io/badge/version-0.3.0-9294F5?style=flat)
![Status](https://img.shields.io/badge/status-in%20development-E995B9?style=flat)
![VS Code](https://img.shields.io/badge/VS%20Code-1.85%2B-73AFFF?style=flat)

</div>

---

IRIQODE pairs a layered neutral-black workspace with a clean neutral-light theme. Both share the same spectral syntax system; the workbench palettes remain independent.

## Preview

![IRIQODE running in VS Code](assets/iriqode-vscode-demo.webp)

> **Current state:** IRIQODE Dark has been visually tested in VS Code. IRIQODE Light and its matching monochrome icon variant are included for testing. Product icons remain unchanged.

## The visual system

| Foundation | Spectrum |
|:--|:--|
| Dark editor / terminal | <code>#121111</code> |
| Dark navigation / sidebar | <code>#181818</code> |
| Dark activity rail / title bar | <code>#131211</code> |
| Dark panels / tabs | <code>#141414</code> |
| Dark separators / neutral UI | <code>#FCFCFC</code> (alpha layered) |
| Light editor | <code>#ECEBE7</code> |
| Light navigation | <code>#E6E5E0</code> |
| Light panels / secondary surfaces | <code>#E6E5E0</code> |
| Light popups / elevated controls | <code>#F1F0EC</code> |

The dark workbench uses four near-black surface levels instead of one continuous black plane. The light workbench uses neutral whites and grays. Spectral syntax mappings are identical in both.

**Read the complete [Visual System](docs/VISUAL-SYSTEM.md)** for the palette, token mapping, workbench specification, icon principles, and acceptance criteria.

## Icon themes

- **IRIQODE Dark** — neutral-black workbench with layered surfaces.
- **IRIQODE Light** — neutral-white workbench with restrained gray surfaces.

IRIQODE includes three selectable file/folder icon themes and one unchanged product icon theme, adapted into IRIQODE's own icon system. The Full Color set uses portable sRGB artwork and folder colors tuned to remain visible on both workbench backgrounds:

- **IRIQODE File Icons — Full Color** — the existing file glyphs and purpose-colored folder bodies; embedded folder symbols retain their original multicolor artwork.
- **IRIQODE File Icons — Dark Monochrome** — the same file/folder mappings and silhouettes in `#FCFCFC`, for dark workbenches.
- **IRIQODE File Icons — Light Monochrome** — the same file/folder mappings and silhouettes in `#181818`, for light workbenches.
- **IRIQODE Product Icons** — unchanged product glyphs and bundled WOFF2 font.

Activate them from the Command Palette:

- `Preferences: Color Theme` → **IRIQODE Dark** or **IRIQODE Light**.
- `Preferences: File Icon Theme` → choose **Full Color**, **Dark Monochrome**, or **Light Monochrome**.
- `Preferences: Product Icon Theme` → **IRIQODE Product Icons** (unchanged).

Pair **IRIQODE Dark** with Full Color or Dark Monochrome; pair **IRIQODE Light** with Full Color or Light Monochrome. VS Code keeps color and file icon themes independently selectable.

The original icon source is pinned read-only as a Git submodule. Its assets are copied and adapted into IRIQODE-owned icon themes before packaging.

## Installation

IRIQODE is not yet published to the Visual Studio Marketplace.

For local development, package the extension:

```bash
npm run validate
npm run package
```

Then install the generated `.vsix` file using **Extensions: Install from VSIX…** in VS Code.

## Development

```bash
git clone --recurse-submodules https://github.com/icrmahin/IRIQODE.git
cd IRIQODE
npm run validate
```

The repository includes a GitHub Actions workflow that validates the extension and packages a VSIX on pushes and pull requests.

See [Contributing](CONTRIBUTING.md), [Architecture](docs/ARCHITECTURE.md), and the [Release process](docs/RELEASE.md).

## Project structure

```text
IRIQODE/
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── workflows/
│   └── pull_request_template.md
├── assets/
├── docs/
├── scripts/
├── themes/
├── vendor/
│   └── iriqode-icons/   # pinned IRIQODE icon source
│   └── iriqode-color-theme.json
├── CHANGELOG.md
├── CONTRIBUTING.md
├── package.json
└── SECURITY.md
```

## Roadmap

- [x] Establish the visual direction and color system
- [x] Scaffold the standalone VS Code extension
- [x] Implement the initial workbench and syntax palette
- [x] Add automated validation and VSIX packaging
- [ ] Validate contrast and syntax in real VS Code projects
- [x] Integrate IRIQODE file, folder, and product icon themes
- [ ] Review icon rendering in a clean VS Code profile
- [ ] Capture final screenshots and prepare a release

## Project boundaries

IRIQODE remains a separate extension. The upstream icon source is consumed as a pinned, read-only submodule and is never modified. Its icon artwork and font retain their MIT attribution; see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

## Licensing

IRIQODE's original code remains all-rights-reserved under [LICENSE.md](LICENSE.md). The third-party artwork and product icon font retain their MIT license and original copyright notice in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
