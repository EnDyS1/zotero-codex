#!/usr/bin/env node

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [version, repository, tag, xpiPath] = process.argv.slice(2);
if (!version || !repository || !tag || !xpiPath) {
  throw new Error(
    "Usage: prepare-release.mjs <version> <owner/repository> <tag> <xpi-path>",
  );
}
if (tag !== `v${version}`) throw new Error(`Tag ${tag} does not match version ${version}`);
if (!/^[^/\s]+\/[^/\s]+$/u.test(repository)) {
  throw new Error("Repository must use the owner/name form");
}

const projectRoot = resolve(import.meta.dirname, "..");
const manifest = JSON.parse(readFileSync(resolve(projectRoot, "manifest.json"), "utf8"));
const packageJSON = JSON.parse(readFileSync(resolve(projectRoot, "package.json"), "utf8"));
if (manifest.version !== version || packageJSON.version !== version) {
  throw new Error("Tag, manifest.json, and package.json versions must match");
}
const zotero = manifest.applications.zotero;
const expectedFeed = `https://raw.githubusercontent.com/${repository}/main/updates.json`;
if (zotero.update_url !== expectedFeed) {
  throw new Error(`The plug-in update URL must point to this release repository: ${expectedFeed}`);
}

const xpi = readFileSync(resolve(projectRoot, xpiPath));
const digest = createHash("sha256").update(xpi).digest("hex");
const updatesPath = resolve(projectRoot, "updates.json");
const updates = JSON.parse(readFileSync(updatesPath, "utf8"));
const entries = updates.addons?.[zotero.id]?.updates;
if (!Array.isArray(entries)) {
  throw new Error("updates.json does not contain the Zotero add-on entry");
}

entries[0] = {
  ...entries[0],
  version,
  update_link: `https://github.com/${repository}/releases/download/${tag}/zotero-codex-sidebar-${version}.xpi`,
  update_hash: `sha256:${digest}`,
  applications: {
    zotero: {
      strict_min_version: zotero.strict_min_version,
      strict_max_version: zotero.strict_max_version,
    },
  },
};
writeFileSync(updatesPath, `${JSON.stringify(updates, null, 2)}\n`);

console.log(`Prepared Zotero update manifest for ${version}`);
console.log(`SHA-256: ${digest}`);
