import {
  DEFAULT_APPEARANCE,
  isReadingGap,
  isReadingScript,
  isReadingStyle,
  isThemePreference,
  isTooltipPlacement,
  isValidThemeColor,
  resolveFuriganaBackground,
  resolveFuriganaColor,
  toColorInputValue,
  type AppearanceSettings,
  type ReadingGap,
  type ReadingScript,
  type ReadingStyle,
  type ThemePreference,
  type TooltipPlacement,
} from "../core/appearance";
import { toHiragana, toKatakana } from "../core/kanji";
import type { AppearanceStore } from "./appearance-store";
import { setReadingStyleVariables } from "./reading-style";

const PREVIEW_READING = "じょうほう";

function queryElement<T extends Element>(doc: Document, selector: string): T {
  const element = doc.querySelector<T>(selector);
  if (!element) throw new Error(`missing options control: ${selector}`);
  return element;
}

function readTheme(doc: Document, fallback: ThemePreference): ThemePreference {
  const checked = doc.querySelector<HTMLInputElement>('input[name="theme"]:checked');
  return isThemePreference(checked?.value) ? checked.value : fallback;
}

function readReadingScript(doc: Document, fallback: ReadingScript): ReadingScript {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingScript"]')) {
    if (input.checked && isReadingScript(input.value)) return input.value;
  }
  return fallback;
}

function readReadingStyle(doc: Document, fallback: ReadingStyle): ReadingStyle {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingStyle"]')) {
    if (input.checked && isReadingStyle(input.value)) return input.value;
  }
  return fallback;
}

function readReadingGap(doc: Document, fallback: ReadingGap): ReadingGap {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingGap"]')) {
    if (input.checked && isReadingGap(input.value)) return input.value;
  }
  return fallback;
}

function readTooltipPlacement(doc: Document, fallback: TooltipPlacement): TooltipPlacement {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="tooltipPlacement"]')) {
    if (input.checked && isTooltipPlacement(input.value)) return input.value;
  }
  return fallback;
}

function readColor(doc: Document, selector: string, fallback: string): string {
  const input = doc.querySelector<HTMLInputElement>(selector);
  return input && isValidThemeColor(input.value) ? input.value : fallback;
}

function readCheckbox(doc: Document, selector: string, fallback: boolean): boolean {
  const input = doc.querySelector<HTMLInputElement>(selector);
  return input ? input.checked : fallback;
}

function updateColorValues(doc: Document, settings: AppearanceSettings): void {
  const lightOutput = doc.getElementById("light-color-value");
  const darkOutput = doc.getElementById("dark-color-value");
  if (lightOutput) lightOutput.textContent = toColorInputValue(settings.lightColor);
  if (darkOutput) darkOutput.textContent = toColorInputValue(settings.darkColor);
}

function updatePreview(doc: Document, settings: AppearanceSettings): void {
  const preview = doc.getElementById("preview");
  const reading = doc.getElementById("preview-reading");
  if (!preview || !reading) return;
  preview.dataset.theme = settings.theme;
  setReadingStyleVariables(preview.style, settings.readingStyle, settings.readingGap);
  reading.textContent =
    settings.readingScript === "katakana"
      ? toKatakana(PREVIEW_READING)
      : toHiragana(PREVIEW_READING);
  reading.style.color = resolveFuriganaColor(settings);
  reading.style.backgroundColor = resolveFuriganaBackground(settings);
}

function updateOptionsTheme(doc: Document, settings: AppearanceSettings): void {
  doc.documentElement.dataset.theme = settings.theme;
}

function updateDisplay(doc: Document, settings: AppearanceSettings): void {
  updateColorValues(doc, settings);
  updatePreview(doc, settings);
  updateOptionsTheme(doc, settings);
}

function setStatus(doc: Document, text: string, state: "pending" | "success" | "error"): void {
  const status = doc.getElementById("status");
  if (!status) return;
  status.textContent = "";
  status.dataset.state = state;
  if (state === "error") {
    status.setAttribute("role", "alert");
    status.setAttribute("aria-live", "assertive");
  } else {
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
  }
  if (text) status.textContent = text;
}

function setFormDisabled(doc: Document, disabled: boolean): void {
  const form = queryElement<HTMLFormElement>(doc, "#appearance-form");
  for (const control of form.querySelectorAll<HTMLInputElement | HTMLButtonElement>(
    "input, button",
  )) {
    control.disabled = disabled;
  }
}

