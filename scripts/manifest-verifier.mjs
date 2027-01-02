function sameArray(actual, expected) {
  return (
    Array.isArray(actual) &&
    actual.length === expected.length &&
    actual.every((value, index) => value === expected[index])
  );
}

export function findManifestErrors(manifest, version, browser = "firefox") {
  const errors = [];
  if (!manifest || typeof manifest !== "object") {
    return ["manifest.json is not a JSON object"];
  }
  if (manifest.manifest_version !== 3) errors.push("manifest.json is not Manifest V3");
  if (manifest.name !== "Ygana") errors.push(`Unexpected manifest name: ${manifest.name}`);
  if (manifest.version !== version) {
    errors.push(`Manifest version ${manifest.version} does not match package version ${version}`);
  }

  if (browser === "chrome") {
    if (manifest.browser_specific_settings !== undefined) {
      errors.push("Chrome manifest must not contain browser_specific_settings");
    }
    if (manifest.background?.service_worker !== "background.js") {
      errors.push("Chrome manifest background service worker must be background.js");
    }
    if (manifest.background?.scripts !== undefined) {
      errors.push("Chrome manifest background must not contain scripts");
    }
  } else {
    const gecko = manifest.browser_specific_settings?.gecko;
    if (gecko?.id !== "ygana@ygana.local")
      errors.push("Unexpected Gecko extension id in manifest.json");
    if (gecko?.strict_min_version !== "142.0") {
      errors.push(`Unexpected Gecko strict_min_version: ${gecko?.strict_min_version}`);
    }
    if (!sameArray(gecko?.data_collection_permissions?.required, ["none"])) {
      errors.push('Manifest data_collection_permissions.required must be exactly ["none"]');
    }
    if (!sameArray(manifest.background?.scripts, ["background.js"])) {
      errors.push("Manifest background script must be background.js");
    }
  }
  if (!sameArray(manifest.permissions, ["storage", "tabs"])) {
    errors.push(`Unexpected manifest permissions: ${JSON.stringify(manifest.permissions)}`);
  }
  if (manifest.options_ui?.page !== "options.html") {
    errors.push(`Unexpected options_ui.page: ${manifest.options_ui?.page}`);
  }
  if (manifest.options_ui?.open_in_tab !== true) {
    errors.push("Manifest options_ui.open_in_tab must be true");
  }
  if (manifest.action?.default_popup !== "popup.html") {
    errors.push(`Unexpected action.default_popup: ${manifest.action?.default_popup}`);
  }

  const iconSizes = [16, 32, 48, 128];
  for (const size of iconSizes) {
    const expected = `icons/${size}.png`;
    if (manifest.icons?.[size] !== expected) {
      errors.push(`Unexpected manifest icons.${size}: ${manifest.icons?.[size]}`);
    }
    if (manifest.action?.default_icon?.[size] !== expected) {
      errors.push(
        `Unexpected action.default_icon.${size}: ${manifest.action?.default_icon?.[size]}`,
      );
    }
  }
  if (browser === "firefox") {
    const themeIcons = manifest.action?.theme_icons;
    if (!Array.isArray(themeIcons)) {
      errors.push("Manifest action.theme_icons must list light and dark icons");
    } else {
      for (const size of iconSizes) {
        const entry = themeIcons.find((icon) => icon?.size === size);
        const light = `icons/light-${size}.png`;
        const dark = `icons/dark-${size}.png`;
        if (entry?.light !== light || entry?.dark !== dark) {
          errors.push(`Manifest action.theme_icons is missing ${light} and ${dark}`);
        }
      }
      if (themeIcons.length !== iconSizes.length) {
        errors.push(`Unexpected action.theme_icons entries: ${JSON.stringify(themeIcons)}`);
      }
    }
  } else if (manifest.action?.theme_icons !== undefined) {
    errors.push("Chrome manifest must not contain action.theme_icons");
  }

  const expectedCommands = {
    "toggle-site": {
      suggested_key: { default: "Alt+Shift+Y" },
      description: "Toggle Ygana on the current site",
    },
    "open-options": {
      suggested_key: { default: "Alt+Shift+O" },
      description: "Open Ygana options",
    },
  };
  const commands = manifest.commands;
  if (!commands || typeof commands !== "object" || Array.isArray(commands)) {
    errors.push("Manifest commands must declare toggle-site and open-options");
  } else {
    for (const [name, expected] of Object.entries(expectedCommands)) {
      const command = commands[name];
      if (!command || typeof command !== "object") {
        errors.push(`Manifest commands is missing ${name}`);
        continue;
      }
      if (command.suggested_key?.default !== expected.suggested_key.default) {
        errors.push(
          `Unexpected manifest command ${name} default shortcut: ${command.suggested_key?.default}`,
        );
      }
      if (command.description !== expected.description) {
        errors.push(`Unexpected manifest command ${name} description: ${command.description}`);
      }
    }
    for (const name of Object.keys(commands)) {
      if (!(name in expectedCommands)) {
        errors.push(`Manifest commands has unexpected command ${name}`);
      }
    }
  }

  const contentScripts = Array.isArray(manifest.content_scripts) ? manifest.content_scripts : [];
  const hasContentScript = contentScripts.some(
    (script) =>
      script &&
      Array.isArray(script.matches) &&
      script.matches.includes("<all_urls>") &&
      script.run_at === "document_idle" &&
      Array.isArray(script.js) &&
      script.js.includes("content-scripts/content.js") &&
      Array.isArray(script.css) &&
      script.css.includes("content-scripts/content.css"),
  );
  if (!hasContentScript) {
    errors.push(
      "Manifest content script must match <all_urls> at document_idle with content-scripts/content.js and content-scripts/content.css",
    );
  }

  if (manifest.web_accessible_resources !== undefined) {
    errors.push("Manifest must not contain web_accessible_resources");
  }

  return errors;
}
