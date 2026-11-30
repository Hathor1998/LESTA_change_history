import { readFile, writeFile } from 'node:fs/promises';
import { compareVersionDesc, readSiteConfig, writeSiteConfig, writeCategoryRows } from './data-lib.ts';
import { mergeReviewed2610 } from './reviewed-2610.ts';
import { reviewedRelease2612 } from './reviewed-release-2612.ts';
import type { OfficialBalanceDatabase } from '../src/types.ts';

const file = 'data/database/korabli-official.json';
const db = JSON.parse(await readFile(file, 'utf8')) as OfficialBalanceDatabase;
const site = await readSiteConfig();
const release = reviewedRelease2612();
const result = mergeReviewed2610(db.records, release.records);
const now = new Date();
const index = db.announcements.findIndex(a => a.id === release.announcement.id);
const announcement = { ...release.announcement, recordIds: result.records.filter(r => r.announcementId === release.announcement.id).map(r => r.id) };
if (index < 0) db.announcements.push(announcement); else db.announcements[index] = announcement;
db.records = result.records;
db.syncedAt = now.toISOString();
db.rangeEnd = db.syncedAt;

const latestReleaseNotesVersion = [release.version, site.currentVersion, site.latestReleaseNotesVersion]
  .filter((version): version is string => Boolean(version)).sort(compareVersionDesc)[0];
await writeFile(file, JSON.stringify(db, null, 2) + '\n');
for (const category of ['ship', 'mechanic'] as const) await writeCategoryRows(category, result.records.filter(r => r.category === category));
await writeSiteConfig({ ...site, latestReleaseNotesVersion, lastUpdated: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(now) });
console.log(`26.12 release notes: ${result.added.length} added; ${db.records.length} total; current server version ${site.currentVersion}.`);
