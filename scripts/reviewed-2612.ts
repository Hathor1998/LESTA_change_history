import { load } from 'cheerio';
import { clean, digest } from './official-parser.ts';
import type { ChangeTrend, OfficialBalanceRecord } from '../src/types.ts';

type Metric = [hash: string, attribute: string, oldValue: string, newValue: string, trend: ChangeTrend, note?: string];
type Ship = [name: string, nation: string, tier: string, type: string, metrics: Metric[]];
const concealment: Metric = ['0a5801d043745e18', '对海被发现距离', '13.1 千米', '13.5 千米', 'nerf', '其他类型的被发现距离也相应增加，公告未提供具体值。'];
const november12: Ship[] = [
  ['Моонзунд', 'ussr', '10', 'cruiser', [
    ['5a40e88f2006e784', '主炮装填时间', '17.5 秒', '18 秒', 'nerf', '回调公告699的17.5秒。'],
  ]],
  ['Waterloo', 'uk', '11', 'destroyer', [
    ['ce99f43717c6249d', '战斗引擎增压：可用次数', '2 次', '3 次', 'buff'],
  ]],
  ['Riddare', 'europe', '5', 'cruiser', [
    ['ee04c5bd92b8d4bc', '鱼雷发射管装填时间', '100 秒', '120 秒', 'nerf'],
  ]],
  ['Tre Kronor', 'europe', '6', 'cruiser', [
    ['fa1eaba1bf932062', '主炮装填时间', '8.5 秒', '8 秒', 'buff'],
    ['ff7d234964a9e6cb', '第二座主炮塔向舰艏射界', '—', '左右舷各扩大7度', 'buff'],
    ['d99b206759220b8f', '第三座主炮塔向舰艏射界', '—', '左右舷各扩大13度', 'buff'],
  ]],
  ['Bärsärk', 'europe', '7', 'cruiser', [
    ['9bae8f14034f2e70', '主炮装填时间', '8.5 秒', '7 秒', 'buff'],
  ]],
  ['Jarl', 'europe', '8', 'cruiser', [
    ['4b75ef04c153d003', '主炮装填时间', '12.5 秒', '12.8 秒', 'nerf'], concealment,
  ]],
  ['Vestfold', 'europe', '9', 'cruiser', [
    ['859f0afa8ec67c53', '主炮装填时间', '13.5 秒', '13.8 秒', 'nerf'], concealment,
  ]],
  ['Ударный', 'ussr', '10', 'destroyer', [
    ['14d250768fc2ba5c', '单枚鱼雷装填时间', '30 秒', '35 秒', 'nerf'],
    ['66836013cfbcc433', '主炮装填时间', '4.8 秒', '5.3 秒', 'nerf'],
  ]],
  ['La Rochelle', 'france', '11', 'cruiser', [
    ['3211aecbda36555b', '主炮塔受损故障修复', '过于频繁地失效', '修复异常', 'adjustment', '公告列为故障修复，未给出概率。'],
  ]],
];
const november25: Ship[] = [
  ["Mikasa '04", 'japan', '3', 'battleship', [
    ['cfbc35cac0cab23f', '鱼雷防护', '缺失', '9%', 'adjustment', '公告列为配置缺失修复。'],
  ]],
  ["Бородино '04", 'ussr', '3', 'battleship', [
    ['419a58b28190e053', '鱼雷装填时间', '90 秒', '100 秒', 'nerf'],
    ['d8d4ec0b7fb9cc57', '主炮炮弹弹着群系数', '2.05', '1.9', 'nerf'],
  ]],
  ['San Giorgio', 'italy', '9', 'battleship', [
    ['2553193a3c6c4214', '主炮射程', '19.3 千米', '19 千米', 'nerf'],
  ]],
  ['Songun', 'pan_asia', '9', 'battleship', [
    ['a4e8ff29f3289aef', '维修小组-冷却时间', '80 秒', '60 秒', 'buff'],
  ]],
  ['Ханко', 'ussr', '7', 'cruiser', [
    ['daf9cd7463989f8a', '主炮装填时间', '8 秒', '8.5 秒', 'nerf'],
  ]],
  ['25 de Mayo', 'pan_america', '7', 'cruiser', [
    ['59a4cf146872bf4f', '炮廓装甲带厚度', '25 毫米', '30 毫米', 'buff'],
    ['03745e95552a7797', '主炮装填时间', '10 秒', '9.5 秒', 'buff'],
    ['b7c9d9e439f766c6', '发烟器参数', '—', '与马汉的发烟器一致', 'adjustment', '公告仅说明对标对象，未给出具体新旧数值。'],
  ]],
];

