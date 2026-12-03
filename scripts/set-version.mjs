#!/usr/bin/env node
// Sets the app version in package.json, src-tauri/tauri.conf.json, src-tauri/Cargo.toml
// and src-tauri/Cargo.lock.
//
// Usage:
//   pnpm set-version 1.2.3          set an exact version
//   pnpm set-version patch          1.2.3 -> 1.2.4 (also: minor, major)
//
// Merge the change into main, then run the release workflow from main
// (Actions → release → Run workflow). It creates the v1.2.3 tag itself.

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

const input = process.argv[2];
if (!input) fail('usage: pnpm set-version <version|patch|minor|major>');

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

for (const { path, pattern } of FILES) {
  const file = join(root, path);
  const text = readFileSync(file, 'utf8');
  if (!pattern.test(text)) fail(`could not find the version in ${path}`);
  writeFileSync(file, text.replace(pattern, `$1${version}$2`));
}
console.log(`Version ${current} -> ${version}`);
