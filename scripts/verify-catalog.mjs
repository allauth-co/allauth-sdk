import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  archiveFiles, assertCatalogVersions, assertTagRetention, candidateTags, catalog, checkCurrentPackage,
  git, integrity, releaseTarget, root, verifyCandidate, verifyTag,
} from "./catalog.mjs";

const tags = git("tag", "--list").toString("utf8").trim().split("\n");
assertTagRetention(catalog.releases, tags);
const latest = assertCatalogVersions(catalog);
let candidates = new Set();
if (process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_EVENT_NAME === "pull_request") {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const base = event.pull_request.base.sha;
  assert.match(base, /^[a-f0-9]{40}$/);
  git("merge-base", "--is-ancestor", base, "HEAD");
  const prior = JSON.parse(git("show", `${base}:releases/catalog.json`).toString("utf8"));
  candidates = candidateTags(catalog, prior, tags);
}
assert.equal(catalog.reconstructedHistory, true);
assert.equal(catalog.sourceArchiveCatalog, "https://allauth.co/sdk/integrity.json");
assert.deepEqual(readdirSync(join(root, "packages")).sort(), Object.keys(latest).sort(), "Each package tree needs a current catalog entry.");
assert.deepEqual(catalog.releases.map((entry) => entry.filename).sort(), Object.keys(integrity).sort());
assert.deepEqual(readdirSync(join(root, "releases/archives")).sort(), Object.keys(integrity).sort());
assert.deepEqual(readdirSync(join(root, "releases/checksums")).sort(), Object.keys(integrity).map((name) => name + ".sha256").sort());
const canonicalRepository = "https://github.com/allauth-co/allauth-sdk";
const historicalRepository = "https://github.com/thegarty/allauth-sdk";
let fileCount = 0;
for (const entry of catalog.releases) {
  const target = releaseTarget(entry);
  assert.equal(entry.downloadUrl, `https://allauth.co/sdk/${entry.filename}`);
  const repository = target === "react" && entry.sourceUrl.startsWith(`${historicalRepository}/`) ? historicalRepository : canonicalRepository;
  assert.equal(entry.sourceUrl, `${repository}/tree/${entry.tag}/packages/${target}`);
  assert.equal(entry.githubReleaseUrl, `${repository}/releases/tag/${entry.tag}`);
  assert.ok(entry.summary && entry.notes.length && entry.provenance.length);
  if (entry.dateConfidence === "unknown" || entry.dateConfidence === "pending") assert.equal(entry.publishedAt, null);
  const files = archiveFiles(entry);
  if (candidates.has(entry.tag)) verifyCandidate(entry, files);
  else verifyTag(entry, files);
  fileCount += files.size;
  if (entry.version === latest[target]) checkCurrentPackage(join(root, "packages", target), files);
}
console.log(`Verified ${catalog.releases.length - candidates.size} tagged archives, ${candidates.size} untagged PR candidates, ${fileCount} source-file instances and ${Object.keys(latest).length} current SDK trees.`);
