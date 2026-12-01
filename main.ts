// Entry runner for the make.fun "Boost make.fun's newest posts on X" bounty.
//
// The entry itself is the posts on X: up to four of your own posts, each one
// quoting (or replying directly to) a different one of @makefunai's newest
// posts, all from a single public account. This program does the only job the
// rules ask of it: it reads POSTS.json out of the repository, sanity-checks
// the list, and drops an identical copy into the output directory so the
// grader can see the same list the repository holds. Nothing written here is
// scored — the house reads POSTS.json from the repo and the posts from X.
//
// Local run (from the repository root):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Outside the grader, these two variables stand in for /bot and /output.
const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// A post address as X shows it: x.com or twitter.com (www. or mobile.),
// a handle, then /status/<id> — or the web client's /i/web/status/<id>
// form, which the house reads too. The id slot may hold the starter's
// placeholder while the entry is still being put together.
const STATUS_URL =
  /^https?:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/(i\/web\/status\/[^/\s?#]+|[^/\s]+\/status\/[^/\s?#]+)/;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POSTS.json');
let text: string;
try {
  text = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`could not read POSTS.json from ${BOT_DIR}: ${(err as Error).message}`);
}

let doc: unknown;
try {
  doc = JSON.parse(text);
} catch {
  fail('POSTS.json is not valid JSON');
}

if (typeof doc !== 'object' || doc === null || !('posts' in doc)) {
  fail('POSTS.json must be an object with a "posts" list');
}
const posts = (doc as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('POSTS.json "posts" must be a list of post addresses');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must name 1 to 4 posts, found ${posts.length}`);
}

const seen = new Set<string>();
for (const item of posts) {
  if (typeof item !== 'string' || !STATUS_URL.test(item)) {
    fail(`not an X status address: ${String(item)}`);
  }
  // The same post twice, in any spelling of its address, still counts once
  // for the house — refuse it here so the list is clean before it ships.
  const key = item.split(/[?#]/)[0].replace(/^https?:\/\/(www\.|mobile\.)?/, '').toLowerCase();
  if (seen.has(key)) {
    fail(`post named twice: ${item}`);
  }
  seen.add(key);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(sourcePath, join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  fail(`could not write POSTS.json to ${OUTPUT_DIR}: ${(err as Error).message}`);
}

console.log(`main.ts: copied POSTS.json (${posts.length} post${posts.length === 1 ? '' : 's'}) to ${OUTPUT_DIR}`);
