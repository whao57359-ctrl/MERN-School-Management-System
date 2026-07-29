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
- MongoDB uses the dedicated persistent database
  `dance-school-staging-acceptance` and its separately scoped database user.
- Any existing staging database must be backed up before activation.
- The staging environment file stays on the server with mode `600`; secrets
  must never be printed, committed, copied into evidence, or placed in shell
  history.

## Local checks

```bash
node deploy/staging/testDeploymentTemplates.js
bash -n deploy/staging/build-backend-release.sh
bash -n deploy/staging/activate-release.sh
```

## Release artifact

After the scoped candidate commit exists and the worktree is clean:

```bash
deploy/staging/build-backend-release.sh /absolute/private/output
```

The builder archives only the exact commit's tracked `backend/` tree. It omits
environment files and dependencies and prints the archive SHA-256.

## Server activation order

1. Inspect the staging-only target paths and create a recoverable staging DB
   backup. Do not read or change production data.
2. Add the HTTP bootstrap vhost, run `nginx -t`, reload Nginx, and issue the
   staging hostname certificate.
3. Create the dedicated staging MongoDB user/database and the mode-`600`
   staging environment file without printing secrets.
4. Install and enable only `dance-school-staging.service`.
5. Upload the archive, verify its SHA-256, and run `activate-release.sh` with a
   dependency directory whose package-lock hash matches.
6. Replace the HTTP bootstrap vhost with the final staging TLS vhost, run
   `nginx -t`, and reload Nginx.

## Separate evidence gates

- DNS, TLS, loopback/public `/api/health`, release commit, restart persistence,
  and redacted logs are connectivity evidence.
- WeChat `wx.login`, Owner/Teacher first-use, invitation, class/lesson/draft
  flow, and fail-closed external output require separate DevTools/real-device
  evidence.
- Neither class of evidence is user acceptance.
