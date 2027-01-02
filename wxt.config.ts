import { defineConfig } from "wxt";
import { fileURLToPath } from "node:url";
import { webAccessibleDictionaryAssetPaths } from "./modules/dictionary-assets";
import { replaceGlobalRootFallback } from "./modules/global-root-fallback";

export default defineConfig({
  srcDir: "src",
  imports: false,
  manifestVersion: 3,
  vite: () => ({
    plugins: [replaceGlobalRootFallback()],
    define: {
      global: "globalThis",
    },
    resolve: {
      alias: {
        path: fileURLToPath(new URL("./src/shims/path.ts", import.meta.url)),
      },
    },
  }),
  manifest: (env) => ({
    name: "Ygana",
    description: "Adds furigana above Japanese kanji on web pages.",
    permissions: ["storage", "tabs"],
    commands: {
      "toggle-site": {
        suggested_key: { default: "Alt+Shift+Y" },
        description: "Toggle Ygana on the current site",
      },
      "open-options": {
        suggested_key: { default: "Alt+Shift+O" },
        description: "Open Ygana options",
      },
    },
    action: {
      default_title: "Ygana",
      default_icon: {
        16: "icons/16.png",
        32: "icons/32.png",
        48: "icons/48.png",
        128: "icons/128.png",
      },
    },
    ...(env.browser === "firefox"
      ? {
          browser_specific_settings: {
            gecko: {
              id: "ygana@ygana.local",
              strict_min_version: "142.0",
              data_collection_permissions: {
                required: ["none"],
              },
            },
          },
        }
      : {}),
    web_accessible_resources: [
      {
        resources: ["dict/*", ...webAccessibleDictionaryAssetPaths],
        matches: ["<all_urls>"],
      },
    ],
  }),
});
