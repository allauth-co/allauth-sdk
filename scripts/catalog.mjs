import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
export const root = fileURLToPath(new URL("../", import.meta.url));
export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const readJSON = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
export const git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 10 * 1024 * 1024 });
export const catalog = readJSON("releases/catalog.json");
export const integrity = readJSON("releases/integrity.json");
export function notesFor(entry) {
  const date = entry.publishedAt ? `Recorded SDK publication time: ${entry.publishedAt}.` : entry.dateConfidence === "pending" ? "This is a new SDK publication. GitHub release metadata records its exact publication time." : "The original SDK publication date was not retained. This release backfills an already-public archive; its Git import and GitHub publication dates are not original historical release dates.";
  return `${entry.summary}\n\n${entry.notes.map((note) => `- ${note}`).join("\n")}\n\n${date}\n\n[Exact SDK source](${entry.sourceUrl}) · [Public release record](${entry.changelogUrl})\n\nSHA-256: \`${entry.sha256}\`\n`;
}

const policy = readJSON("releases/source-allowlist.json");
const allowed = {
  react: new Set(policy.allowedPackagedFiles),
  js: new Set(policy.allowedPortableFiles.js),
  server: new Set(policy.allowedPortableFiles.server),
};
const stable = /^(?:(js|server)-)?v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/;

/** Retained releases implicitly belong to React. Every other package has a distinct tag prefix. */
export function releaseTarget(entry) {
  const match = stable.exec(entry.tag);
  assert.ok(match, "A stable AllAuth SDK tag is required.");
  const target = match[1] ?? "react";
  assert.equal(entry.version, match[2], "Version and SDK tag must match.");
  assert.equal(entry.package === undefined ? "@allauth/react" : entry.package, `@allauth/${target}`, "Package and SDK tag must match.");
  return target;
}

export function entryForTag(tag) {
  assert.match(tag ?? "", stable, "A catalogued React, JavaScript or server SDK version tag is required.");
  const matches = catalog.releases.filter((entry) => entry.tag === tag);
  assert.equal(matches.length, 1, "The tag must occur exactly once in the reviewed release catalog.");
  releaseTarget(matches[0]);
  return matches[0];
}

export function assertTagRetention(entries, tags) {
  const catalogued = new Set(entries.map((entry) => entry.tag));
  assert.equal(catalogued.size, entries.length, "Duplicate SDK tags are forbidden.");
  for (const tag of tags.filter((name) => stable.test(name))) {
    assert.ok(catalogued.has(tag), `${tag}: a retained stable tag cannot be removed from the current catalog or integrity manifest.`);
  }
}

/** Check each published package independently, including catalogs predating portable packages. */
export function assertCatalogVersions(data) {
  assertTagRetention(data.releases, []);
  const latest = {};
  for (const entry of data.releases) {
    const target = releaseTarget(entry);
    if (!latest[target] || latest[target].localeCompare(entry.version, "en", { numeric: true }) < 0)
      latest[target] = entry.version;
  }
  assert.ok(latest.react, "The React SDK catalog must be retained.");
  assert.equal(data.latestVersion, latest.react, "The legacy latestVersion field must remain the React version.");
  assert.deepEqual(data.latestVersions ?? { react: data.latestVersion }, latest, "Latest versions must match the newest release of each SDK.");
  return latest;
}

/** Allow a reviewed PR to prepare new releases before tagging, preserving all base records and tags. */
export function candidateTags(data, base, tags) {
  const latest = assertCatalogVersions(data);
  assertCatalogVersions(base);
  const present = new Set(tags);
  for (const prior of base.releases) {
    assert.ok(present.has(prior.tag), `${prior.tag}: the PR base release tag is missing.`);
    assert.deepEqual(data.releases.find((entry) => entry.tag === prior.tag), prior, `${prior.tag}: existing releases must remain unchanged.`);
  }
  const candidates = new Set();
  for (const entry of data.releases) {
    if (present.has(entry.tag)) continue;
    assert.equal(latest[releaseTarget(entry)], entry.version, "Only the newest version can be an untagged candidate.");
    assert.equal(entry.dateConfidence, "pending");
    assert.equal(entry.publishedAt, null);
    candidates.add(entry.tag);
  }
  return candidates;
}

const packageDirectories = {
  react: [],
  js: ["dist/", "src/", "src/sdk/", "src/sdk-js/"],
  server: ["dist/", "src/", "src/sdk/", "src/sdk-server/"],
};

/** Inspect archive entries as bytes, without extracting untrusted paths to disk. */
export function readArchive(path, target) {
  const listing = (flags) => execFileSync("tar", [flags, path], { encoding: "utf8" }).trimEnd().split("\n");
  const paths = listing("-tzf");
  const details = listing("-tvzf");
  assert.equal(paths.length, details.length, "Tar directory listing is ambiguous.");
  const result = new Map();
  for (const [index, pathName] of paths.entries()) {
    assert.ok(pathName.startsWith("package/"), "Archive entries must stay under package/.");
    const name = pathName.slice("package/".length);
    const kind = details[index][0];
    if (kind === "d" && (!name || packageDirectories[target].includes(name))) continue;
    assert.equal(kind, "-", "Only regular files and approved directories are allowed in archives.");
    assert.ok(allowed[target].has(name), `${target}: unapproved packaged path ${name}`);
    assert.ok(!result.has(name), "Duplicate archive paths are forbidden.");
    result.set(name, execFileSync("tar", ["-xOzf", path, pathName], { maxBuffer: 5 * 1024 * 1024 }));
  }
  return result;
}

