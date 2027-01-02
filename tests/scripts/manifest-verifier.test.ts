import { describe, expect, it } from "vitest";
import { findManifestErrors } from "../../scripts/manifest-verifier.mjs";

const validManifest = {
  manifest_version: 3,
  name: "Ygana",
  version: "0.1.0",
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
  browser_specific_settings: {
    gecko: {
      id: "ygana@ygana.local",
      strict_min_version: "142.0",
      data_collection_permissions: { required: ["none"] },
    },
  },
  background: { scripts: ["background.js"] },
  icons: { 16: "icons/16.png", 32: "icons/32.png", 48: "icons/48.png", 128: "icons/128.png" },
  action: {
    default_popup: "popup.html",
    default_icon: {
      16: "icons/16.png",
      32: "icons/32.png",
      48: "icons/48.png",
      128: "icons/128.png",
    },
    theme_icons: [
      { size: 16, light: "icons/light-16.png", dark: "icons/dark-16.png" },
      { size: 32, light: "icons/light-32.png", dark: "icons/dark-32.png" },
      { size: 48, light: "icons/light-48.png", dark: "icons/dark-48.png" },
      { size: 128, light: "icons/light-128.png", dark: "icons/dark-128.png" },
    ],
  },
  options_ui: { page: "options.html", open_in_tab: true },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      run_at: "document_idle",
      js: ["content-scripts/content.js"],
      css: ["content-scripts/content.css"],
    },
  ],
};

const validChromeManifest = {
  manifest_version: 3,
  name: "Ygana",
  version: "0.1.0",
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
  background: { service_worker: "background.js" },
  icons: { 16: "icons/16.png", 32: "icons/32.png", 48: "icons/48.png", 128: "icons/128.png" },
  action: {
    default_popup: "popup.html",
    default_icon: {
      16: "icons/16.png",
      32: "icons/32.png",
      48: "icons/48.png",
      128: "icons/128.png",
    },
  },
  options_ui: { page: "options.html", open_in_tab: true },
  content_scripts: [
    {
      matches: ["<all_urls>"],
      run_at: "document_idle",
      js: ["content-scripts/content.js"],
      css: ["content-scripts/content.css"],
    },
  ],
};

describe("manifest verifier", () => {
  it("accepts the expected Firefox manifest", () => {
    expect(findManifestErrors(validManifest, "0.1.0")).toEqual([]);
  });

  it("rejects manifest invariants drift", () => {
    const invalid = structuredClone(validManifest);
    invalid.version = "0.2.0";
    invalid.permissions = ["storage"];
    invalid.browser_specific_settings.gecko.strict_min_version = "140.0";
    invalid.browser_specific_settings.gecko.data_collection_permissions.required = ["none", "tabs"];
    invalid.options_ui.open_in_tab = false;
    invalid.action.default_popup = "options.html";
    invalid.icons[16] = "icons/wrong-16.png";
    invalid.action.default_icon[16] = "icons/wrong-16.png";
    invalid.action.theme_icons = [];
    invalid.content_scripts[0]!.run_at = "document_end";
    invalid.commands["toggle-site"].suggested_key.default = "Alt+Shift+X";
    invalid.commands["open-options"].description = "Wrong";
    const errors = findManifestErrors(invalid, "0.1.0");
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Manifest version 0.2.0"),
        expect.stringContaining("permissions"),
        expect.stringContaining("strict_min_version"),
        expect.stringContaining("data_collection_permissions"),
        expect.stringContaining("open_in_tab"),
        expect.stringContaining("default_popup"),
        expect.stringContaining("icons.16"),
        expect.stringContaining("default_icon.16"),
        expect.stringContaining("theme_icons"),
        expect.stringContaining("content script"),
        expect.stringContaining("toggle-site"),
        expect.stringContaining("open-options"),
      ]),
    );
  });

  it("rejects missing, unexpected, or altered commands", () => {
    const invalid = {
      ...structuredClone(validManifest),
      commands: {
        ...structuredClone(validManifest.commands),
        "toggle-site": {
          ...structuredClone(validManifest.commands["toggle-site"]),
          suggested_key: { default: "Alt+Shift+X" },
        },
        extra: {
          description: "Extra",
          suggested_key: { default: "Alt+Shift+E" },
        },
      },
    };
    const errors = findManifestErrors(invalid, "0.1.0");
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("Unexpected manifest command toggle-site default shortcut"),
        expect.stringContaining("unexpected command extra"),
      ]),
    );

    const missing = {
      ...structuredClone(validManifest),
      commands: {
        "toggle-site": structuredClone(validManifest.commands["toggle-site"]),
      },
    };
    expect(findManifestErrors(missing, "0.1.0")).toEqual(
      expect.arrayContaining([expect.stringContaining("missing open-options")]),
    );
  });

  it("accepts the expected Chrome manifest", () => {
    expect(findManifestErrors(validChromeManifest, "0.1.0", "chrome")).toEqual([]);
  });

  it("rejects Gecko fields and non-service-worker background in Chrome", () => {
    const errors = findManifestErrors(
      {
        ...validChromeManifest,
        browser_specific_settings: validManifest.browser_specific_settings,
        background: { scripts: ["background.js"] },
        action: { ...validChromeManifest.action, theme_icons: validManifest.action.theme_icons },
      },
      "0.1.0",
      "chrome",
    );
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining("browser_specific_settings"),
        expect.stringContaining("service worker"),
        expect.stringContaining("must not contain scripts"),
        expect.stringContaining("theme_icons"),
      ]),
    );
  });

  it("rejects web_accessible_resources", () => {
    const invalid = {
      ...structuredClone(validManifest),
      web_accessible_resources: [
        {
          resources: ["dict/*", "data/kanjidic2.json.gz", "data/jmdict.json.gz"],
          matches: ["<all_urls>"],
        },
      ],
    };
    expect(findManifestErrors(invalid, "0.1.0")).toEqual(
      expect.arrayContaining([
        expect.stringContaining("must not contain web_accessible_resources"),
      ]),
    );
  });
});
