#!/usr/bin/env bun
const [branch] = process.argv.slice(2);
if (!branch) {
  console.error('usage: bun scripts/pr-preview/channel-key.mjs <branch>');
  process.exit(2);
}
const key = Array.from(new TextEncoder().encode(branch), (byte) => {
  const character = String.fromCharCode(byte);
  return /^[A-Za-z0-9.-]$/.test(character) ? character : `_${byte.toString(16).padStart(2, '0')}`;
}).join('');
process.stdout.write(key);
