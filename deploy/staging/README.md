# Staging real-device acceptance deployment

This directory is limited to the `staging-api.orpheusclass.cn` real-device
acceptance lane. It does not authorize production changes, production data,
external-output providers, WeChat upload/review/release, or publication.

## Isolation contract

- DNS: `staging-api.orpheusclass.cn` points to the approved staging listener.
- Nginx proxies staging `/api/` only to `127.0.0.1:5002`.
- Node uses only `/opt/dance-school-staging` and
  `/etc/dance-school-staging/staging.env`.
- systemd restarts only `dance-school-staging.service`.
- MongoDB uses a dedicated process bound only to `127.0.0.1:27018`, the
  persistent database `dance-school-staging-acceptance`, and separately scoped
  admin/application users. Its data lives under `/var/lib/mongodb-staging`.
- Provisioning does not read production Mongo credentials or production
  documents. Existing staging Mongo state causes a fail-closed stop rather
  than an implicit rotation.
- Any existing staging database must be backed up before activation.
- The staging environment file stays on the server with mode `600`; secrets
  must never be printed, committed, copied into evidence, or placed in shell
  history.

## Local checks

```bash
node deploy/staging/testDeploymentTemplates.js
bash -n deploy/staging/build-backend-release.sh
bash -n deploy/staging/activate-release.sh
bash -n deploy/staging/server-readonly-preflight.sh
bash -n deploy/staging/install-staging-http-bootstrap.sh
bash -n deploy/staging/provision-staging-runtime.sh
bash -n deploy/staging/install-staging-https.sh
```

## Release artifact

After the scoped candidate commit exists and the worktree is clean:

```bash
deploy/staging/build-backend-release.sh /absolute/private/output
```

The builder archives only the exact commit's tracked `backend/` tree. It omits
environment files and dependencies and prints the archive SHA-256.

## Server activation order

1. Run `server-readonly-preflight.sh`. It reports only key presence, Mongo
   authorization state, and service state; it never prints configuration
   values.
2. Run `install-staging-http-bootstrap.sh` from the uploaded deployment source,
   then confirm DNS before saving the staging A record.
3. Issue the staging hostname certificate separately. Certificate-account
   registration or terms acceptance remains its own execution gate.
4. After action-time confirmation for persistent access, run
   `provision-staging-runtime.sh`. It requires a root-owned mode-`600`
   AppSecret source file, creates an isolated Mongo service and dedicated
   staging users, writes root-owned mode-`600` staging/application-admin
   environments, starts only the isolated staging Mongo process, and enables
   `dance-school-staging.service` without starting the API. Existing isolated
   staging data is never changed by this first-provision workflow.
5. Upload the archive, verify its SHA-256, and run `activate-release.sh` with a
   dependency directory whose package-lock hash matches.
6. Run `install-staging-https.sh` only after the certificate and staging
   service exist. It replaces the HTTP bootstrap with the final TLS vhost,
   runs `nginx -t`, reloads Nginx, and requires the public health response to
   report the exact release commit.

All three server mutation scripts create staging-scoped backups or rollback
the staging-specific file/user they created when a later step fails. They
never modify `/etc/dance-school/production.env`, restart
`dance-school.service`, or read production database documents.

## Separate evidence gates

- DNS, TLS, loopback/public `/api/health`, release commit, restart persistence,
  and redacted logs are connectivity evidence.
- WeChat `wx.login`, Owner/Teacher first-use, invitation, class/lesson/draft
  flow, and fail-closed external output require separate DevTools/real-device
  evidence.
- Neither class of evidence is user acceptance.
