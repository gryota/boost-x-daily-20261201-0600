// Entry program for a make.fun boost-posts bounty (Node 22, standard library only).
//
// The entry is the posts themselves: four quote posts by @gryiddm on X, each one
// answering a different one of make.fun's newest posts on x.com/makefunai, with
// make.fun or @makefunai and a play code in each post's own words. This program
// only hands their addresses in: it reads POSTS.json from the repository root,
// checks that it is the list form with one to four X status addresses, and
// writes the same bytes to /output/POSTS.json. Nothing it writes is scored;
// the house reads POSTS.json from the repository and the posts from X.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const STATUS_PATTERN = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+$/;

function fail(message) {
  console.error(`boost-x entry: ${message}`);
  process.exit(1);
}

const sourcePath = join(BOT_DIR, 'POSTS.json');
let raw;
try {
  raw = readFileSync(sourcePath, 'utf8');
} catch (err) {
  fail(`could not read ${sourcePath}: ${err.message}`);
}

let parsed;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${err.message}`);
}

if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
  fail('POSTS.json must be an object of the form {"posts": [...]}');
}
const posts = parsed.posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  fail('POSTS.json must name between 1 and 4 posts');
}
const seen = new Set();
let handle = null;
for (const post of posts) {
  if (typeof post !== 'string' || !STATUS_PATTERN.test(post)) {
    fail(`not an X status address: ${String(post)}`);
  }
  const thisHandle = post.split('/status/')[0].split('/').pop();
  if (handle === null) {
    handle = thisHandle;
  } else if (thisHandle !== handle) {
    fail(`all posts must come from one X account: ${thisHandle} is not ${handle}`);
  }
  const id = post.split('/status/')[1].split(/[?#]/)[0];
  if (seen.has(id)) {
    fail(`post named twice: ${id}`);
  }
  seen.add(id);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(join(OUTPUT_DIR, 'POSTS.json'), raw);
console.log(`boost-x entry: handed in ${posts.length} posts`);
