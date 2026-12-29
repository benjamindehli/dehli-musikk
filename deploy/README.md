# Deploy tools

The two CLIs the release workflow deploys with: `firebase-tools` for Hosting and
`wrangler` for the edge Worker. They live here, with their own lockfile, rather
than being fetched by `npx` at deploy time.

## Why

The deploy job is the only job that holds the deploy tokens. `npx` pinned only
the top-level package: firebase-tools declares most of its own dependencies as
ranges and ships no shrinkwrap, so every release resolved its roughly 650
packages afresh, and a malicious release of any one of them that day would have
run with `FIREBASE_TOKEN` in reach. `package-lock.json` fixes every version and
its integrity hash, and the workflow installs with `npm ci --ignore-scripts`, so
nothing in the tree runs code at install time either.

Not in the root `package.json`, because the build job and every pull request
would then install all of it too, and the build job is where untrusted code
(dependency install scripts, pull request changes) is allowed to run.

## Updating

Yarn at the root does not see this folder, so it never lists these two as
outdated. From the root, `yarn deploy:outdated` does (it runs `npm outdated`
here, and exits non-zero when something is behind, as npm does).

Dependabot opens a pull request for this folder monthly, but only for minor and
patch releases: majors are ignored in `.github/dependabot.yml`, so a new major
of either CLI only ever shows up in `yarn deploy:outdated`. Read its changelog
for anything touching `deploy --only hosting`, service-account auth or
`firebase.json` before taking it. By hand:

```bash
cd deploy
npm install --ignore-scripts firebase-tools@<version> wrangler@<version> --save-exact
```

Commit `package.json` and `package-lock.json` together. Both CLIs were checked to
work without their install scripts (`esbuild`, `workerd`, `protobufjs` and the
optional `re2` and `fsevents` have them); if a future version stops working that
way, the release fails at the deploy step rather than deploying anything wrong.

## Advisories that cannot be fixed here

firebase-tools 16 cleared the high `tar` advisory and the
`@opentelemetry/core` one (GHSA-8988-4f7v-96qf) that 15.x carried: it moved to
`tar` ^8 and `@google-cloud/pubsub` ^6, which brings `@opentelemetry/core` 2.x.
If the `@opentelemetry/core` alert was dismissed in GitHub as not reachable, it
should now close as fixed.

As of firebase-tools 16.0.1, `npm audit` in this folder still reports seven
moderate advisories, all one chain: `glob` 10 and the `minimatch` under it
(GHSA-3g3m-2fjr-6pw4, GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4), pulled in by
firebase-tools' own `archiver` and `exegesis`, whose declared ranges hold `glob`
at 10. `npm audit` suggests "fixing" them by downgrading firebase-tools to
13.11.2, which is not a fix.

None is reachable from how the release uses the CLI. The `glob` advisory is in
its command-line tool, which nothing here runs, and the `minimatch` ones need an
attacker to supply the pattern, while the only patterns `firebase deploy --only
hosting` matches are the `ignore` globs in our own `firebase.json`. They go away
when those packages raise their ranges.
