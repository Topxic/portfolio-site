// Fails unless package.json's version is a valid major.minor.patch that is higher than the
// version on the base branch, and package-lock.json agrees with it. The footer shows this
// version, so every change to the site has to bump it (npm version patch|minor|major).
//
// usage: node scripts/check-version.mjs [base-ref]   (default: origin/main)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
const base = process.argv[2] ?? 'origin/main';

const parse = (v, where) => {
  const m = SEMVER.exec(v ?? '');
  if (!m) throw new Error(`${where}: version "${v}" is not major.minor.patch`);
  return m.slice(1).map(Number);
};
const compare = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

try {
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
  const head = parse(pkg.version, 'package.json');
  if (lock.version !== pkg.version || lock.packages?.['']?.version !== pkg.version) {
    throw new Error(`package-lock.json version does not match ${pkg.version}; use npm version to bump`);
  }
  const basePkg = JSON.parse(execFileSync('git', ['show', `${base}:package.json`], { encoding: 'utf8' }));
  const old = parse(basePkg.version, base);
  if (compare(head, old) <= 0) {
    throw new Error(
      `version ${pkg.version} is not higher than ${basePkg.version} on ${base}. ` +
        'Bump it: npm version patch (fixes, demo updates), minor (features) or major (breaking/redesign), ' +
        'with --no-git-tag-version.'
    );
  }
  console.log(`version ${basePkg.version} -> ${pkg.version}`);
} catch (err) {
  console.error(`check-version: ${err.message}`);
  process.exit(1);
}
