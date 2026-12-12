import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { isLatestReact } from "../scripts/publish-release.mjs";
import {
  assertCatalogVersions, assertTagRetention, candidateTags, checkCurrentPackage, entryForTag,
  readArchive, readJSON, releaseTarget, root, sha256, verifyTag,
} from "../scripts/catalog.mjs";

const react = { version: "1.0.0", tag: "v1.0.0" };
const js = { ...react, package: "@allauth/js", tag: "js-v1.0.0", dateConfidence: "pending", publishedAt: null };
const server = { ...js, package: "@allauth/server", tag: "server-v1.0.0" };
const legacy = { latestVersion: "1.0.0", releases: [react] };
const combined = {
  ...legacy,
  latestVersions: { react: "1.0.0", js: "1.0.0", server: "1.0.0" },
  releases: [react, js, server],
};

test("same-version releases have separate package identities and stable tags", () => {
  assert.equal(releaseTarget(react), "react");
  assert.equal(releaseTarget(js), "js");
  assert.equal(releaseTarget(server), "server");
  assert.equal(isLatestReact(react, combined), true);
  assert.equal(isLatestReact(js, combined), false);
  assert.equal(isLatestReact(server, combined), false);
  for (const invalid of [
    { ...js, package: "@allauth/react" }, { ...server, tag: js.tag }, { ...react, package: null },
    { ...react, version: "01.0.0", tag: "v01.0.0" }, { ...react, tag: "v1.0.0-beta" },
    { ...react, package: "@allauth/unknown" }, { ...react, tag: "../v1.0.0" },
  ]) assert.throws(() => releaseTarget(invalid));
  assert.equal(entryForTag(react.tag).version, "1.0.0");
  assert.throws(() => entryForTag("server-v../v1.0.0"));
  assert.throws(() => assertTagRetention([react], [react.tag, js.tag]));
  assert.throws(() => assertTagRetention([react], [react.tag, server.tag]));
});

test("catalog latest versions are independent, unique and preserve the historical React field", () => {
  assertCatalogVersions(legacy);
  assertCatalogVersions(combined);
  for (const invalid of [
    { ...combined, latestVersion: "2.0.0" },
    { ...combined, latestVersions: { react: "1.0.0", js: "1.0.0" } },
    { ...combined, releases: [...combined.releases, js] },
    { ...combined, releases: [...combined.releases, { ...js, version: "1.10.0", tag: "js-v1.10.0" }] },
  ]) assert.throws(() => assertCatalogVersions(invalid));
});

test("PR candidates cannot bypass existing tags, rewrite prior entries or insert an untagged historical release", () => {
  assert.deepEqual([...candidateTags(combined, legacy, [react.tag])].sort(), [js.tag, server.tag]);
  assert.deepEqual([...candidateTags(combined, legacy, [react.tag, js.tag])], [server.tag]);
  assert.throws(() => candidateTags(combined, legacy, []));
  assert.throws(() => candidateTags(combined, { ...legacy, releases: [{ ...react, sha256: "old" }] }, [react.tag]));
  assert.throws(() => candidateTags(combined, { ...combined, releases: [react, js] }, [react.tag]));
  assert.throws(() => candidateTags({ ...combined, releases: [react, { ...js, dateConfidence: "unknown" }, server] }, legacy, [react.tag]));
  assert.throws(() => candidateTags({ ...combined, releases: [...combined.releases, { ...js, version: "0.9.0", tag: "js-v0.9.0" }] }, legacy, [react.tag]));
});

