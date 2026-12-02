#!/usr/bin/env node
// Sets the app version in package.json, src-tauri/tauri.conf.json, src-tauri/Cargo.toml
// and src-tauri/Cargo.lock.
//
// Usage:
//   pnpm set-version 1.2.3          set an exact version
//   pnpm set-version patch          1.2.3 -> 1.2.4 (also: minor, major)
//   pnpm set-version 1.2.3 --tag    also commit the change and create the tag v1.2.3
//
// Pushing the tag (git push origin main v1.2.3) starts the release workflow.

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

// Each file's top-level version line, matched by its exact indentation so nested
// "version" keys (dependencies, plugins) are never touched.
const FILES = [
  { path: 'package.json', pattern: /^( {2}"version": ")[^"]*(")/m },
  { path: 'src-tauri/tauri.conf.json', pattern: /^( {2}"version": ")[^"]*(")/m },
  { path: 'src-tauri/Cargo.toml', pattern: /^(\[package\][^[]*?^version = ")[^"]*(")/m },
  { path: 'src-tauri/Cargo.lock', pattern: /^(\[\[package\]\]\nname = "smartpos"\nversion = ")[^"]*(")/m },
];

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function git(...args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
}

const args = process.argv.slice(2);
const tag = args.includes('--tag');
const input = args.find(a => !a.startsWith('--'));
if (!input) fail('usage: pnpm set-version <version|patch|minor|major> [--tag]');

const current = JSON.parse(readFileSync(join(root, 'src-tauri/tauri.conf.json'), 'utf8')).version;

let version = input.replace(/^v/, '');
if (['patch', 'minor', 'major'].includes(version)) {
  const [major, minor, patch] = current.split(/[.-]/).map(Number);
  version = {
    major: `${major + 1}.0.0`,
    minor: `${major}.${minor + 1}.0`,
    patch: `${major}.${minor}.${patch + 1}`,
  }[input];
}
if (!SEMVER.test(version)) fail(`invalid version "${input}" (expected something like 1.2.3)`);

if (tag) {
  if (git('status', '--porcelain')) fail('the working tree has uncommitted changes; commit or stash them before using --tag');
  if (git('tag', '--list', `v${version}`)) fail(`tag v${version} already exists`);
}

for (const { path, pattern } of FILES) {
  const file = join(root, path);
  const text = readFileSync(file, 'utf8');
  if (!pattern.test(text)) fail(`could not find the version in ${path}`);
  writeFileSync(file, text.replace(pattern, `$1${version}$2`));
}
console.log(`Version ${current} -> ${version}`);

if (tag) {
  if (git('status', '--porcelain')) {
    git('add', ...FILES.map(f => f.path));
    git('commit', '-m', `Release v${version}`);
  }
  git('tag', '-a', `v${version}`, '-m', `SmartPOS v${version}`);
  console.log(`Committed and tagged v${version}. To release, run:\n  git push origin HEAD v${version}`);
}
