import { digest } from './official-parser.ts';
import type { ChangeTrend, OfficialAnnouncement, OfficialBalanceRecord } from '../src/types.ts';

const version = '26.12';
const sourceUrl = 'https://lesta.ru/support/ru/products/mk/article/33375/';
const announcementId = 'support-33375-2612';
type Change = [attribute: string, oldValue: string, newValue: string, trend: ChangeTrend, sourceExcerpt: string];
type Target = Pick<OfficialBalanceRecord, 'targetName' | 'category' | 'nation' | 'tier' | 'type' | 'shipStatus' | 'tags' | 'entityId'>;

function officialChanges(target: Target, changes: Change[]): OfficialBalanceRecord[] {
  return changes.map(([attribute, oldValue, newValue, trend, originalText]) => ({
    ...target, id: digest(`${announcementId}|${target.targetName}|${attribute}`).slice(0, 16),
    canonicalName: target.targetName, previousNames: '', attribute, oldValue, newValue, trend, version,
    announcementId, sourceUrl, publishedAt: '', originalText, sourceSheet: 'reviewed support 26.12',
    notes: `Lesta支持中心26.12正式修正清单。按公告记录；上线时间以官方切服通知为准。\n官方公告：${sourceUrl}`,
    analysisRule: 'reviewed-support-2612', analysisConfidence: 'high',
    sources: [{ announcementId, url: sourceUrl, originalText }],
  }));
}

export function reviewedRelease2612() {
  const mechanic = { category: 'mechanic', nation: '', tier: '', type: '', shipStatus: 'unknown', tags: '' } as const;
  const records = [
    ...officialChanges({ category: 'ship', targetName: '大山', nation: '日本', tier: '9', type: '战列舰',
      shipStatus: 'released', tags: 'released-ship', entityId: '3729733328' }, [
      ['维修小组-可用次数', '3 次', '4 次', 'buff', 'увеличено c 3 до 4'],
      ['侦察机消耗品', '侦察机', '高精度侦察机；射程加成不变，主炮最大散布降低10%', 'buff', '–10% к максимальному рассеиванию'],
    ]),
    ...officialChanges({ category: 'ship', targetName: 'Saldıray', nation: '欧洲', tier: '8', type: '潜艇',
      shipStatus: 'unknown', tags: '' }, [
      ['烟幕弹生效延迟', '生效延迟', '修复异常延迟', 'adjustment', 'дымовые снаряды Saldıray'],
    ]),
    ...officialChanges({ ...mechanic, targetName: '战斗准备' }, [
      ['匹配完成后的港口倒计时', '—', '5 秒', 'adjustment', 'пятисекундный таймер'],
    ]),
    ...officialChanges({ ...mechanic, targetName: '舰船射击' }, [
      ['松开鼠标左键后继续射击', '可能意外持续射击', '修复异常', 'adjustment', 'продолжать стрельбу'],
    ]),
    ...officialChanges({ ...mechanic, targetName: '战斗匹配' }, [
      ['非满编队伍的天气限制', '—', '不再匹配到限制视野和可见性的天气', 'adjustment', 'Неполные команды'],
    ]),
    ...officialChanges({ ...mechanic, targetName: '战斗地图' }, [
      ['锦标赛及闪击战的控制点', '—', '调整环礁、冰岛、山脉、阿尔法坠毁区和北方水域的指定模式控制点', 'adjustment', 'обновлены контрольные точки'],
    ]),
  ];
  // The support article is a rolling changelog; it does not expose a per-version publication timestamp.
  const announcement: OfficialAnnouncement = {
    id: announcementId, url: sourceUrl, title: 'Изменения и исправления в обновлении 26.12', sourceKind: 'portal',
    publishedAt: '', contentHash: digest(JSON.stringify(records)), recordIds: records.map(r => r.id),
  };
  return { version, announcement, records };
}
