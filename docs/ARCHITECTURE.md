# Architecture

IRIQODE is a standalone Visual Studio Code extension with two color themes and three file/folder icon themes. Product icons remain a separate contribution.

## Current structure

- `package.json` — extension metadata and contribution points; version remains 0.3.0.
- `themes/iriqode-color-theme.json` — dark workbench colors, TextMate rules, and semantic token colors.
- `themes/iriqode-light-color-theme.json` — light workbench colors with identical syntax mappings.
- `themes/iriqode-file-icons*.json` — full-color, dark monochrome, and light monochrome file/folder mappings.
- `themes/iriqode-product-icons.json` — unchanged product icon definitions.
- `scripts/prepare-icons.js` — stages the pinned IRIQODE icon source source, normalizes Display-P3 file-icon paint to sRGB, generates cross-surface full-color folders and both monochrome variants, completes expanded-folder mappings, and stages the product font.
- `scripts/validate.js` — validates theme contributions, contrast-critical UI pairs, syntax-map identity, icon mapping completeness, and SVG paint invariants.
- `vendor/iriqode-icons/` — pinned, read-only IRIQODE icon source source submodule.
- `icons/` and `assets/fonts/` — generated package assets; intentionally not committed.
- `.github/workflows/` — automated validation and VSIX packaging.

## Design implementation

TextMate and semantic-token syntax maps are identical in IRIQODE Dark and IRIQODE Light. Workbench colors are independent. No syntax scopes or token colors are changed by the 0.3.0 maintenance fixes.

The dark workbench uses separate editor, navigation, activity-rail, panel, and popup surfaces. The light workbench uses subdued neutral off-whites and dark text. Selection text and popup foregrounds are explicitly defined rather than inherited from the opposite theme's defaults.

## Icon system

The full-color file/folder theme is designed to work on both dark and light workbenches. Display-P3 paint values in the file SVGs are converted to sRGB for consistent SVG rendering. Folder body colors are deepened to maintain contrast against both surfaces; open-folder white front panels are changed to neutral gray. Folder expansion mappings are completed when a matching open glyph exists.

Dark Monochrome uses `#FCFCFC`; Light Monochrome uses `#181818`. Both preserve the original file/folder geometry and mappings. The product icon JSON, glyph mappings, and font are not retinted or redesigned.

IRIQODE icon source remains untouched. Its MIT license and original notice are retained in `THIRD-PARTY-NOTICES.md`.

## Quality gates

1. Parse all JSON manifests.
2. Verify readable foreground/background pairs in dark and light workbenches.
3. Confirm the syntax maps are identical between color themes.
4. Validate every file/folder mapping and referenced SVG path.
5. Validate all monochrome SVG paint values.
6. Package a VSIX in CI.
7. Inspect the installed theme in VS Code at native editor/workbench sizes.
