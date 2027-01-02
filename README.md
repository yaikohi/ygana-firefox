# Ygana

Ygana is a Firefox and desktop Chrome (120+) MV3 WebExtension that adds `<ruby>` furigana above Japanese kanji on horizontal pages and beside them on vertical-writing pages. It is built with WXT and TypeScript.

## Features

- Adds readings to kanji-bearing words while leaving site-provided `<ruby>` and excluded regions untouched.
- Toolbar popup with a per-hostname on/off switch, reading preview and style controls, and a quick vocabulary surface; a full-page **Ygana Vocabulary** manager handles the complete workspace.
- Light and dark themes, configurable light/dark furigana colors, reading style and gap presets, hiragana or katakana readings, hover-only visibility, and optional per-site appearance overrides.
- Offline dictionary tooltip with a JMdict word entry and optional KANJIDIC2 per-kanji entries, including kana-only words, keyboard access, and `S`-key saving.
- Local vocabulary history, saved words, automatic day lists, custom lists, duplicate handling, and Anki-ready TSV export.

## Install

- **Firefox:** download the signed `.xpi` from [GitHub Releases](https://github.com/yaikohi/ygana/releases) and follow [Install, update, or uninstall from a release](docs/how-to/install-from-release.md).
- **Chrome:** build locally and load `.output/chrome-mv3/` unpacked; see [Install in Chrome](docs/how-to/install-in-chrome.md).

For development, install the pinned toolchain and dependencies with `mise install` and `npm install`, then:

```sh
task build          # Firefox output in .output/firefox-mv3/
task build:chrome   # Chrome output in .output/chrome-mv3/
task dev            # Firefox reload-on-change session
task serve          # local fixture at http://localhost:8765/test.html
```

The full command reference is in [Build artifacts and commands](docs/reference/build-artifacts-and-commands.md).

## Privacy

Ygana collects no analytics or telemetry and makes no remote network requests. Page text is processed locally. Vocabulary history (including source page titles, URLs, and context sentences), saved words, lists, per-site toggles, appearance settings, and per-site profiles are stored only in `browser.storage.local`; the extension requests only the `storage` and `tabs` permissions.

Lookup history is shared across sites, keeps at most the 2,000 most recent entries, and skips lookups in private windows. You can pause or clear history without removing saved words or lists. Dictionaries are bundled with the extension and loaded lazily by the background script. See [Architecture and privacy](docs/explanation/architecture-and-privacy.md) and [Dictionary data](docs/reference/dictionary-data.md).

## Development and documentation

`Taskfile.yml` is the canonical command surface. Run `task check` before committing and `task e2e` for browser-dependent changes; `task serve` serves `fixtures/test.html`. See:

- [Documentation index](docs/README.md) — user guides, reference, explanation, and decisions.
- [Toolbar action, options, and storage](docs/reference/toolbar-and-storage.md) — UI and storage reference.
- [AGENTS.md](AGENTS.md) — invariants and contributor conventions.
- [PLAN.md](PLAN.md) — roadmap and feature progress.
- [specs/](specs/) — feature specifications and historical snapshots.

The source code is under the MIT license; see [`LICENSE`](LICENSE).