const nations: Record<string, string> = { ussr: '苏联', uk: '英国', europe: '欧洲', france: '法国', japan: '日本', italy: '意大利', pan_asia: '泛亚', pan_america: '泛美' };
const types: Record<string, string> = { cruiser: '巡洋舰', destroyer: '驱逐舰', battleship: '战列舰' };
export const reviewed2612Blogs = {
  '700': { timestamp: '1794474000', ships: november12, plan: '开发博客归类为26.12封闭测试，正文注明11月12日在主服务器生效；不代表测试舰已正式开放获取。' },
  '701': { timestamp: '1795608000', ships: november25, plan: '开发博客预告随26.12上线；最终生效与内容以正式公告为准。' },
};

export function parseReviewed2612Blog(id: keyof typeof reviewed2612Blogs, html: string): OfficialBalanceRecord[] {
  const $ = load(html), root = $('.article__content');
  const { timestamp, ships, plan } = reviewed2612Blogs[id];
  if (root.length !== 1 || $('time').first().attr('data-timestamp') !== timestamp || !$('body').text().includes('26.12')) {
    throw new Error(`Blog ${id} identity changed`);
  }
  type ShipSection = { nation?: string; tier?: string; type?: string; leaves: Map<string, string> };
  const groups = new Map<string, ShipSection>();
  let current: ShipSection | undefined;
  for (const element of root.children().toArray()) {
    const node = $(element), ship = node.find('span.ship');
    if (node.is('p') && ship.length === 1 && clean(node.text()) === clean(ship.text())) {
      const name = clean(ship.text()).replace(/^[IVX★⭐]+\s+/, '');
      if (groups.has(name)) throw new Error(`Blog ${id} repeated ship: ${name}`);
      current = { nation: ship.attr('data-nation'), tier: ship.attr('data-level'), type: ship.attr('data-type'), leaves: new Map() };
      groups.set(name, current);
    } else if (node.is('ul,ol')) {
      if (!current) throw new Error(`Blog ${id} list without ship`);
      for (const li of node.find('li').toArray()) {
        const own = $(li).clone(); own.find('ul,ol').remove();
        const original = clean(own.text()), hash = digest(original).slice(0, 16);
        if (current.leaves.has(hash)) throw new Error(`Blog ${id} repeated change`);
        current.leaves.set(hash, original);
      }
    }
  }
  if (groups.size !== ships.length) throw new Error(`Blog ${id} ship roster changed`);
  const sourceUrl = `https://blog.korabli.su/blog/${id}`;
  const publishedAt = new Date(Number(timestamp) * 1000).toISOString();
  return ships.flatMap(([targetName, nation, tier, type, metrics]) => {
    const group = groups.get(targetName);
    if (!group || group.nation !== nation || group.tier !== tier || group.type !== type) throw new Error(`Blog ${id} ship identity changed: ${targetName}`);
    // The two concealment lists each include a follow-up that has no independent values.
    const followUp = metrics.includes(concealment) ? group.leaves.get('177dbafa50cf0e8a') : undefined;
    if (group.leaves.size !== metrics.length + Number(Boolean(followUp)) || (metrics.includes(concealment) && !followUp)) {
      throw new Error(`Blog ${id} change count changed: ${targetName}`);
    }
    return metrics.map(([hash, attribute, oldValue, newValue, trend, note]) => {
      const source = group.leaves.get(hash);
      if (!source) throw new Error(`Blog ${id} reviewed wording changed: ${targetName}/${attribute}`);
      const originalText = hash === concealment[0] && followUp ? `${source}\n${followUp}` : source;
      return {
        id: digest(`${id}|${targetName}|${attribute}`).slice(0, 16), category: 'ship', targetName, canonicalName: targetName,
        previousNames: '', nation: nations[nation], tier, type: types[type], attribute, oldValue, newValue, trend, version: '26.12',
        notes: [plan, note, `官方公告：${sourceUrl}`].filter(Boolean).join('\n'),
        shipStatus: 'test', tags: 'test-ship', sourceSheet: `reviewed blog ${id}`, announcementId: id, sourceUrl, publishedAt,
        originalText, analysisRule: `reviewed-blog-${id}`, analysisConfidence: hash === 'b7c9d9e439f766c6' ? 'medium' : 'high',
        sources: [{ announcementId: id, url: sourceUrl, originalText }],
      } satisfies OfficialBalanceRecord;
    });
  });
}
