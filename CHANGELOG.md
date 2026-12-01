# Changelog

All notable project changes are documented here.

## [0.3.0] — 2026-12-01

- Added IRIQODE Light with a neutral white/gray workbench and matching light monochrome file/folder icons.
- Added Dark Monochrome and Light Monochrome icon variants alongside Full Color.
- Refined IRIQODE Dark into visibly layered editor, navigation, activity rail, panel, and raised-control surfaces.
- Preserved the existing TextMate and semantic syntax maps across both color themes.
- Kept the product icon theme unchanged.
- Normalized Display-P3 file-icon paint colors to portable sRGB without changing their original color identities.
- Improved full-color folder contrast for both dark and light workbenches, including open-folder front panels.
- Repaired missing expanded-folder mappings for special test and SQL folders.
- Softened the light workbench to neutral off-white surfaces and corrected popup, terminal, selected-row, and section-header text contrast.
- Strengthened dark popup/separator borders and explicitly defined selected text colors.
- Made dark list, completion, menu, tab, button and status-bar hover/selection states visibly distinct from their parent surfaces.
- Kept original white inset marks in full-color open-folder icons; the earlier gray conversion erased contrast against the colored shell.
- Added checks for matching closed/open folder shell colors and readable inset glyph contrast in all three icon variants.

## [0.2.0] — 2026-12-01

- Replaced blue/purple-tinted workbench surfaces with a neutral black palette: `#121111`, `#131211`, `#141414`, and `#181818`.
- Standardized neutral UI foregrounds and borders on `#FCFCFC`.
- Added a selectable monochrome file/folder icon theme; the full-color variant remains available.
- Kept TextMate and semantic syntax colors unchanged.
- Kept the product icon theme unchanged.

## [Unreleased]

- Added Nacre file/folder and product icon themes through a pinned source submodule.
- Added a dedicated GitHub Actions workflow for building and downloading the VSIX artifact.

- Established the initial IRIQODE design specification.
- Added the first standalone VS Code color theme implementation.
- Added repository validation and packaging workflow foundations.
