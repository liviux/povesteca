// Writes dist/feed.xml after the build: RSS 2.0 feed of the latest 60 recordings in the catalog.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { authorsOf } from '../src/catalog-logic.js';
import { fmtDur, label } from '../src/i18n.js';

const base = process.env.SITE_URL || 'https://povesteca.top';
const load = (n) => JSON.parse(readFileSync(new URL(`../catalog/${n}.json`, import.meta.url), 'utf8'));
const [stories, versions, sources] = ['stories', 'versions', 'sources'].map(load);

const storyById = new Map(stories.map((s) => [s.id, s]));
const sourceById = new Map(sources.map((s) => [s.id, s]));
const esc = (s) => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const recent = [...versions]
  .filter((v) => v.addedAt && storyById.has(v.storyId))
  .sort((a, b) => b.addedAt.localeCompare(a.addedAt) || a.id.localeCompare(b.id))
  .slice(0, 60);

const pubDate = (iso) => new Date(`${iso}T12:00:00Z`).toUTCString();
const lastBuild = recent[0]?.addedAt ? pubDate(recent[0].addedAt) : new Date().toUTCString();

const items = recent.map((v) => {
  const s = storyById.get(v.storyId);
  const src = sourceById.get(v.sourceId);
  const link = `${base}/inregistrare/${encodeURIComponent(v.id)}`;
  const authors = authorsOf(s).join(', ');
  const meta = [authors, label('kind', v.kind, 'ro'), fmtDur(v.duration), src?.name].filter(Boolean).join(' · ');
  const desc = [meta, s.summary?.ro].filter(Boolean).join('\n\n');
  const title = v.title && v.title !== s.title
    ? (v.title.startsWith(s.title) ? v.title : `${s.title} — ${v.title}`)
    : s.title;
  return [
    '  <item>',
    `    <title>${esc(title)}</title>`,
    `    <link>${esc(link)}</link>`,
    `    <guid isPermaLink="true">${esc(link)}</guid>`,
    `    <pubDate>${pubDate(v.addedAt)}</pubDate>`,
    `    <description>${esc(desc)}</description>`,
    '  </item>',
  ].join('\n');
}).join('\n');

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
  '<channel>',
  '  <title>Povesteca · povești audio pentru copii</title>',
  `  <link>${base}/</link>`,
  `  <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml" />`,
  '  <description>Cele mai noi înregistrări adăugate în biblioteca de povești audio în limba română Povesteca.</description>',
  '  <language>ro</language>',
  `  <lastBuildDate>${lastBuild}</lastBuildDate>`,
  items,
  '</channel>',
  '</rss>',
  '',
].join('\n');

mkdirSync(fileURLToPath(new URL('../dist', import.meta.url)), { recursive: true });
writeFileSync(fileURLToPath(new URL('../dist/feed.xml', import.meta.url)), xml);
console.log(`feed: ${recent.length} items`);
