# ORPHEUS Class production release skeleton

This directory covers the production Backend, Admin H5, reverse proxy, exact-commit artifact, activation, health verification, and code rollback skeleton.

It does not authorize deployment, production data access or mutation, account provisioning, Native upload, WeChat review submission, or publication. Legacy production data is not included in this release flow.

## Runtime contract

- Nginx is the only public listener and exposes the approved Admin and API HTTPS hosts.
- Node listens only on the production loopback application port.
- MongoDB uses an authenticated loopback connection and an explicitly declared transaction-capable replica-set topology.
- The release-specific runtime sentinel prevents a production artifact from falling back to a non-production mode. The production Backend refuses startup unless public registration and Guest access are disabled, the transition API gate is enabled, CORS is an exact production HTTPS allowlist, the release commit is exact, and the real WeChat provider is in preapproved-only mode.
- Admin email allowlisting is separate from Teacher WeChat identity authorization. Teacher login is authorized only after real-provider exchange and the production identity/bootstrap contract.
- Secrets and identity allowlists remain only in the protected production environment file. The templates, release artifact, health response, and deployment logs must not contain their values.

## Local checks

```bash
node backend/scripts/testProductionRuntimePolicy.js
node deploy/production/testDeploymentTemplates.js
bash -n deploy/production/build-backend-release.sh
bash -n deploy/production/activate-release.sh
```

Run the independent Backend, Admin H5, Native production profile, account/bootstrap, Workspace, first-use, minor-data, and classroom contracts before naming a release commit. These checks prove only their own local scope.

## Exact-commit artifact

After an independently authorized clean release commit exists:

```bash
deploy/production/build-backend-release.sh /absolute/protected/output
```

The builder requires a clean worktree and an output directory outside that worktree. It exports the exact committed frontend into a temporary clean directory, refuses committed runtime `.env*` files, installs from the exact lockfile under a minimal allowlisted process environment, and builds `frontend/build-prod` without consulting ignored worktree dependencies, local environment files or ambient `REACT_APP_*` values. It archives only the exact committed Backend plus the generated Admin H5 and its frontend lockfile, writes the exact commit into the payload and a release-specific non-secret environment file, rejects source maps, symlinked H5 output and runtime environment files, and emits the release archive SHA-256. It separately runs `npm ci` from the exact committed Backend lockfile under the same environment discipline on a trusted Linux host compatible with production, records OS, CPU architecture, glibc and Node module ABI, actually loads and exercises the native `bcrypt` binding, validates the installed production dependency tree, removes executable-link shims that the service does not use, rejects remaining links or special files, and emits a commit-bound dependency archive plus its own SHA-256. Neither artifact contains the protected production environment file. The Nginx template also refuses `.map` requests as defense in depth.

## Template rendering

Render every placeholder in the Nginx templates using separately verified production hostnames and certificate paths. Before certificate issuance, install only the rendered HTTP bootstrap vhost and validate it. After certificates exist, replace it with the rendered final vhost and validate again.

The systemd template must also be validated on the target host. The protected environment file must be a root-owned regular mode-600 file. The release-specific environment file is loaded after it, so activation and rollback both obtain `RELEASE_COMMIT` from the exact target of the shared release symlink without changing or displaying protected environment values.

## Server activation

The activation script requires:

1. The exact 40-character release commit.
2. The release archive and its independently transferred SHA-256.
3. The commit-bound Backend dependency archive produced by the trusted builder.
4. That dependency archive's independently transferred SHA-256.

Activation accepts archives only from root-owned, non-group/other-writable files and directories, pins open file descriptors before hashing, and reads those same descriptors through extraction to close path-replacement races. It verifies both archive digests; rejects non-canonical, unsafe, normalized-duplicate, linked, special, runtime-environment, or unexpected dependency members; verifies both embedded commit identities, Backend entrypoint, both package locks, Admin H5 entrypoint, protected environment file, dependency lock match, and exact Linux/CPU/glibc/Node-ABI compatibility with `/usr/bin/node`; and loads `bcrypt` as the non-root service account before activation. It then creates a root-owned, non-writable release directory whose files remain readable by the application and Nginx, adds only the digest-bound Backend dependency tree, records both digests and the platform contract, atomically switches the shared Backend/Admin H5/release-identity symlink, restarts only the application service, and requires loopback health to report the exact commit. Restart or health failure restores the previous shared symlink and verifies its exact commit health; on a first-release failure, the new pointer is removed and the service is stopped.

## Independent external gates

After a separately authorized deployment, verify DNS, TLS, redirects, public health, exact deployed commit, transaction-dependent first-use behavior with approved synthetic-free accounts, DevTools production compilation, same-commit real-device behavior, WeChat configuration, upload, review, and publication as separate gates. A successful health check is not login, business-flow, real-device, or publication acceptance.
