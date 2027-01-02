import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { findManifestErrors } from "./manifest-verifier.mjs";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const version = pkg.version;
const semver = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

if (typeof version !== "string" || !semver.test(version)) {
  console.error(`Invalid package.json version: ${String(version)}`);
  process.exit(1);
}

const outputDir = join(root, ".output");
const target = process.argv[2] ?? "firefox";
const chrome = target === "chrome";
if (!chrome && target !== "firefox") fail(`Unknown artifact target: ${target}`);
const extensionZip = join(
  outputDir,
  chrome ? `ygana-${version}-chrome.zip` : `ygana-${version}-firefox.zip`,
);
const sourcesZip = join(outputDir, `ygana-${version}-sources.zip`);
const signedXpi = join(outputDir, `ygana-${version}-firefox.xpi`);

const requiredArtifacts = chrome ? [extensionZip] : [extensionZip, sourcesZip];
for (const file of requiredArtifacts) {
  if (!existsSync(file)) {
    console.error(`Missing artifact: ${file}. Run task package${chrome ? ":chrome" : ""} first.`);
    process.exit(1);
  }
}

function unzipEntry(zipPath, entry) {
  try {
    return execFileSync("unzip", ["-p", zipPath, entry], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    console.error(`Could not read ${entry} from ${zipPath}. Is unzip installed?`);
    process.exit(1);
  }
}

function unzipBuffer(zipPath, entry) {
  try {
    return execFileSync("unzip", ["-p", zipPath, entry], {
      encoding: "buffer",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    console.error(`Could not read ${entry} from ${zipPath}. Is unzip installed?`);
    process.exit(1);
  }
}

function unzipList(zipPath) {
  return execFileSync("unzip", ["-Z1", zipPath], {
    encoding: "utf8",
  })
    .trim()
    .split("\n")
    .filter(Boolean);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

const manifest = JSON.parse(unzipEntry(extensionZip, "manifest.json"));
for (const error of findManifestErrors(manifest, version, chrome ? "chrome" : "firefox"))
  fail(error);

const extensionEntries = new Set(unzipList(extensionZip));
const manifestIconPaths = new Set();
for (const icons of [manifest.icons, manifest.action?.default_icon]) {
  if (icons && typeof icons === "object") {
    for (const value of Object.values(icons)) {
      if (typeof value === "string") manifestIconPaths.add(value);
    }
  }
}
for (const icon of manifest.action?.theme_icons ?? []) {
  if (typeof icon?.light === "string") manifestIconPaths.add(icon.light);
  if (typeof icon?.dark === "string") manifestIconPaths.add(icon.dark);
}
for (const icon of manifestIconPaths) {
  if (!extensionEntries.has(icon)) fail(`Extension zip is missing ${icon}`);
}
for (const required of [
  "manifest.json",
  "background.js",
  "content-scripts/content.js",
  "content-scripts/content.css",
  "options.html",
  "popup.html",
  "dict/base.dat.gz",
  "data/kanjidic2.json.gz",
  "data/KANJIDIC2-NOTICE.md",
  "data/jmdict.json.gz",
  "data/JMDICT-NOTICE.md",
]) {
  if (!extensionEntries.has(required)) fail(`Extension zip is missing ${required}`);
}

for (const entry of extensionEntries) {
  if (!entry.endsWith(".js")) continue;
  const source = unzipEntry(extensionZip, entry);
  if (/\bFunction\s*\(/.test(source) || /\beval\s*\(/.test(source)) {
    fail(`Bundled script ${entry} contains a Function constructor or eval call`);
  }
}

const dictionaryPayload = unzipBuffer(extensionZip, "data/kanjidic2.json.gz");
const dictionaryBudget = 2 * 1024 * 1024;
if (dictionaryPayload.length === 0) fail("Bundled kanji dictionary payload is empty");
if (dictionaryPayload.length > dictionaryBudget) {
  fail(
    `Bundled kanji dictionary payload is ${dictionaryPayload.length} bytes, exceeding the ${dictionaryBudget} byte budget`,
  );
}
const dictionaryNotice = unzipEntry(extensionZip, "data/KANJIDIC2-NOTICE.md");
for (const required of ["KANJIDIC2", "EDRDG", "CC BY-SA 4.0"]) {
  if (!dictionaryNotice.includes(required)) {
    fail(`Dictionary notice is missing ${required}`);
  }
}
const wordPayload = unzipBuffer(extensionZip, "data/jmdict.json.gz");
if (wordPayload.length === 0) fail("Bundled word dictionary payload is empty");
if (wordPayload.length > dictionaryBudget) {
  fail(
    `Bundled word dictionary payload is ${wordPayload.length} bytes, exceeding the ${dictionaryBudget} byte budget`,
  );
}
const wordNotice = unzipEntry(extensionZip, "data/JMDICT-NOTICE.md");
for (const required of ["JMdict", "EDRDG", "CC BY-SA 4.0"]) {
  if (!wordNotice.includes(required)) {
    fail(`Word dictionary notice is missing ${required}`);
  }
}

console.log(`Verified ${basename(extensionZip)} (manifest version ${manifest.version})`);
console.log(
  `Verified bundled kanji dictionary payload (${dictionaryPayload.length} bytes; budget ${dictionaryBudget} bytes)`,
);
console.log(
  `Verified bundled word dictionary payload (${wordPayload.length} bytes; budget ${dictionaryBudget} bytes)`,
);

if (chrome) {
  console.log("Verified Chrome manifest and runtime assets");
} else {
  const sourceManifest = JSON.parse(unzipEntry(sourcesZip, "package.json"));
  if (sourceManifest.version !== version) {
    fail(`Sources package.json version ${sourceManifest.version} does not match ${version}`);
  }

  const sourceEntries = new Set(unzipList(sourcesZip));
  for (const required of ["package.json", "LICENSE", "AGENTS.md", "src/entrypoints/content.ts"]) {
    if (!sourceEntries.has(required)) fail(`Sources zip is missing ${required}`);
  }

  const checksumFiles = [extensionZip, sourcesZip];
  if (existsSync(signedXpi)) checksumFiles.push(signedXpi);

  const checksumLines = checksumFiles.map((file) => {
    const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
    return `${hash}  ${basename(file)}`;
  });
  const checksumPath = join(outputDir, "SHA256SUMS");
  writeFileSync(checksumPath, `${checksumLines.join("\n")}\n`);

  console.log(`Verified ${basename(sourcesZip)}`);
  if (existsSync(signedXpi)) console.log(`Included ${basename(signedXpi)} in checksums`);
  console.log(`Wrote ${checksumPath}`);
  for (const line of checksumLines) console.log(line);
}
