import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fetchText } from './sync-korabli.ts';
import { digest } from './official-parser.ts';
import { readSiteConfig, writeSiteConfig, writeCategoryRows } from './data-lib.ts';
import { mergeReviewed2610 } from './reviewed-2610.ts';
import { release2611Start } from './reviewed-release-2611.ts';
import { parseReviewed2612Blog } from './reviewed-2612.ts';
import type { OfficialBalanceDatabase } from '../src/types.ts';

const file = 'data/database/korabli-official.json';
const db = JSON.parse(await readFile(file, 'utf8')) as OfficialBalanceDatabase;
const site = await readSiteConfig();
const output = 'outputs/official-review';
const snapshots = `${output}/snapshots`;
const captured = [];
for (const id of ['700', '701'] as const) {
  const url = `https://blog.korabli.su/blog/${id}`;
  const html = process.argv.includes('--replay') ? await readFile(`${snapshots}/${id}.html`, 'utf8') : await fetchText(url);
  captured.push({ id, html, records: parseReviewed2612Blog(id, html) });
}
const incoming = captured.flatMap(source => source.records);
const result = mergeReviewed2610(db.records, incoming);
for (const { id, html } of captured) {
  const announcement = db.announcements.find(a => a.id === id);
  if (!announcement) throw new Error(`Missing announcement metadata for ${id}; run official discovery first`);
  announcement.contentHash = digest(html);
  announcement.recordIds = result.records.filter(r => r.announcementId === id).map(r => r.id);
}
const now = new Date();
db.records = result.records;
db.syncedAt = now.toISOString();
db.rangeEnd = db.syncedAt;
const hasRelease2611 = db.records.some(r => r.announcementId === 'portal-16888' && r.version === '26.11');
const currentVersion = hasRelease2611 && now >= new Date(release2611Start) &&
  site.currentVersion.localeCompare('26.11', undefined, { numeric: true }) < 0 ? '26.11' : site.currentVersion;

await mkdir(snapshots, { recursive: true });
for (const { id, html } of captured) await writeFile(`${snapshots}/${id}.html`, html);
await writeFile(`${output}/update-2612.json`, JSON.stringify({
  checkedAt: db.syncedAt, added: result.added, currentVersion, verified: incoming.length,
  pending: incoming.filter(r => r.analysisConfidence !== 'high'), records: incoming,
}, null, 2) + '\n');
await writeFile(file, JSON.stringify(db, null, 2) + '\n');
await writeCategoryRows('ship', db.records.filter(r => r.category === 'ship'));
await writeSiteConfig({ ...site, currentVersion, lastUpdated: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(now) });
console.log(`26.12 blogs: ${result.added.length} added, ${incoming.length} verified; ${db.records.length} total; current version ${currentVersion}.`);