export function readAppearanceForm(
  doc: Document,
  base: AppearanceSettings = DEFAULT_APPEARANCE,
): AppearanceSettings {
  return {
    theme: readTheme(doc, base.theme),
    lightColor: readColor(doc, "#light-color", base.lightColor),
    darkColor: readColor(doc, "#dark-color", base.darkColor),
    readingScript: readReadingScript(doc, base.readingScript),
    readingStyle: readReadingStyle(doc, base.readingStyle),
    readingGap: readReadingGap(doc, base.readingGap),
    hoverOnly: readCheckbox(doc, "#hover-only", base.hoverOnly),
    showIndividualKanji: readCheckbox(doc, "#show-individual-kanji", base.showIndividualKanji),
    tooltipPlacement: readTooltipPlacement(doc, base.tooltipPlacement),
  };
}

function fillAppearanceForm(doc: Document, settings: AppearanceSettings): void {
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="theme"]')) {
    input.checked = input.value === settings.theme;
  }
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingScript"]')) {
    input.checked = input.value === settings.readingScript;
  }
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingStyle"]')) {
    input.checked = input.value === settings.readingStyle;
  }
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="readingGap"]')) {
    input.checked = input.value === settings.readingGap;
  }
  for (const input of doc.querySelectorAll<HTMLInputElement>('input[name="tooltipPlacement"]')) {
    input.checked = input.value === settings.tooltipPlacement;
  }
  const lightColor = doc.querySelector<HTMLInputElement>("#light-color");
  if (lightColor) lightColor.value = toColorInputValue(settings.lightColor);
  const darkColor = doc.querySelector<HTMLInputElement>("#dark-color");
  if (darkColor) darkColor.value = toColorInputValue(settings.darkColor);
  const hoverOnly = doc.querySelector<HTMLInputElement>("#hover-only");
  if (hoverOnly) hoverOnly.checked = settings.hoverOnly;
  const showIndividualKanji = doc.querySelector<HTMLInputElement>("#show-individual-kanji");
  if (showIndividualKanji) showIndividualKanji.checked = settings.showIndividualKanji;
  updateDisplay(doc, settings);
}

export async function initAppearanceForm(
  doc: Document,
  store: AppearanceStore,
): Promise<AppearanceSettings> {
  const form = queryElement<HTMLFormElement>(doc, "#appearance-form");
  const resetButton = doc.querySelector<HTMLButtonElement>("#reset-defaults");
  const retryButton = queryElement<HTMLButtonElement>(doc, "#retry-load");
  const loadError = queryElement<HTMLElement>(doc, "#load-error");

  let lastSaved: AppearanceSettings = { ...DEFAULT_APPEARANCE };
  let ready = false;
  let saveGeneration = 0;

  const refreshDisplay = (): void => {
    updateDisplay(doc, readAppearanceForm(doc, lastSaved));
  };

  const save = (next: AppearanceSettings, successMessage: string): void => {
    const request = ++saveGeneration;
    setStatus(doc, "Saving…", "pending");
    void store.save(next).then(
      (saved) => {
        if (request !== saveGeneration) return;
        lastSaved = saved;
        fillAppearanceForm(doc, saved);
        setStatus(doc, successMessage, "success");
      },
      (err: unknown) => {
        if (request !== saveGeneration) return;
        fillAppearanceForm(doc, lastSaved);
        setStatus(doc, "Could not save settings. Previous settings restored.", "error");
        console.warn("[ygana]", err);
      },
    );
  };

  form.addEventListener("input", () => {
    if (ready) refreshDisplay();
  });

  form.addEventListener("change", () => {
    if (!ready) return;
    refreshDisplay();
    save(readAppearanceForm(doc, lastSaved), "Saved.");
  });

  resetButton?.addEventListener("click", () => {
    if (!ready) return;
    const defaults = { ...DEFAULT_APPEARANCE };
    fillAppearanceForm(doc, defaults);
    save(defaults, "Defaults restored.");
  });

  const load = async (): Promise<void> => {
    setFormDisabled(doc, true);
    retryButton.disabled = true;
    loadError.hidden = true;
    try {
      const loaded = await store.get();
      lastSaved = loaded;
      fillAppearanceForm(doc, loaded);
    } catch (err: unknown) {
      lastSaved = { ...DEFAULT_APPEARANCE };
      fillAppearanceForm(doc, lastSaved);
      loadError.hidden = false;
      console.warn("[ygana]", err);
    } finally {
      ready = true;
      doc.documentElement.classList.add("theme-ready");
      setFormDisabled(doc, false);
      retryButton.disabled = false;
    }
  };

  retryButton.addEventListener("click", () => {
    void load();
  });

  fillAppearanceForm(doc, lastSaved);
  setStatus(doc, "", "success");

  await load();
  return lastSaved;
}
