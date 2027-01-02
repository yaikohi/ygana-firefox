interface TransformResult {
  code: string;
  map: null;
}

interface ViteTransformPlugin {
  name: string;
  enforce: "pre";
  transform(code: string, id: string): TransformResult | null;
}

const GLOBAL_ROOT_FALLBACK = /Function\(\s*(['"`])return this\1\s*\)\(\)/g;

export function replaceGlobalRootFallback(): ViteTransformPlugin {
  return {
    name: "ygana-global-root-fallback",
    enforce: "pre",
    transform(code, _id) {
      if (!code.includes("return this")) return null;
      const next = code.replace(GLOBAL_ROOT_FALLBACK, "globalThis");
      if (next === code) return null;
      return { code: next, map: null };
    },
  };
}
