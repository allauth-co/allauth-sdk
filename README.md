# AllAuth SDK

AllAuth SDKs for React, Next.js, browser JavaScript and Fetch-compatible servers. The hosted AllAuth platform backend and its configuration are maintained separately.

## Choose an SDK

| Integration | Package | Verified archive |
| --- | --- | --- |
| [React and Next.js](packages/react/README.md) | `@allauth/react` | [2.3.0](releases/archives/allauth-react-2.3.0.tgz) |
| [Browser JavaScript](packages/js/README.md) | `@allauth/js` | [1.2.0](releases/archives/allauth-js-1.2.0.tgz) |
| [Server TypeScript](packages/server/README.md) | `@allauth/server` | [1.2.0](releases/archives/allauth-server-1.2.0.tgz) |

Install each package where it runs. Keep the project secret on the server. To use the browser client without React, mount the server proxy at `/api/allauth/*` and call `createAllAuthClient()` in the browser. The [checksums](releases/checksums) cover each version separately.

## Install React and Next.js

```sh
pnpm add https://allauth.co/sdk/allauth-react-2.3.0.tgz lucide-react@0.575.0
```

Use compatible React and React DOM versions from the SDK's [peer dependency ranges](packages/react/package.json), and import `@allauth/react/styles.css`. Next.js is needed only for the Next.js adapter.

See the exact packaged [integration guide](packages/react/README.md), [repository docs](docs/README.md), [changelog](CHANGELOG.md), and [GitHub releases](https://github.com/allauth-co/allauth-sdk/releases). Each release provides its original `.tgz` and a SHA-256 checksum. Canonical downloads remain at [allauth.co/sdk](https://allauth.co/sdk).

SDK 2.0.0 uses an AllAuth client and first-party UI with no Better Auth package dependencies. Existing portable components keep their imports and signed proxy configuration. If you use the v1 registry adapter or custom client internals, follow the [v2 UI upgrade guide](packages/react/UI_UPGRADE.md). Earlier archives remain available for existing applications.

SDK 1.4.7 centers the chevron in the compact organization switcher. Update the pinned SDK and rebuild the application to receive the visual fix. Existing configuration works as before.

SDK 1.4.6 adds opt-in in-app authenticator/backup-code verification for the shared AllAuth broker. Use the matching portable SignIn component and brokerTwoFactor server option; hosted MFA remains the default for existing integrations. A short completion redirect and any required native consent remain part of sign-in.

SDK 1.4.5 adds opt-in isolated application support with safe native actor context and an exact main-app return destination. It requires matching explicitly enabled service configuration and host permission checks; ordinary console support and sign-in remain compatible.

SDK 1.4.4 forwards AllAuth's `Retry-After` through the Next.js proxy while preserving status, JSON error codes and scoped cookies. AllAuth's service-side session-check resilience fix works with older SDKs; upgrading enables the response header to reach browsers through existing application proxies. No automatic retry or customer dependency upgrade is introduced.

## Source and history

Each package directory matches the files in its current verified archive. Tags `v1.0.0` through `v1.4.3` reconstruct 16 already-public archive snapshots. The supplementary v1.0.0 import is an orphan commit; the initial 15 tags were not rewritten. These Git commits and tags were imported on 2026-10-30; their dates are not original historical release dates. Historical publication dates remain unknown where the catalog says so. Packaged READMEs, including working-candidate wording, are preserved exactly. See [provenance](PROVENANCE.md) and the [release catalog](releases/catalog.json).

## Development

Tooling uses Node.js 22.22.3 and pnpm 11.1.1.

```sh
pnpm install --frozen-lockfile
pnpm check
```

Checks cover archive hashes, exact tagged source trees, source disclosure checks, actual native-client request invalidation behavior, and TypeScript. The regression check uses synthetic data and a local fetch stub; it needs no AllAuth account or service credentials.

## Releasing

Follow [RELEASING.md](RELEASING.md). A version tag runs checks, creates a draft GitHub release, attaches and verifies the immutable archive and checksum, then publishes. Existing published releases are verified without replacing their assets. CI uses GitHub's repository token and requires no hosted AllAuth backend secrets.

## License status

The imported SDK archives have no explicit SDK license declaration or LICENSE file. This repository does not add a license or grant new rights. Dependency licenses and third-party terms remain separate. Package manifests retain `private: true`; npm publishing and namespace ownership have not been established.
