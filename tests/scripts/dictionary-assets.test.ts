import { describe, expect, it } from "vitest";
import { dictionaryAssetFiles, dictionaryAssetPaths } from "../../modules/dictionary-assets";

describe("dictionary assets", () => {
  it("copies payloads and notices", () => {
    expect(dictionaryAssetFiles).toEqual([
      "kanjidic2.json.gz",
      "KANJIDIC2-NOTICE.md",
      "jmdict.json.gz",
      "JMDICT-NOTICE.md",
    ]);
    expect(dictionaryAssetPaths).toEqual([
      "data/kanjidic2.json.gz",
      "data/KANJIDIC2-NOTICE.md",
      "data/jmdict.json.gz",
      "data/JMDICT-NOTICE.md",
    ]);
  });
});
