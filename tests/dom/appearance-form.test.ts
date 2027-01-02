import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBrowser } from "wxt/testing/fake-browser";
import {
  APPEARANCE_KEY,
  APPEARANCE_VERSION,
  DEFAULT_APPEARANCE,
  type AppearanceSettings,
} from "../../src/core/appearance";
import { createAppearanceStore, type AppearanceStore } from "../../src/dom/appearance-store";
import { initAppearanceForm, readAppearanceForm } from "../../src/dom/appearance-form";
import {
  READING_CLEARANCE_VAR,
  READING_SIZE_VAR,
  READING_WEIGHT_VAR,
} from "../../src/dom/reading-style";

const optionsHtml = readFileSync(
  resolve(process.cwd(), "src/entrypoints/options/index.html"),
  "utf-8",
);

function parseOptionsPage(): Document {
  const doc = new DOMParser().parseFromString(optionsHtml, "text/html");
  return doc;
}

async function settle(): Promise<void> {
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

describe("options appearance form", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    fakeBrowser.reset();
  });

  it("provides labelled appearance controls and a WXT options page entrypoint", () => {
    const doc = parseOptionsPage();
    expect(optionsHtml).toContain('name="manifest.open_in_tab"');

    for (const value of ["light", "dark"]) {
      const radio = doc.querySelector<HTMLInputElement>(`input[name="theme"][value="${value}"]`);
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }

    for (const value of ["hiragana", "katakana"]) {
      const radio = doc.querySelector<HTMLInputElement>(
        `input[name="readingScript"][value="${value}"]`,
      );
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }
    expect(
      [...doc.querySelectorAll("legend")].some((legend) => legend.textContent?.trim() === "Script"),
    ).toBe(true);

    for (const value of ["compact", "comfortable", "large"]) {
      const radio = doc.querySelector<HTMLInputElement>(
        `input[name="readingStyle"][value="${value}"]`,
      );
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }
    expect(doc.querySelector("fieldset .segmented-3")).not.toBeNull();
    for (const value of ["tight", "balanced", "airy"]) {
      const radio = doc.querySelector<HTMLInputElement>(
        `input[name="readingGap"][value="${value}"]`,
      );
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }

    for (const value of ["near-word", "bottom-left", "bottom-right"]) {
      const radio = doc.querySelector<HTMLInputElement>(
        `input[name="tooltipPlacement"][value="${value}"]`,
      );
      expect(radio).not.toBeNull();
      expect(radio?.closest("label")?.textContent?.trim()).not.toBe("");
    }
    expect(
      [...doc.querySelectorAll("legend")].some(
        (legend) => legend.textContent?.trim() === "Position",
      ),
    ).toBe(true);

    expect(doc.querySelector('label[for="light-color"]')?.textContent).toContain("Light");
    expect(doc.querySelector('label[for="dark-color"]')?.textContent).toContain("Dark");
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.type).toBe("color");
    expect(doc.querySelector<HTMLInputElement>("#dark-color")?.type).toBe("color");
    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    expect(hoverOnly?.type).toBe("checkbox");
    expect(hoverOnly?.closest("label")?.textContent?.trim()).not.toBe("");
    const showIndividualKanji = doc.querySelector<HTMLInputElement>("#show-individual-kanji");
    expect(showIndividualKanji?.type).toBe("checkbox");
    expect(showIndividualKanji?.closest("label")?.textContent?.trim()).not.toBe("");
    expect(
      [...doc.querySelectorAll("legend")].some(
        (legend) => legend.textContent?.trim() === "Visibility",
      ),
    ).toBe(true);
    expect(
      [...doc.querySelectorAll("legend")].some(
        (legend) => legend.textContent?.trim() === "Tooltip",
      ),
    ).toBe(true);
    expect(
      [...doc.querySelectorAll("legend")].some((legend) => legend.textContent?.trim() === "Style"),
    ).toBe(true);
  });

  it("initializes defaults and saves changes to browser.storage.local", async () => {
    const doc = parseOptionsPage();
    const store = createAppearanceStore(fakeBrowser.storage.local);

    await initAppearanceForm(doc, store);

    expect(doc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingScript"][value="hiragana"]')?.checked,
    ).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.checked,
    ).toBe(true);
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.62em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("600");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_CLEARANCE_VAR)).toBe(
      "0.6em",
    );
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingGap"][value="balanced"]')?.checked,
    ).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0052a3");
    expect(doc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#9ccaff");
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="tooltipPlacement"][value="near-word"]')
        ?.checked,
    ).toBe(true);

    const dark = doc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    const lightColor = doc.querySelector<HTMLInputElement>("#light-color");
    const darkColor = doc.querySelector<HTMLInputElement>("#dark-color");
    if (!lightColor || !darkColor) throw new Error("missing color input");
    lightColor.value = "#112233";
    lightColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    darkColor.value = "#aabbcc";
    darkColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const katakana = doc.querySelector<HTMLInputElement>(
      'input[name="readingScript"][value="katakana"]',
    );
    if (!katakana) throw new Error("missing katakana radio");
    katakana.checked = true;
    katakana.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const large = doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]');
    if (!large) throw new Error("missing large reading style radio");
    large.checked = true;
    large.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const airy = doc.querySelector<HTMLInputElement>('input[name="readingGap"][value="airy"]');
    if (!airy) throw new Error("missing airy furigana gap radio");
    airy.checked = true;
    airy.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = false;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const showIndividualKanji = doc.querySelector<HTMLInputElement>("#show-individual-kanji");
    if (!showIndividualKanji) throw new Error("missing show-individual-kanji checkbox");
    showIndividualKanji.checked = false;
    showIndividualKanji.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const bottomLeft = doc.querySelector<HTMLInputElement>(
      'input[name="tooltipPlacement"][value="bottom-left"]',
    );
    if (!bottomLeft) throw new Error("missing bottom-left tooltip placement radio");
    bottomLeft.checked = true;
    bottomLeft.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      theme: "dark",
      lightColor: "#112233",
      darkColor: "#aabbcc",
      readingScript: "katakana",
      readingStyle: "large",
      readingGap: "airy",
      hoverOnly: false,
      showIndividualKanji: false,
      tooltipPlacement: "bottom-left",
      version: APPEARANCE_VERSION,
    });
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");
    expect(doc.getElementById("status")?.textContent).toBe("Saved.");
  });

  it("initializes stored values and falls back for invalid values", async () => {
    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        theme: "light",
        lightColor: "#123456",
        darkColor: "#abcdef",
        readingScript: "katakana",
        readingStyle: "large",
        readingGap: "balanced",
        hoverOnly: true,
        showIndividualKanji: false,
        tooltipPlacement: "bottom-right",
      },
    });
    const storedDoc = parseOptionsPage();
    await initAppearanceForm(storedDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(storedDoc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(
      storedDoc.querySelector<HTMLInputElement>('input[name="readingScript"][value="katakana"]')
        ?.checked,
    ).toBe(true);
    expect(
      storedDoc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]')
        ?.checked,
    ).toBe(true);
    expect(storedDoc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe(
      "0.72em",
    );
    expect(storedDoc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#123456");
    expect(storedDoc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#abcdef");
    expect(storedDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(storedDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(
      false,
    );
    expect(
      storedDoc.querySelector<HTMLInputElement>(
        'input[name="tooltipPlacement"][value="bottom-right"]',
      )?.checked,
    ).toBe(true);

    await fakeBrowser.storage.local.set({
      [APPEARANCE_KEY]: {
        theme: "nope",
        lightColor: "bad",
        darkColor: 7,
        readingScript: "romaji",
        readingStyle: "giant",
        readingGap: "balanced",
        hoverOnly: "yes",
        showIndividualKanji: "no",
      },
    });
    const invalidDoc = parseOptionsPage();
    await initAppearanceForm(invalidDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(invalidDoc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(
      invalidDoc.querySelector<HTMLInputElement>('input[name="readingScript"][value="hiragana"]')
        ?.checked,
    ).toBe(true);
    expect(
      invalidDoc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.checked,
    ).toBe(true);
    expect(invalidDoc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe(
      "0.62em",
    );
    expect(invalidDoc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0052a3");
    expect(invalidDoc.querySelector<HTMLInputElement>("#dark-color")?.value).toBe("#9ccaff");
    expect(invalidDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(invalidDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(
      true,
    );
    expect(
      invalidDoc.querySelector<HTMLInputElement>(
        'input[name="tooltipPlacement"][value="near-word"]',
      )?.checked,
    ).toBe(true);
  });

  it("reflects saved settings again on a fresh options page load", async () => {
    const firstDoc = parseOptionsPage();
    await initAppearanceForm(firstDoc, createAppearanceStore(fakeBrowser.storage.local));
    const dark = firstDoc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const katakana = firstDoc.querySelector<HTMLInputElement>(
      'input[name="readingScript"][value="katakana"]',
    );
    if (!katakana) throw new Error("missing katakana radio");
    katakana.checked = true;
    katakana.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const compact = firstDoc.querySelector<HTMLInputElement>(
      'input[name="readingStyle"][value="compact"]',
    );
    if (!compact) throw new Error("missing compact reading style radio");
    compact.checked = true;
    compact.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const hoverOnly = firstDoc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = true;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const showIndividualKanji = firstDoc.querySelector<HTMLInputElement>("#show-individual-kanji");
    if (!showIndividualKanji) throw new Error("missing show-individual-kanji checkbox");
    showIndividualKanji.checked = false;
    showIndividualKanji.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    const bottomRight = firstDoc.querySelector<HTMLInputElement>(
      'input[name="tooltipPlacement"][value="bottom-right"]',
    );
    if (!bottomRight) throw new Error("missing bottom-right tooltip placement radio");
    bottomRight.checked = true;
    bottomRight.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    const reloadedDoc = parseOptionsPage();
    await initAppearanceForm(reloadedDoc, createAppearanceStore(fakeBrowser.storage.local));

    expect(reloadedDoc.querySelector<HTMLInputElement>('input[value="dark"]')?.checked).toBe(true);
    expect(
      reloadedDoc.querySelector<HTMLInputElement>('input[name="readingScript"][value="katakana"]')
        ?.checked,
    ).toBe(true);
    expect(
      reloadedDoc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="compact"]')
        ?.checked,
    ).toBe(true);
    expect(reloadedDoc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe(
      "0.55em",
    );
    expect(reloadedDoc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(reloadedDoc.querySelector<HTMLInputElement>("#show-individual-kanji")?.checked).toBe(
      false,
    );
    expect(
      reloadedDoc.querySelector<HTMLInputElement>(
        'input[name="tooltipPlacement"][value="bottom-right"]',
      )?.checked,
    ).toBe(true);
  });

  it("groups appearance controls, explains settings, and shows a live preview", async () => {
    const doc = parseOptionsPage();
    expect(doc.querySelector("#appearance-heading")?.textContent).toBe("Appearance on web pages");
    const legends = [...doc.querySelectorAll("legend")].map((legend) => legend.textContent?.trim());
    expect(legends).toContain("Colors");
    expect(legends).toContain("Style");
    expect(legends).toContain("Furigana gap");
    expect(legends.indexOf("Colors")).toBe(legends.indexOf("Theme") + 1);
    expect(legends.indexOf("Style")).toBe(legends.indexOf("Colors") + 1);
    expect(legends.indexOf("Furigana gap")).toBe(legends.indexOf("Style") + 1);
    expect(
      doc.querySelector("#light-color")?.closest("fieldset")?.querySelector("legend")?.textContent,
    ).toBe("Colors");
    expect(
      doc.querySelector("#dark-color")?.closest("fieldset")?.querySelector("legend")?.textContent,
    ).toBe("Colors");
    expect(doc.querySelector("#hover-only")?.closest("label")?.textContent).toContain(
      "Show readings only on hover or focus",
    );
    expect(doc.querySelector("#hover-only")?.closest("label")?.textContent).not.toContain("Hide");
    expect(doc.querySelectorAll(".hint").length).toBeGreaterThanOrEqual(5);
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("じょうほう");
    expect(doc.querySelector("#reset-defaults")?.textContent).toBe("Reset to defaults");
    expect(doc.querySelector("#load-error")?.hasAttribute("hidden")).toBe(true);

    expect(doc.documentElement.classList.contains("theme-ready")).toBe(false);
    await initAppearanceForm(doc, createAppearanceStore(fakeBrowser.storage.local));
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(true);
    expect(doc.querySelector("#light-color-value")?.textContent).toBe("#0052a3");
    expect(doc.querySelector("#dark-color-value")?.textContent).toBe("#9ccaff");
    expect(doc.documentElement.dataset.theme).toBe("light");
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("light");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.62em");

    const large = doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="large"]');
    if (!large) throw new Error("missing large reading style radio");
    large.checked = true;
    large.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.72em");
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_WEIGHT_VAR)).toBe("700");

    const katakana = doc.querySelector<HTMLInputElement>(
      'input[name="readingScript"][value="katakana"]',
    );
    if (!katakana) throw new Error("missing katakana radio");
    katakana.checked = true;
    katakana.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");

    const dark = doc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect(doc.documentElement.dataset.theme).toBe("dark");
    expect(doc.querySelector<HTMLElement>("#preview")?.dataset.theme).toBe("dark");
  });

  it("shows color values and resets saved settings to defaults", async () => {
    const doc = parseOptionsPage();
    await initAppearanceForm(doc, createAppearanceStore(fakeBrowser.storage.local));

    const lightColor = doc.querySelector<HTMLInputElement>("#light-color");
    if (!lightColor) throw new Error("missing light color input");
    lightColor.value = "#123456";
    lightColor.dispatchEvent(new Event("input", { bubbles: true }));
    expect(doc.querySelector("#light-color-value")?.textContent).toBe("#123456");
    lightColor.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      ...DEFAULT_APPEARANCE,
      lightColor: "#123456",
      version: APPEARANCE_VERSION,
    });

    const compact = doc.querySelector<HTMLInputElement>(
      'input[name="readingStyle"][value="compact"]',
    );
    if (!compact) throw new Error("missing compact reading style radio");
    compact.checked = true;
    compact.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      ...DEFAULT_APPEARANCE,
      lightColor: "#123456",
      readingStyle: "compact",
      readingGap: "balanced",
      version: APPEARANCE_VERSION,
    });

    const reset = doc.querySelector<HTMLButtonElement>("#reset-defaults");
    if (!reset) throw new Error("missing reset button");
    reset.dispatchEvent(new Event("click", { bubbles: true }));
    await settle();

    expect((await fakeBrowser.storage.local.get(APPEARANCE_KEY))[APPEARANCE_KEY]).toEqual({
      ...DEFAULT_APPEARANCE,
      version: APPEARANCE_VERSION,
    });
    expect(doc.querySelector<HTMLInputElement>("#light-color")?.value).toBe("#0052a3");
    expect(doc.querySelector("#light-color-value")?.textContent).toBe("#0052a3");
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.checked,
    ).toBe(true);
    expect(doc.getElementById("preview")?.style.getPropertyValue(READING_SIZE_VAR)).toBe("0.62em");
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("じょうほう");
    expect(doc.getElementById("status")?.textContent).toBe("Defaults restored.");
  });

  it("falls back to each color default when a color input is missing", () => {
    const doc = parseOptionsPage();
    doc.querySelector("#light-color")?.remove();
    doc.querySelector("#dark-color")?.remove();
    const settings = readAppearanceForm(doc);
    expect(settings.lightColor).toBe(DEFAULT_APPEARANCE.lightColor);
    expect(settings.darkColor).toBe(DEFAULT_APPEARANCE.darkColor);
  });

  it("falls back to comfortable when reading style radios are missing", () => {
    const doc = parseOptionsPage();
    for (const radio of doc.querySelectorAll('input[name="readingStyle"]')) radio.remove();
    expect(readAppearanceForm(doc).readingStyle).toBe("comfortable");
  });

  it("falls back to the base tooltip placement when placement radios are missing", () => {
    const doc = parseOptionsPage();
    for (const radio of doc.querySelectorAll('input[name="tooltipPlacement"]')) radio.remove();
    expect(readAppearanceForm(doc).tooltipPlacement).toBe("near-word");
    expect(
      readAppearanceForm(doc, { ...DEFAULT_APPEARANCE, tooltipPlacement: "bottom-left" })
        .tooltipPlacement,
    ).toBe("bottom-left");
  });

  it("renders defaults and disables controls while saved settings load", async () => {
    let resolveLoad!: (value: AppearanceSettings) => void;
    const store: AppearanceStore = {
      get: () =>
        new Promise<AppearanceSettings>((resolve) => {
          resolveLoad = resolve;
        }),
      save: async (settings) => settings,
    };
    const doc = parseOptionsPage();
    const pending = initAppearanceForm(doc, store);

    expect(doc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.checked,
    ).toBe(true);
    expect(
      doc.querySelector<HTMLInputElement>('input[name="readingStyle"][value="comfortable"]')
        ?.disabled,
    ).toBe(true);
    expect(doc.querySelector<HTMLInputElement>('input[value="light"]')?.disabled).toBe(true);
    expect(doc.querySelector<HTMLButtonElement>("#reset-defaults")?.disabled).toBe(true);
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(false);

    resolveLoad({ ...DEFAULT_APPEARANCE, theme: "dark" });
    await pending;

    expect(doc.documentElement.classList.contains("theme-ready")).toBe(true);
    expect(doc.querySelector<HTMLInputElement>('input[value="dark"]')?.checked).toBe(true);
    expect(doc.querySelector<HTMLInputElement>('input[value="dark"]')?.disabled).toBe(false);
    expect(doc.documentElement.dataset.theme).toBe("dark");
  });

  it("shows a visible load error and retries loading saved settings", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    let attempts = 0;
    const store: AppearanceStore = {
      get: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("storage offline");
        return { ...DEFAULT_APPEARANCE, theme: "dark", readingScript: "katakana" };
      },
      save: async (settings) => settings,
    };
    const doc = parseOptionsPage();
    const initial = await initAppearanceForm(doc, store);

    expect(initial).toEqual(DEFAULT_APPEARANCE);
    expect(doc.documentElement.classList.contains("theme-ready")).toBe(true);
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.disabled).toBe(false);
    expect(doc.querySelector("#load-error")?.hasAttribute("hidden")).toBe(false);
    expect(doc.querySelector("#load-error")?.textContent).toContain(
      "Could not load saved settings",
    );

    const retry = doc.querySelector<HTMLButtonElement>("#retry-load");
    if (!retry) throw new Error("missing retry button");
    retry.dispatchEvent(new Event("click", { bubbles: true }));
    await settle();

    expect(attempts).toBe(2);
    expect(doc.querySelector("#load-error")?.hasAttribute("hidden")).toBe(true);
    expect(doc.querySelector<HTMLInputElement>('input[value="dark"]')?.checked).toBe(true);
    expect(doc.querySelector("#preview-reading")?.textContent).toBe("ジョウホウ");
  });

  it("restores the last saved values and announces an error when saving fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const store: AppearanceStore = {
      get: async () => ({ ...DEFAULT_APPEARANCE }),
      save: async () => {
        throw new Error("disk full");
      },
    };
    const doc = parseOptionsPage();
    await initAppearanceForm(doc, store);

    const dark = doc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();

    expect(doc.querySelector<HTMLInputElement>('input[value="light"]')?.checked).toBe(true);
    expect(doc.documentElement.dataset.theme).toBe("light");
    const status = doc.getElementById("status");
    expect(status?.textContent).toBe("Could not save settings. Previous settings restored.");
    expect(status?.dataset.state).toBe("error");
    expect(status?.getAttribute("role")).toBe("alert");
    expect(status?.getAttribute("aria-live")).toBe("assertive");
  });

  it("ignores stale save responses so newer changes stay visible", async () => {
    const resolvers: Array<(value: AppearanceSettings) => void> = [];
    const store: AppearanceStore = {
      get: async () => ({ ...DEFAULT_APPEARANCE }),
      save: () =>
        new Promise<AppearanceSettings>((resolve) => {
          resolvers.push(resolve);
        }),
    };
    const doc = parseOptionsPage();
    await initAppearanceForm(doc, store);

    const dark = doc.querySelector<HTMLInputElement>('input[value="dark"]');
    if (!dark) throw new Error("missing dark radio");
    dark.checked = true;
    dark.dispatchEvent(new Event("change", { bubbles: true }));
    const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
    if (!hoverOnly) throw new Error("missing hover-only checkbox");
    hoverOnly.checked = false;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    expect(resolvers.length).toBe(2);

    resolvers[0]?.({ ...DEFAULT_APPEARANCE, theme: "dark" });
    await settle();
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(false);
    expect(doc.getElementById("status")?.textContent).toBe("Saving…");

    resolvers[1]?.({ ...DEFAULT_APPEARANCE, theme: "dark", hoverOnly: false });
    await settle();
    expect(doc.querySelector<HTMLInputElement>("#hover-only")?.checked).toBe(false);
    expect(doc.getElementById("status")?.textContent).toBe("Saved.");
  });
});