function temporary(t) {
  const directory = mkdtempSync(join(tmpdir(), "allauth-source-check-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

test("archive allowlists isolate nested sources, reject arbitrary paths and disallow symbolic links", (t) => {
  const dir = temporary(t);
  const archive = join(dir, "fixture.tgz");
  const make = (name, link = false) => {
    const file = join(dir, "package", name);
    mkdirSync(dirname(file), { recursive: true });
    if (link) symlinkSync("index.js", file);
    else writeFileSync(file, "fixture");
    execFileSync("tar", ["-czf", archive, "-C", dir, `package/${name}`]);
  };
  make("src/sdk-js/index.ts");
  assert.equal(readArchive(archive, "js").get("src/sdk-js/index.ts").toString(), "fixture");
  assert.throws(() => readArchive(archive, "server"));
  assert.throws(() => readArchive(archive, "react"));
  make("src/sdk/unknown.ts");
  assert.throws(() => readArchive(archive, "js"));
  make("src/sdk/inner/client-core.ts");
  assert.throws(() => readArchive(archive, "js"));
  make("dist/index.d.ts", true);
  assert.throws(() => readArchive(archive, "server"));
});

test("complete JavaScript and server archives validate independently at the same version", async (t) => {
  const dir = temporary(t);
  for (const subdir of ["scripts", "releases/archives", "releases/checksums"])
    mkdirSync(join(dir, subdir), { recursive: true });
  for (const file of ["scripts/catalog.mjs", "releases/source-allowlist.json"])
    copyFileSync(join(root, file), join(dir, file));
  const policy = readJSON("releases/source-allowlist.json");
  const releases = [js, server].map((entry) => {
    const target = releaseTarget(entry);
    const filename = `allauth-${target}-${entry.version}.tgz`;
    const archivePath = `releases/archives/${filename}`;
    const checksumPath = `releases/checksums/${filename}.sha256`;
    const staging = join(dir, target);
    const sourceFiles = policy.allowedPortableFiles[target].map((path) => {
      const file = join(staging, "package", path);
      const content = path === "package.json"
        ? JSON.stringify({ name: entry.package, private: true, version: entry.version })
        : `${target} fixture for ${path}`;
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, content);
      return { path, bytes: Buffer.byteLength(content), sha256: sha256(content) };
    });
    const archive = join(dir, archivePath);
    execFileSync("tar", ["-czf", archive, "-C", staging, "package"]);
    const digest = sha256(readFileSync(archive));
    writeFileSync(join(dir, checksumPath), `${digest}  ${filename}\n`);
    return { ...entry, packagePrivate: true, sdkLicense: null, filename, archivePath, checksumPath, sha256: digest, sourceFiles };
  });
  const integrity = Object.fromEntries(releases.map((entry) => [entry.filename, entry.sha256]));
  writeFileSync(join(dir, "releases/catalog.json"), JSON.stringify({ ...combined, releases }));
  writeFileSync(join(dir, "releases/integrity.json"), JSON.stringify(integrity));
  const { archiveFiles } = await import(pathToFileURL(join(dir, "scripts/catalog.mjs")));
  for (const entry of releases)
    checkCurrentPackage(join(dir, releaseTarget(entry), "package"), archiveFiles(entry));
  const [browser, backend] = releases;
  assert.throws(() => archiveFiles({ ...browser, archivePath: backend.archivePath }));
  assert.throws(() => archiveFiles({ ...browser, sha256: backend.sha256 }), /archive checksum/);
  assert.throws(() => archiveFiles({ ...backend, sourceFiles: browser.sourceFiles }));
});

test("package comparison checks all nested bytes, extra files and symlinks", (t) => {
  const dir = temporary(t);
  const file = "src/sdk-js/index.ts";
  const location = join(dir, file);
  const files = new Map([[file, Buffer.from("fixture")]]);
  mkdirSync(dirname(location), { recursive: true });
  writeFileSync(location, "fixture");
  checkCurrentPackage(dir, files);
  writeFileSync(location, "different");
  assert.throws(() => checkCurrentPackage(dir, files));
  writeFileSync(location, "fixture");
  writeFileSync(join(dir, "extra.ts"), "fixture");
  assert.throws(() => checkCurrentPackage(dir, files));
  symlinkSync("extra.ts", join(dir, "alias.ts"));
  assert.throws(() => checkCurrentPackage(dir, files), /regular file/);
});

test("the retained React tag is verified against its own package tree and immutable archive", () => {
  const prior = entryForTag(react.tag);
  const files = verifyTag(prior);
  assert.ok(files.has("package.json"));
  files.set("src/sdk-js/index.ts", Buffer.from("unreviewed"));
  assert.throws(() => verifyTag(prior, files), /inventory/);
});
