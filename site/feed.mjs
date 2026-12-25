// Writes site-dist/feed.xml with every post whose day has come. Pinterest reads it once a day.
// Runs after the site build: node site/feed.mjs [YYYY-MM-DD]
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const SITE = 'https://phaman0910.github.io/window-seat/';
const { start, posts } = JSON.parse(readFileSync(new URL('./posts.json', import.meta.url), 'utf8'));
const today = process.argv[2] ?? new Date().toISOString().slice(0, 10);
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const items = posts.flatMap((post, index) => {
  const date = new Date(`${start}T06:00:00Z`);
  date.setUTCDate(date.getUTCDate() + index);
  if (date.toISOString().slice(0, 10) > today) return [];
  const image = new URL(`./public/pins/${post.slug}.jpg`, import.meta.url);
  if (!existsSync(image)) throw new Error(`Missing picture for "${post.slug}". Run: node site/render.mjs pins`);
  const link = `${SITE}?utm_source=pinterest&utm_campaign=${post.slug}`;
  const description = `${post.line} From Window Seat, a free Chrome extension that blocks distracting websites and gives you a quiet window to work beside.`;
  return [`    <item>
      <title>${escape(post.title)}</title>
      <description>${escape(description)}</description>
      <link>${escape(link)}</link>
      <guid isPermaLink="false">window-seat-${post.slug}</guid>
      <pubDate>${date.toUTCString()}</pubDate>
      <enclosure url="${SITE}pins/${post.slug}.jpg" length="${statSync(image).size}" type="image/jpeg" />
    </item>`];
}).reverse();

writeFileSync(new URL('../site-dist/feed.xml', import.meta.url), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Window Seat: today's view</title>
    <link>${SITE}</link>
    <description>One quiet view a day.</description>
    <language>en</language>
${items.join('\n')}
  </channel>
</rss>
`);
const left = posts.length - items.length;
console.log(`feed.xml: ${items.length} posts published, ${left} waiting`);
if (left < 7) console.log('::warning::Fewer than 7 posts are waiting. Time to write more.');
