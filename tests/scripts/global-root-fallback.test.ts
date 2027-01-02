import { describe, expect, it } from "vitest";
import { replaceGlobalRootFallback } from "../../modules/global-root-fallback";

describe("global root fallback build plugin", () => {
  const plugin = replaceGlobalRootFallback();

  it("replaces kuromoji's Function constructor fallback with globalThis", () => {
    for (const quote of ["'", '"', "`"]) {
      const input = `var root = Function(${quote}return this${quote})() || {};`;
      expect(plugin.transform(input, "node_modules/lodash/_root.js")).toEqual({
        code: "var root = globalThis || {};",
        map: null,
      });
    }
  });

  it("leaves other code untouched", () => {
    expect(plugin.transform("export const answer = 42;", "src/index.ts")).toBeNull();
    expect(plugin.transform("function root() { return this; }", "src/root.ts")).toBeNull();
  });
});
