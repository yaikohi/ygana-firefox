import { describe, expect, it } from "vitest";
import { APPEARANCE_KEY, APPEARANCE_VERSION, DEFAULT_APPEARANCE } from "../../src/core/appearance";
import { createAppearanceStore } from "../../src/dom/appearance-store";
import type { StorageArea } from "../../src/dom/site-store";

function memoryStorage(initial: Record<string, unknown> = {}) {
  const data: Record<string, unknown> = { ...initial };
  const storage: StorageArea = {
    async get(key) {
      return { [key]: data[key] };
    },
    async set(items) {
      Object.assign(data, items);
    },
  };
  return { storage, data };
}

describe("appearance store", () => {
  it("returns defaults without writing storage when nothing is stored", async () => {
    const { storage, data } = memoryStorage();
    const store = createAppearanceStore(storage);

    expect(await store.get()).toEqual(DEFAULT_APPEARANCE);
    expect(data).toEqual({});
  });

  it("saves and reloads appearance settings", async () => {
    const { storage, data } = memoryStorage();
    const store = createAppearanceStore(storage);
    const settings = {
      theme: "dark" as const,
      lightColor: "#112233",
      darkColor: "#aabbcc",
      readingScript: "katakana" as const,
      readingStyle: "large" as const,
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: true,
      tooltipPlacement: "bottom-left" as const,
    };

    expect(await store.save(settings)).toEqual(settings);
    expect(data[APPEARANCE_KEY]).toEqual({ ...settings, version: APPEARANCE_VERSION });
    expect(await createAppearanceStore(storage).get()).toEqual(settings);
  });

  it("normalizes invalid stored values to defaults", async () => {
    const { storage } = memoryStorage({
      [APPEARANCE_KEY]: {
        theme: "bad",
        lightColor: "not-a-color",
        darkColor: "#12345",
        readingScript: "romaji",
        hoverOnly: "true",
      },
    });
    const store = createAppearanceStore(storage);

    expect(await store.get()).toEqual(DEFAULT_APPEARANCE);
  });

  it("migrates legacy hover-only false to the new default until saved", async () => {
    const { storage, data } = memoryStorage({
      [APPEARANCE_KEY]: { hoverOnly: false },
    });
    const store = createAppearanceStore(storage);

    expect((await store.get()).hoverOnly).toBe(true);
    expect(data[APPEARANCE_KEY]).toEqual({ hoverOnly: false });
  });

  it("serializes concurrent saves so the last change wins", async () => {
    const { storage, data } = memoryStorage();
    const store = createAppearanceStore(storage);
    const first = {
      theme: "light" as const,
      lightColor: "#111111",
      darkColor: "#222222",
      readingScript: "hiragana" as const,
      readingStyle: "compact" as const,
      readingGap: "balanced" as const,
      hoverOnly: false,
      showIndividualKanji: true,
      tooltipPlacement: "near-word" as const,
    };
    const second = {
      theme: "dark" as const,
      lightColor: "#333333",
      darkColor: "#444444",
      readingScript: "katakana" as const,
      readingStyle: "comfortable" as const,
      readingGap: "balanced" as const,
      hoverOnly: true,
      showIndividualKanji: false,
      tooltipPlacement: "bottom-right" as const,
    };

    await Promise.all([store.save(first), store.save(second)]);

    expect(data[APPEARANCE_KEY]).toEqual({ ...second, version: APPEARANCE_VERSION });
  });
});