export function archiveFiles(entry) {
  const target = releaseTarget(entry);
  assert.equal(entry.filename, `allauth-${target}-${entry.version}.tgz`);
  assert.equal(entry.archivePath, `releases/archives/${entry.filename}`);
  assert.equal(entry.checksumPath, `releases/checksums/${entry.filename}.sha256`);
  const path = join(root, entry.archivePath);
  assert.ok(lstatSync(path).isFile() && lstatSync(join(root, entry.checksumPath)).isFile(), "Regular archive and checksum files are required.");
  assert.equal(sha256(readFileSync(path)), entry.sha256, `${entry.tag}: archive checksum differs`);
  assert.equal(integrity[entry.filename], entry.sha256, `${entry.tag}: root integrity manifest differs`);
  assert.equal(readFileSync(join(root, entry.checksumPath), "utf8"), `${entry.sha256}  ${entry.filename}\n`);
  const result = readArchive(path, target);
  assert.deepEqual([...result.keys()].sort(), entry.sourceFiles.map((file) => file.path).sort());
  if (target !== "react") {
    for (const name of ["README.md", "dist/index.js", "dist/index.d.ts", `src/sdk-${target}/index.ts`])
      assert.ok(result.get(name)?.length, `${entry.tag}: missing portable SDK file ${name}`);
  }
  for (const file of entry.sourceFiles) {
    const bytes = result.get(file.path);
    assert.equal(bytes.length, file.bytes);
    assert.equal(sha256(bytes), file.sha256, `${entry.tag}: source checksum differs for ${file.path}`);
  }
  const manifest = JSON.parse(result.get("package.json").toString("utf8"));
  assert.equal(manifest.name, `@allauth/${target}`);
  assert.equal(manifest.version, entry.version);
  assert.equal(manifest.private, true, "npm publishing remains disabled pending a separate policy decision.");
  assert.equal(entry.packagePrivate, true);
  assert.equal(manifest.license ?? null, entry.sdkLicense);
  return result;
}

/** Verify the complete, recursive package directory, ignoring only local dependency installs. */
export function checkCurrentPackage(directory, files) {
  assert.ok(lstatSync(directory).isDirectory(), "Expected an SDK package directory.");
  const paths = [];
  function visit(prefix) {
    for (const item of readdirSync(join(directory, prefix), { withFileTypes: true })) {
      if (!prefix && item.name === "node_modules" && item.isDirectory()) continue;
      const name = prefix + item.name;
      if (item.isDirectory()) {
        assert.ok([...files.keys()].some((file) => file.startsWith(name + "/")), `Unexpected source directory ${name}`);
        visit(name + "/");
      } else {
        assert.ok(item.isFile(), `Expected a regular file at ${name}`);
        paths.push(name);
      }
    }
  }
  visit("");
  assert.deepEqual(paths.sort(), [...files.keys()].sort(), `${directory}: current SDK file inventory differs`);
  for (const [name, bytes] of files)
    assert.equal(sha256(readFileSync(join(directory, name))), sha256(bytes), `${directory}: source bytes differ for ${name}`);
}

function verifySnapshot(entry, files, ref) {
  const source = `packages/${releaseTarget(entry)}`;
  const taggedIntegrity = JSON.parse(git("show", `${ref}:releases/integrity.json`).toString("utf8"));
  assert.equal(taggedIntegrity[entry.filename], entry.sha256, `${entry.tag}: an existing tagged archive hash cannot be rewritten`);
  const tree = git("ls-tree", "-r", "-z", ref, "--", source).toString("utf8").split("\0").filter(Boolean);
  const names = tree.map((record) => {
    assert.match(record, /^100(?:644|755) blob [a-f0-9]+\t/, "Tagged packages may contain regular files only.");
    return record.slice(record.indexOf("\t") + 1 + source.length + 1);
  });
  assert.deepEqual(names.sort(), [...files.keys()].sort(), `${entry.tag}: source file inventory differs`);
  for (const [name, bytes] of files)
    assert.equal(sha256(git("show", `${ref}:${source}/${name}`)), sha256(bytes), `${entry.tag}: source bytes differ for ${name}`);
  assert.equal(sha256(git("show", `${ref}:${entry.archivePath}`)), entry.sha256, `${entry.tag}: archived bytes differ`);
  assert.equal(git("show", `${ref}:${entry.checksumPath}`).toString("utf8"), `${entry.sha256}  ${entry.filename}\n`);
  return files;
}

export function verifyTag(entry, files = archiveFiles(entry)) {
  releaseTarget(entry);
  return verifySnapshot(entry, files, `refs/tags/${entry.tag}`);
}

/** Only pull-request CI may compare newly prepared artifacts with its checked-out commit. */
export function verifyCandidate(entry, files) {
  assert.equal(process.env.GITHUB_ACTIONS, "true");
  assert.equal(process.env.GITHUB_EVENT_NAME, "pull_request");
  return verifySnapshot(entry, files, "HEAD");
}
